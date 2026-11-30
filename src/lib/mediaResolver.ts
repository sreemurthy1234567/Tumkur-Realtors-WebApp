import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth, db, storage } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestoreErrors.ts';

const MEDIA_PREFIX = 'media://';
const mediaDataUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string | null>>();

// Tracks whether the Firebase Storage bucket allows authenticated client uploads
let firebaseStorageAvailable: boolean | null = null;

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

export async function persistPropertyPhotoToCloud(params: {
  blob: Blob;
  dataBase64: string;
  mimeType: string;
  optimizedBytes: number;
  authorizedEmails: string[];
  propertyId?: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Administrator sign-in is required to upload property photographs.');
  }

  const mediaId = `med_${crypto.randomUUID().replace(/-/g, '')}`;
  const ext =
    params.mimeType === 'image/png' ? 'png' : params.mimeType === 'image/webp' ? 'webp' : 'jpg';

  // 1. Try Firebase Storage first if not known to be unconfigured
  if (firebaseStorageAvailable !== false) {
    try {
      const folder = params.propertyId || 'portfolio';
      const storageRef = ref(storage, `properties/${folder}/${mediaId}.${ext}`);
      await uploadBytes(storageRef, params.blob, {
        contentType: params.mimeType,
        cacheControl: 'public, max-age=31536000',
      });
      const downloadUrl = await getDownloadURL(storageRef);
      firebaseStorageAvailable = true;
      return downloadUrl;
    } catch (storageErr) {
      const code = (storageErr as { code?: string })?.code || '';
      if (
        code.includes('unauthorized') ||
        code.includes('unauthenticated') ||
        code.includes('retry-limit-exceeded') ||
        code.includes('unknown')
      ) {
        firebaseStorageAvailable = false;
      }
      // Fall through to permanent Firestore cloud media storage
    }
  }

  // 2. Permanent Firestore cloud media storage (strictly bounded under 1 MB doc limit)
  const dataUrl = `data:${params.mimeType};base64,${params.dataBase64}`;
  if (dataUrl.length > 840000) {
    throw new Error(
      'Optimized photograph is too large for cloud storage. Please choose a smaller image.'
    );
  }

  const normalizedEmail = (user.email || 'tumkur.realtors@gmail.com').toLowerCase();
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
  return refUrl;
}

export async function deleteCloudStorageObjectIfUnused(url: string): Promise<void> {
  if (!url) return;
  try {
    if (url.includes('firebasestorage.googleapis.com')) {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef).catch(() => {});
    }
  } catch {
    // Best-effort cleanup only; never block primary property operations
  }
}
