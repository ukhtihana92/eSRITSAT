import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/mediapipe/selfie_segmenter.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Gagal membaca fail gambar untuk potongan bentuk badan.'));
    img.src = src;
  });
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Checks if a portrait already has a transparent background (e.g. pre-cut PNG).
 */
function hasExistingTransparency(data: Uint8ClampedArray, w: number, h: number): boolean {
  let borderSamples = 0;
  let transparentSamples = 0;

  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));

  for (let x = 0; x < w; x += stepX) {
    borderSamples++;
    if (data[(x) * 4 + 3] < 24) transparentSamples++;
  }
  for (let y = 0; y < h; y += stepY) {
    borderSamples += 2;
    if (data[(y * w) * 4 + 3] < 24) transparentSamples++;
    if (data[(y * w + (w - 1)) * 4 + 3] < 24) transparentSamples++;
  }

  return borderSamples > 0 && transparentSamples / borderSamples > 0.25;
}

/**
 * Fallback studio/solid-background remover using border-connected BFS flood fill.
 */
function applyBorderFloodFillMask(
  pixels: Uint8ClampedArray,
  w: number,
  h: number
): void {
  // Sample top-left, top-right, and top-center-edge background color
  const sampleCoords = [
    [2, 2],
    [w - 3, 2],
    [2, Math.floor(h * 0.25)],
    [w - 3, Math.floor(h * 0.25)],
  ];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (const [sx, sy] of sampleCoords) {
    if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
      const idx = (sy * w + sx) * 4;
      rSum += pixels[idx];
      gSum += pixels[idx + 1];
      bSum += pixels[idx + 2];
      count++;
    }
  }
  if (count === 0) return;
  const bgR = rSum / count;
  const bgG = gSum / count;
  const bgB = bSum / count;

  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const colorDist = (pIdx: number) => {
    const o = pIdx * 4;
    const dr = pixels[o] - bgR;
    const dg = pixels[o + 1] - bgG;
    const db = pixels[o + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const hardThresh = 46;
  const softThresh = 74;

  const enqueueIfBg = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    if (colorDist(p) <= softThresh) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueueIfBg(cx - 1, cy);
    if (cx < w - 1) enqueueIfBg(cx + 1, cy);
    if (cy > 0) enqueueIfBg(cx, cy - 1);
    if (cy < h - 1) enqueueIfBg(cx, cy + 1);
  }

  for (let p = 0; p < w * h; p++) {
    if (isBg[p]) {
      const d = colorDist(p);
      if (d <= hardThresh) {
        pixels[p * 4 + 3] = 0;
      } else {
        const factor = smoothstep(hardThresh, softThresh, d);
        pixels[p * 4 + 3] = Math.round(pixels[p * 4 + 3] * factor);
      }
    }
  }
}

/**
 * Crops tightly around the non-transparent body pixels, leaves clean breathing
 * margin on top/left/right for the body-hugging white sticker border, aligns
 * the torso cleanly to the bottom edge, and encodes within maxChars.
 */
function cropAndEncodeCutout(
  srcCanvas: HTMLCanvasElement,
  maxWidth: number,
  maxHeight: number,
  maxChars: number
): string {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const ctx = srcCanvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas tidak disokong.');

  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 36) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found || maxX <= minX + 10 || maxY <= minY + 10) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  // Breathing room around head & shoulders so the white sticker outline never clips
  const padSide = Math.max(14, Math.round(cropW * 0.06));
  const padTop = Math.max(14, Math.round(cropH * 0.05));
  const padBottom = 4;

  const rawOutW = cropW + padSide * 2;
  const rawOutH = cropH + padTop + padBottom;
  const fitRatio = Math.min(1, maxWidth / rawOutW, maxHeight / rawOutH);
  const baseW = Math.max(80, Math.round(rawOutW * fitRatio));
  const baseH = Math.max(80, Math.round(rawOutH * fitRatio));

  const renderScaled = (scale: number, mime: 'image/webp' | 'image/png', quality?: number) => {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.max(64, Math.round(baseW * scale));
    outCanvas.height = Math.max(64, Math.round(baseH * scale));
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Kanvas tidak disokong.');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    const dx = Math.round(padSide * fitRatio * scale);
    const dy = Math.round(padTop * fitRatio * scale);
    const dw = Math.round(cropW * fitRatio * scale);
    const dh = Math.round(cropH * fitRatio * scale);

    outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, dx, dy, dw, dh);
    return quality !== undefined ? outCanvas.toDataURL(mime, quality) : outCanvas.toDataURL(mime);
  };

  for (const scale of [1, 0.88, 0.76, 0.64, 0.52]) {
    const webp = renderScaled(scale, 'image/webp', 0.86);
    if (webp.startsWith('data:image/webp;base64,') && webp.length <= maxChars) {
      return webp;
    }
    const png = renderScaled(scale, 'image/png');
    if (png.length <= maxChars) {
      return png;
    }
  }

  return renderScaled(0.45, 'image/webp', 0.78);
}

/**
 * Removes background from a teacher portrait so it follows the exact body contour
 * (head, tudung/songkok, shoulders & torso) while preserving 100% of the real face.
 */
export async function cutoutPortraitFromUrl(
  imageUrl: string,
  options?: { maxWidth?: number; maxHeight?: number; maxChars?: number; forceReprocess?: boolean }
): Promise<{ dataUrl: string; alreadyTransparent: boolean }> {
  const maxWidth = options?.maxWidth ?? 420;
  const maxHeight = options?.maxHeight ?? 520;
  const maxChars = options?.maxChars ?? 300000;

  const img = await loadImageElement(imageUrl);

  // Work at balanced resolution for fast & crisp segmentation
  const workRatio = Math.min(1, 560 / Math.max(img.width, img.height));
  const workW = Math.max(64, Math.round(img.width * workRatio));
  const workH = Math.max(64, Math.round(img.height * workRatio));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!workCtx) {
    throw new Error('Pelayar tidak menyokong pemprosesan kanvas.');
  }
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, 0, 0, workW, workH);

  const imgData = workCtx.getImageData(0, 0, workW, workH);

  // If image is ALREADY a transparent cutout PNG/WebP, just trim & align cleanly
  if (!options?.forceReprocess && hasExistingTransparency(imgData.data, workW, workH)) {
    return {
      dataUrl: cropAndEncodeCutout(workCanvas, maxWidth, maxHeight, maxChars),
      alreadyTransparent: true,
    };
  }

  // Primary path: MediaPipe Selfie Segmenter (local WASM + 244KB TFLite model)
  let segmented = false;
  try {
    const segmenter = await getSegmenter();
    const result = segmenter.segment(workCanvas);
    try {
      const masks = result.confidenceMasks;
      if (masks && masks.length > 0) {
        // Selfie segmenter outputs foreground mask (index 0 for 1-channel, index 1 for 2-channel)
        const maskObj = masks.length > 1 ? masks[1] : masks[0];
        const maskData = maskObj.getAsFloat32Array();
        const maskW = maskObj.width;
        const maskH = maskObj.height;

        if (maskData.length === maskW * maskH) {
          // Verify polarity: center-lower torso should have higher confidence than top corners
          const sampleMask = (nx: number, ny: number) => {
            const mx = Math.max(0, Math.min(maskW - 1, Math.round(nx * (maskW - 1))));
            const my = Math.max(0, Math.min(maskH - 1, Math.round(ny * (maskH - 1))));
            return maskData[my * maskW + mx];
          };
          const cornerAvg =
            (sampleMask(0.03, 0.03) + sampleMask(0.97, 0.03) + sampleMask(0.03, 0.2) + sampleMask(0.97, 0.2)) / 4;
          const centerAvg =
            (sampleMask(0.5, 0.45) + sampleMask(0.5, 0.65) + sampleMask(0.5, 0.8)) / 3;
          const invert = cornerAvg > centerAvg + 0.15;

          const pixels = imgData.data;
          for (let y = 0; y < workH; y++) {
            const my = Math.min(maskH - 1, Math.floor((y * maskH) / workH));
            for (let x = 0; x < workW; x++) {
              const mx = Math.min(maskW - 1, Math.floor((x * maskW) / workW));
              const rawProb = maskData[my * maskW + mx];
              const personProb = invert ? 1 - rawProb : rawProb;
              const alphaFactor = smoothstep(0.32, 0.68, personProb);
              const pIdx = (y * workW + x) * 4;
              pixels[pIdx + 3] = Math.round(pixels[pIdx + 3] * alphaFactor);
            }
          }

          workCtx.putImageData(imgData, 0, 0);
          segmented = true;
        }
      }
    } finally {
      result.close();
    }
  } catch (err) {
    console.warn('Segmentasi MediaPipe gagal, guna mod sandaran:', err);
  }

  // Fallback path if MediaPipe WASM/TFLite cannot run on device
  if (!segmented) {
    applyBorderFloodFillMask(imgData.data, workW, workH);
    workCtx.putImageData(imgData, 0, 0);
  }

  return {
    dataUrl: cropAndEncodeCutout(workCanvas, maxWidth, maxHeight, maxChars),
    alreadyTransparent: false,
  };
}

export async function cutoutPortraitFromFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Sila pilih fail gambar sahaja (PNG, JPG, atau WEBP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const { dataUrl } = await cutoutPortraitFromUrl(objectUrl);
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
