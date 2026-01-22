/**
 * Extracts the dominant color from an image.
 *
 * Uses Canvas API to sample pixels and find the most prominent color,
 * filtering out near-white and near-black colors which are often logo backgrounds.
 */
export async function extractDominantColor(imageUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";

        img.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");

                if (!ctx) {
                    reject(new Error("Não foi possível criar contexto do canvas."));
                    return;
                }

                // Scale down for performance - we don't need full resolution for color sampling
                const maxSize = 100;
                const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
                canvas.width = img.width * scale;
                canvas.height = img.height * scale;

                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const pixels = imageData.data;

                // Color frequency map: key = "r,g,b" => count
                const colorCounts = new Map<string, { r: number; g: number; b: number; count: number }>();

                for (let i = 0; i < pixels.length; i += 4) {
                    const r = pixels[i];
                    const g = pixels[i + 1];
                    const b = pixels[i + 2];
                    const a = pixels[i + 3];

                    // Skip transparent pixels
                    if (a < 128) continue;

                    // Skip near-white colors (likely background)
                    if (r > 240 && g > 240 && b > 240) continue;

                    // Skip near-black colors (often outlines or text)
                    if (r < 15 && g < 15 && b < 15) continue;

                    // Skip very light grays
                    if (Math.abs(r - g) < 10 && Math.abs(g - b) < 10 && r > 200) continue;

                    // Quantize colors to reduce noise (group similar colors)
                    const qr = Math.round(r / 16) * 16;
                    const qg = Math.round(g / 16) * 16;
                    const qb = Math.round(b / 16) * 16;
                    const key = `${qr},${qg},${qb}`;

                    const existing = colorCounts.get(key);
                    if (existing) {
                        existing.count++;
                        // Average the actual colors for better accuracy
                        existing.r = Math.round((existing.r * (existing.count - 1) + r) / existing.count);
                        existing.g = Math.round((existing.g * (existing.count - 1) + g) / existing.count);
                        existing.b = Math.round((existing.b * (existing.count - 1) + b) / existing.count);
                    } else {
                        colorCounts.set(key, { r, g, b, count: 1 });
                    }
                }

                if (colorCounts.size === 0) {
                    // Fallback to default brand color if no valid colors found
                    resolve("#7C3AED");
                    return;
                }

                // Find the most frequent color, weighted by saturation
                let bestColor = { r: 124, g: 58, b: 237 }; // Default brand purple
                let bestScore = 0;

                for (const color of Array.from(colorCounts.values())) {
                    // Calculate saturation (0-1)
                    const max = Math.max(color.r, color.g, color.b);
                    const min = Math.min(color.r, color.g, color.b);
                    const saturation = max === 0 ? 0 : (max - min) / max;

                    // Score = count * saturation bonus (prefer saturated colors)
                    const score = color.count * (1 + saturation * 2);

                    if (score > bestScore) {
                        bestScore = score;
                        bestColor = color;
                    }
                }

                // Convert to hex
                const toHex = (n: number) => n.toString(16).padStart(2, "0");
                const hex = `#${toHex(bestColor.r)}${toHex(bestColor.g)}${toHex(bestColor.b)}`.toUpperCase();

                resolve(hex);
            } catch (error) {
                reject(error);
            }
        };

        img.onerror = () => {
            reject(new Error("Falha ao carregar imagem para extração de cor."));
        };

        img.src = imageUrl;
    });
}
