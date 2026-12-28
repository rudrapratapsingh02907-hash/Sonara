const cache = new Map<string, string>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [168, 85, 247];
  return [
    parseInt(clean.slice(0, 2), 16) || 168,
    parseInt(clean.slice(2, 4), 16) || 85,
    parseInt(clean.slice(4, 6), 16) || 247,
  ];
}

export function hexToRgbString(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

/**
 * Gently extracts a vibrant accent color from local/CORS-allowed artwork using a tiny 16x16 canvas.
 * Falls back cleanly to provided accentHex if CORS taints the canvas or image fails to load.
 */
export async function extractDominantAccent(imageUrl: string, fallbackHex: string): Promise<string> {
  if (!imageUrl) return fallbackHex;
  const cached = cache.get(imageUrl);
  if (cached) return cached;

  // Skip cross-origin extraction if clearly remote & may block CORS canvas reads
  if (imageUrl.startsWith('http') && !imageUrl.startsWith(window.location.origin)) {
    return fallbackHex;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallbackHex);
          return;
        }
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let bestScore = -1;
        let bestR = 168;
        let bestG = 85;
        let bestB = 247;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (max + min) / 510;
          // Prefer saturated mid-bright colors for tasteful dynamic accents
          if (lum < 0.22 || lum > 0.85) continue;
          const score = sat * 1.4 + (1 - Math.abs(lum - 0.52));
          if (score > bestScore) {
            bestScore = score;
            bestR = r;
            bestG = g;
            bestB = b;
          }
        }
        const result = bestScore > 0.35 ? rgbToHex(bestR, bestG, bestB) : fallbackHex;
        cache.set(imageUrl, result);
        resolve(result);
      } catch {
        resolve(fallbackHex);
      }
    };
    img.onerror = () => resolve(fallbackHex);
    img.src = imageUrl;
  });
}
