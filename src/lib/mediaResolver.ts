import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { auth, db, storage } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestoreErrors.ts';

const MEDIA_PREFIX = 'media://';
const mediaDataUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string | null>>();

export interface PersistPhotoResult {
  url: string;
  storageBackend: 'firebase-storage' | 'firestore-fallback';
  storageErrorCode?: string;
}

function sanitizeStorageFolder(propertyId?: string): string {
  if (!propertyId) return 'portfolio';
  const cleaned = propertyId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || 'portfolio';
}

export function isCloudMediaRef(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith(MEDIA_PREFIX);
}

export function extractMediaId(url: string): string | null {
  if (!url.startsWith(MEDIA_PREFIX)) return null;
  const id = url.slice(MEDIA_PREFIX.length).trim();
  return /^[a-zA-Z0-9_-]{2,128}$/.test(id) ? id : null;
}

export function cacheMediaDataUrl(mediaUrl: string, dataUrl: string): void {
  mediaDataUrlCache.set(mediaUrl, dataUrl);
}

export async function resolveMediaUrl(url: string): Promise<string | null> {
  if (!url) return null;
  if (!url.startsWith(MEDIA_PREFIX)) return url;

  const cached = mediaDataUrlCache.get(url);
  if (cached) return cached;

  const mediaId = extractMediaId(url);
  if (!mediaId) return null;

  const existing = inFlightFetches.get(url);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'property_media', mediaId));
      if (!snap.exists()) return null;
      const data = snap.data() as { dataUrl?: string };
      if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
        mediaDataUrlCache.set(url, data.dataUrl);
        return data.dataUrl;
      }
      return null;
    } catch (error) {
      console.error('Failed to resolve cloud media asset:', error);
      return null;
    } finally {
      inFlightFetches.delete(url);
    }
  })();

  inFlightFetches.set(url, promise);
  return promise;
}

function uploadWithResumableProgress(
  path: string,
  blob: Blob,
  mimeType: string,
  metadata: Record<string, string>,
  onUploadProgress?: (percent: number) => void
): Promise<string> {
  const storageRef = ref(storage, path);
  const task = uploadBytesResumable(storageRef, blob, {
    contentType: mimeType,
    cacheControl: 'public, max-age=31536000',
    customMetadata: metadata,
  });

  return new Promise((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onUploadProgress?.(pct);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve(downloadUrl);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function persistPropertyPhotoToCloud(params: {
  blob: Blob;
  dataBase64: string;
  mimeType: string;
  optimizedBytes: number;
  authorizedEmails: string[];
  propertyId?: string;
  onUploadProgress?: (percent: number) => void;
}): Promise<PersistPhotoResult> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified administrator sign-in is required to upload property photographs.');
  }

  // Ensure auth token is fresh for Firebase Storage security rules
  await user.getIdToken().catch(() => {});

  const mediaId = `med_${crypto.randomUUID().replace(/-/g, '')}`;
  const ext =
    params.mimeType === 'image/png' ? 'png' : params.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const folder = sanitizeStorageFolder(params.propertyId);
  const storagePath = `properties/${folder}/${mediaId}.${ext}`;
  const normalizedEmail = (user.email || 'tumkur.realtors@gmail.com').toLowerCase();

  let storageErrorCode: string | undefined;

  // 1. Primary upload target: Firebase Storage default bucket
  try {
    const downloadUrl = await uploadWithResumableProgress(
      storagePath,
      params.blob,
      params.mimeType,
      {
        uploadedBy: normalizedEmail,
        propertyId: folder,
      },
      params.onUploadProgress
    );
    return {
      url: downloadUrl,
      storageBackend: 'firebase-storage',
    };
  } catch (storageErr) {
    const code = (storageErr as { code?: string })?.code || 'storage/unknown';
    storageErrorCode = code;
    const isRecoverableStorageConfigIssue =
      code.includes('unauthorized') ||
      code.includes('unauthenticated') ||
      code.includes('retry-limit-exceeded') ||
      code.includes('unknown');

    if (!isRecoverableStorageConfigIssue) {
      throw new Error(
        `Firebase Storage upload failed (${code}). Please check your connection and try again.`
      );
    }
    console.warn(
      `Firebase Storage upload rejected (${code}); persisting via Firestore property_media fallback.`
    );
  }

  // 2. Fallback: Permanent Firestore cloud media storage (bounded under 1 MB doc limit)
  const dataUrl = `data:${params.mimeType};base64,${params.dataBase64}`;
  if (dataUrl.length > 840000) {
    throw new Error(
      'Optimized photograph is too large for fallback storage. Please publish storage.rules in Firebase Console or choose a smaller image.'
    );
  }

  const authEmails = Array.from(
    new Set(['tumkur.realtors@gmail.com', normalizedEmail, ...params.authorizedEmails])
  ).slice(0, 10);

  const mediaRef = doc(db, 'property_media', mediaId);
  try {
    await setDoc(mediaRef, {
      mediaId,
      ...(params.propertyId ? { propertyId: params.propertyId } : {}),
      mimeType: params.mimeType,
      dataUrl,
      sizeBytes: params.optimizedBytes,
      uploadedByEmail: normalizedEmail,
      authorizedEmails: authEmails,
      serverCreatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `property_media/${mediaId}`);
  }

  const refUrl = `${MEDIA_PREFIX}${mediaId}`;
  mediaDataUrlCache.set(refUrl, dataUrl);
  return {
    url: refUrl,
    storageBackend: 'firestore-fallback',
    storageErrorCode,
  };
}

export async function deleteCloudStorageObjectIfUnused(url: string): Promise<void> {
  if (!url) return;
  try {
    if (
      url.includes('firebasestorage.googleapis.com') ||
      url.includes('storage.googleapis.com') ||
      url.startsWith('gs://')
    ) {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef).catch(() => {});
    }
  } catch {
    // Best-effort cleanup only; never block primary property operations
  }
}
