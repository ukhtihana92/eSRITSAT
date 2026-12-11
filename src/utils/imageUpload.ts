const SAFE_IMAGE_URL_REGEX = /^(https:\/\/|data:image\/(png|jpeg|jpg|webp);base64,).*$/;

export function isValidImageUrl(url: string, maxChars: number): boolean {
  if (!url) return true;
  if (url.length > maxChars) return false;
  return SAFE_IMAGE_URL_REGEX.test(url);
}

interface CompressOptions {
  maxWidth: number;
  maxHeight: number;
  maxChars: number;
  preserveAlpha?: boolean;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Fail gambar tidak sah atau rosak. Sila pilih fail PNG, JPG, atau WEBP.'));
    };
    img.src = objectUrl;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  width: number,
  height: number,
  mimeType: 'image/png' | 'image/webp' | 'image/jpeg',
  quality?: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Pelayar tidak menyokong pemprosesan kanvas gambar.');
  }
  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return quality !== undefined ? canvas.toDataURL(mimeType, quality) : canvas.toDataURL(mimeType);
}

/**
 * Compresses and resizes an uploaded image file on the client so it stays safely
 * inside Firestore document size limits while preserving PNG transparency when needed.
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Sila pilih fail gambar sahaja (PNG, JPG, atau WEBP).');
  }

  const img = await loadImageFromFile(file);
  const ratio = Math.min(1, options.maxWidth / img.width, options.maxHeight / img.height);
  const baseW = Math.max(1, Math.round(img.width * ratio));
  const baseH = Math.max(1, Math.round(img.height * ratio));

  const isAlphaCandidate =
    Boolean(options.preserveAlpha) &&
    (file.type === 'image/png' || file.type === 'image/webp');

  // If alpha should be preserved (e.g. cutout portrait or crest), try WebP (alpha + small size) then PNG
  if (isAlphaCandidate) {
    const webpAttempt = renderToDataUrl(img, baseW, baseH, 'image/webp', 0.86);
    if (webpAttempt.startsWith('data:image/webp;base64,') && webpAttempt.length <= options.maxChars) {
      return webpAttempt;
    }

    for (const scale of [1, 0.85, 0.72, 0.6, 0.5]) {
      const w = Math.max(80, Math.round(baseW * scale));
      const h = Math.max(80, Math.round(baseH * scale));
      const webpScaled = renderToDataUrl(img, w, h, 'image/webp', 0.78);
      if (webpScaled.startsWith('data:image/webp;base64,') && webpScaled.length <= options.maxChars) {
        return webpScaled;
      }
      const pngScaled = renderToDataUrl(img, w, h, 'image/png');
      if (pngScaled.length <= options.maxChars) {
        return pngScaled;
      }
    }
  }

  // Standard opaque photo compression (WebP preferred, JPEG fallback)
  for (const scale of [1, 0.85, 0.7, 0.55]) {
    const w = Math.max(120, Math.round(baseW * scale));
    const h = Math.max(120, Math.round(baseH * scale));
    for (const quality of [0.84, 0.74, 0.64, 0.52]) {
      const webp = renderToDataUrl(img, w, h, 'image/webp', quality);
      if (webp.startsWith('data:image/webp;base64,') && webp.length <= options.maxChars) {
        return webp;
      }
      const jpeg = renderToDataUrl(img, w, h, 'image/jpeg', quality);
      if (jpeg.length <= options.maxChars) {
        return jpeg;
      }
    }
  }

  throw new Error(
    'Saiz fail gambar terlalu besar walaupun selepas dimampatkan. Sila pilih gambar beresolusi lebih kecil.'
  );
}
