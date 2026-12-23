import { useEffect, useRef } from 'react';

const SALVIA_IMAGE_SRC = '/src/assets/images/salvia_stipple_wide_1798037292724.jpg';

// Crop tightly around the botanical subject measured from the source image
const CROP_X = 0.225;
const CROP_Y = 0.04;
const CROP_W = 0.55;
const CROP_H = 0.92;

// Character density ramp (sparse -> dense) for fine ASCII tile-matrix rendering
const GLYPH_BANDS: string[][] = [
  ['.'],
  [':'],
  ['+', ':'],
  ['t', '+'],
  ['s', 't'],
  ['x', 's'],
  ['S', 'x'],
  ['X', 'S'],
  ['&', 'X'],
  ['%', '&'],
  ['#', '%'],
  ['@', '#'],
];

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function cellHash(col: number, row: number, bucket: number): number {
  let h =
    Math.imul(col + 31, 374761393) ^
    Math.imul(row + 17, 668265263) ^
    Math.imul(bucket, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

interface SalviaStippleProps {
  className?: string;
}

/**
 * Samples the botanical Salvia stipple engraving into an ultra-fine monochrome
 * ASCII tile-matrix with smooth tonal falloff, gentle breeze sway, and soft base fade.
 */
export function SalviaStipple({ className = '' }: SalviaStippleProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let disposed = false;

    // High-resolution luminance buffer preserves fine floret, calyx, and leaf detail
    const srcW = 360;
    const srcH = 360;
    let srcLum: Float32Array | null = null;
    let currentTime = 0;

    const sampleLum = (fx: number, fy: number): number => {
      if (!srcLum) return 0;
      const sx = fx * (srcW - 1);
      const sy = fy * (srcH - 1);
      if (sx < 0 || sy < 0 || sx >= srcW - 1 || sy >= srcH - 1) return 0;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const tx = sx - x0;
      const ty = sy - y0;
      const i00 = srcLum[y0 * srcW + x0];
      const i10 = srcLum[y0 * srcW + x0 + 1];
      const i01 = srcLum[(y0 + 1) * srcW + x0];
      const i11 = srcLum[(y0 + 1) * srcW + x0 + 1];
      return (i00 * (1 - tx) + i10 * tx) * (1 - ty) + (i01 * (1 - tx) + i11 * tx) * ty;
    };

    const draw = (time: number) => {
      currentTime = time;
      const width = Math.max(1, Math.round(container.clientWidth));
      const height = Math.max(1, Math.round(container.clientHeight));
      const dpr = Math.min(3, window.devicePixelRatio || 1);

      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!srcLum) return;

      // Ultra-fine square matrix (~88-100 columns) so petal & leaf clusters read crisply
      const targetCell = Math.max(2.6, Math.min(3.3, Math.min(width, height) / 92));
      const cols = Math.max(24, Math.floor(width / targetCell));
      const rows = Math.max(24, Math.floor(height / targetCell));
      const cell = Math.min(width / cols, height / rows);
      const pad = Math.max(0.35, cell * 0.14);
      const tileSize = Math.max(0.9, cell - pad);

      const offsetX = (width - cols * cell) * 0.5;
      const offsetY = (height - rows * cell) * 0.5;

      const fontSize = Math.max(2.5, Math.round(cell * 0.88 * 10) / 10);
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const gust = Math.sin(time * 0.82) * 0.02 + Math.sin(time * 1.72) * 0.008;
      const shimmerBucket = reducedMotion ? 0 : Math.floor(time * 2.5);

      for (let r = 0; r < rows; r++) {
        const vNorm = r / Math.max(1, rows - 1);
        const u = 1 - vNorm;
        const bend = (gust + Math.sin(time * 1.35 - u * 2.4) * 0.01) * u * u;
        // Soft bottom fade dissolves the cut stem base cleanly into #111111
        const baseFade = 1 - smoothstep(0.89, 1.0, vNorm);

        for (let c = 0; c < cols; c++) {
          const uNorm = c / Math.max(1, cols - 1);
          const fx = (uNorm - 0.5) * 1.05 + 0.5 - bend;
          const fy = vNorm;

          // Tight neighborhood sample keeps fine stipple clusters razor-sharp
          const c0 = sampleLum(fx, fy);
          const c1 = sampleLum(fx - 0.002, fy);
          const c2 = sampleLum(fx + 0.002, fy);
          const c3 = sampleLum(fx, fy - 0.002);
          const c4 = sampleLum(fx, fy + 0.002);
          const raw = c0 * 0.56 + (c1 + c2 + c3 + c4) * 0.11;

          // Smooth S-curve contrast with continuous luminance falloff
          const lifted = Math.pow(clamp01(raw * 1.18), 1.14);
          let lum = smoothstep(0.055, 0.89, lifted) * baseFade;

          // Subtle upward breathing ripple across florets
          if (!reducedMotion && lum > 0.14) {
            const wave = Math.sin(time * 1.85 - u * 4.4 + uNorm * 2.2) * 0.045;
            lum = clamp01(lum + wave * lum);
          }

          if (lum < 0.05) continue;

          const px = offsetX + c * cell;
          const py = offsetY + r * cell;

          // Continuous tile opacity & shade ramp
          const tileAlpha = Math.pow(smoothstep(0.16, 0.94, lum), 1.42) * 0.97;
          if (tileAlpha > 0.02) {
            const shade = Math.round(214 + smoothstep(0.38, 1.0, lum) * 38);
            ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade - 2}, ${tileAlpha.toFixed(3)})`;
            ctx.fillRect(px + pad * 0.5, py + pad * 0.5, tileSize, tileSize);
          }

          const bandIdx = Math.min(GLYPH_BANDS.length - 1, Math.floor(lum * GLYPH_BANDS.length));
          const chars = GLYPH_BANDS[bandIdx];
          const h = cellHash(c, r, shimmerBucket);
          const ch = chars.length === 1 ? chars[0] : chars[(h >>> 4) % chars.length];

          // Smooth glyph brightness ramp, inverting cleanly onto bright tiles
          if (tileAlpha >= 0.42) {
            const darkShade = Math.round(26 - smoothstep(0.42, 0.92, tileAlpha) * 14);
            ctx.fillStyle = `rgba(${darkShade}, ${darkShade}, ${darkShade}, 0.94)`;
          } else {
            const fgShade = Math.round(168 + smoothstep(0.05, 0.62, lum) * 78);
            const fgAlpha = 0.42 + smoothstep(0.05, 0.55, lum) * 0.54;
            ctx.fillStyle = `rgba(${fgShade}, ${fgShade}, ${fgShade - 2}, ${fgAlpha.toFixed(3)})`;
          }
          ctx.fillText(ch, px + cell * 0.5, py + cell * 0.52);
        }
      }
    };

    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      const off = document.createElement('canvas');
      off.width = srcW;
      off.height = srcH;
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.fillStyle = '#000000';
      octx.fillRect(0, 0, srcW, srcH);

      const sx = img.naturalWidth * CROP_X;
      const sy = img.naturalHeight * CROP_Y;
      const sw = img.naturalWidth * CROP_W;
      const sh = img.naturalHeight * CROP_H;
      octx.drawImage(img, sx, sy, sw, sh, 0, 0, srcW, srcH);

      const data = octx.getImageData(0, 0, srcW, srcH).data;
      const arr = new Float32Array(srcW * srcH);
      for (let i = 0; i < srcW * srcH; i++) {
        const idx = i * 4;
        arr[i] = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      }
      srcLum = arr;

      draw(0);
      if (reducedMotion) return;

      let t = 0;
      let last = performance.now();
      let acc = 0;
      const loop = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += dt;
        acc += dt;
        if (acc >= 0.04) {
          acc = 0;
          draw(t);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };
    img.src = SALVIA_IMAGE_SRC;

    const ro = new ResizeObserver(() => {
      if (!disposed) draw(currentTime);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
