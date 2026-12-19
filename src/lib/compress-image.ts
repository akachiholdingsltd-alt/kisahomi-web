/**
 * Compresses any browser File (smartphone photo, PNG, JPEG, WebP) into an
 * ultra-lightweight WebP data URL (< 120 KB target) so uploads stay fast on
 * mobile connections and never cause site lag.
 */
export async function compressImageToWebP(
  file: File,
  maxDimension = 960,
  initialQuality = 0.72,
  targetMaxKb = 120
): Promise<{ dataUrl: string; sizeKb: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const encode = (q: number) => {
          let url = canvas.toDataURL('image/webp', q);
          if (!url.startsWith('data:image/webp')) {
            url = canvas.toDataURL('image/jpeg', q);
          }
          const kb = Math.max(1, Math.round(((url.length * 3) / 4) / 1024));
          return { url, kb };
        };

        let q = initialQuality;
        let result = encode(q);
        // Step down quality automatically until lightweight (< targetMaxKb)
        while (result.kb > targetMaxKb && q > 0.35) {
          q = Math.max(0.35, +(q - 0.1).toFixed(2));
          result = encode(q);
        }

        resolve({ dataUrl: result.url, sizeKb: result.kb });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
