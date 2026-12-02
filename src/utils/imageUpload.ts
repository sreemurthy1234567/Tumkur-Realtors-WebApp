import {
  persistPropertyPhotoToCloud,
  persistSellerPhotoToCloud,
} from '../lib/mediaResolver.ts';

export interface UploadedImageResult {
  url: string;
  filename: string;
  mimeType: string;
  originalBytes: number;
  optimizedBytes: number;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_SOURCE_FILE_BYTES = 20 * 1024 * 1024;
const MAX_DIMENSION = 1920;
// Keep base64 payload comfortably under Firestore's 1 MB document boundary
const MAX_CLOUD_BASE64_LENGTH = 760000;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function validateImageFile(file: File): string | null {
  if (!file || file.size === 0) {
    return `"${file?.name || 'File'}" is empty and cannot be uploaded.`;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const hasValidMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase());
  const hasValidExt = ALLOWED_EXTENSIONS.has(ext);
  if (!hasValidMime && !hasValidExt) {
    return `"${file.name}" is not supported. Only JPG, JPEG, PNG, and WEBP images are allowed.`;
  }
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    return `"${file.name}" (${formatBytes(file.size)}) exceeds the 20 MB upload limit.`;
  }
  return null;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode "${file.name}". Please ensure it is a valid image.`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read optimized image data.'));
    reader.readAsDataURL(blob);
  });
}

async function encodeWithinLimit(
  img: HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  maxDim: number,
  quality: number
): Promise<{ blob: Blob; mimeType: string; dataBase64: string }> {
  let targetWidth = srcWidth;
  let targetHeight = srcHeight;
  if (srcWidth > maxDim || srcHeight > maxDim) {
    const ratio = Math.min(maxDim / srcWidth, maxDim / srcHeight);
    targetWidth = Math.max(1, Math.round(srcWidth * ratio));
    targetHeight = Math.max(1, Math.round(srcHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable for image optimization.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  const chosenBlob =
    webpBlob && webpBlob.type === 'image/webp'
      ? webpBlob
      : await canvasToBlob(canvas, 'image/jpeg', Math.min(0.9, quality + 0.02));

  if (!chosenBlob) {
    throw new Error('Unable to compress photograph for upload.');
  }

  const dataBase64 = await blobToBase64(chosenBlob);
  return {
    blob: chosenBlob,
    mimeType: chosenBlob.type || 'image/jpeg',
    dataBase64,
  };
}

export async function optimizeImageFile(file: File): Promise<{
  blob: Blob;
  mimeType: string;
  filename: string;
  dataBase64: string;
  originalBytes: number;
  optimizedBytes: number;
}> {
  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  const attempts: { maxDim: number; quality: number }[] = [
    { maxDim: MAX_DIMENSION, quality: 0.84 },
    { maxDim: 1600, quality: 0.78 },
    { maxDim: 1440, quality: 0.72 },
    { maxDim: 1280, quality: 0.65 },
  ];

  let best = await encodeWithinLimit(img, srcWidth, srcHeight, attempts[0].maxDim, attempts[0].quality);

  // If original file is already smaller, within bounds, and allowed MIME, keep original
  if (
    srcWidth <= MAX_DIMENSION &&
    srcHeight <= MAX_DIMENSION &&
    ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) &&
    file.size <= best.blob.size
  ) {
    const origB64 = await blobToBase64(file);
    if (origB64.length <= MAX_CLOUD_BASE64_LENGTH) {
      return {
        blob: file,
        mimeType: file.type.toLowerCase(),
        filename: file.name,
        dataBase64: origB64,
        originalBytes: file.size,
        optimizedBytes: file.size,
      };
    }
  }

  for (let i = 1; i < attempts.length && best.dataBase64.length > MAX_CLOUD_BASE64_LENGTH; i++) {
    best = await encodeWithinLimit(
      img,
      srcWidth,
      srcHeight,
      attempts[i].maxDim,
      attempts[i].quality
    );
  }

  return {
    blob: best.blob,
    mimeType: best.mimeType,
    filename: file.name,
    dataBase64: best.dataBase64,
    originalBytes: file.size,
    optimizedBytes: best.blob.size,
  };
}

export async function uploadPropertyImage(
  file: File,
  _authToken: string,
  onProgress?: (percent: number) => void,
  propertyId?: string
): Promise<UploadedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(12);
  const optimized = await optimizeImageFile(file);
  onProgress?.(48);

  const cloudUrl = await persistPropertyPhotoToCloud({
    blob: optimized.blob,
    dataBase64: optimized.dataBase64,
    mimeType: optimized.mimeType,
    optimizedBytes: optimized.optimizedBytes,
    authorizedEmails: ['tumkur.realtors@gmail.com'],
    propertyId,
  });

  onProgress?.(100);
  return {
    url: cloudUrl,
    filename: optimized.filename,
    mimeType: optimized.mimeType,
    originalBytes: optimized.originalBytes,
    optimizedBytes: optimized.optimizedBytes,
  };
}

export async function uploadSellerPropertyImage(
  file: File,
  submissionId: string,
  onProgress?: (percent: number) => void
): Promise<UploadedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(12);
  const optimized = await optimizeImageFile(file);
  onProgress?.(52);

  const cloudUrl = await persistSellerPhotoToCloud({
    submissionId,
    blob: optimized.blob,
    dataBase64: optimized.dataBase64,
    mimeType: optimized.mimeType,
    optimizedBytes: optimized.optimizedBytes,
  });

  onProgress?.(100);
  return {
    url: cloudUrl,
    filename: optimized.filename,
    mimeType: optimized.mimeType,
    originalBytes: optimized.originalBytes,
    optimizedBytes: optimized.optimizedBytes,
  };
}
