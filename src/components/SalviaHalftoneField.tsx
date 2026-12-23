import { useEffect, useRef } from 'react';

const SALVIA_FIELD_SRC = '/src/assets/images/salvia_field_mono_1798038126052.jpg';

// Crop tightly below the empty upper sky so the receding horizon and crisp foreground spikes fill the band
const CROP_Y = 0.28;
const CROP_H = 0.72;

// Classic lithographic halftone screen angle (radians)
const SCREEN_ANGLE = (20 * Math.PI) / 180;
const COS_A = Math.cos(SCREEN_ANGLE);
const SIN_A = Math.sin(SCREEN_ANGLE);

// Alpha buckets keep Canvas2D rendering fast while producing smooth tonal gradation
const BUCKET_COUNT = 16;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

interface SalviaHalftoneFieldProps {
  className?: string;
}

/**
 * Renders a wide panoramic monochrome Salvia flower field as a smooth,
 * angled halftone dot screen along the bottom edge of the viewport.
 */
export function SalviaHalftoneField({ className = '' }: SalviaHalftoneFieldProps) {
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

    // Seamless wide panoramic luminance buffer (composited from cropped source)
    let bufW = 0;
    let bufH = 0;
    let bufLum: Float32Array | null = null;
    let aspect = 4.6;

    const sampleLum = (u: number, v: number): number => {
      if (!bufLum || bufW === 0 || bufH === 0) return 0;
      if (v < 0 || v >= 1) return 0;

      // Wrap horizontally seamlessly across the panoramic field
      const wu = ((u % 1) + 1) % 1;
      const sx = wu * (bufW - 1);
      const sy = v * (bufH - 1);
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = (x0 + 1) % bufW;
      const y1 = Math.min(bufH - 1, y0 + 1);
      const tx = sx - x0;
      const ty = sy - y0;

      const i00 = bufLum[y0 * bufW + x0];
      const i10 = bufLum[y0 * bufW + x1];
      const i01 = bufLum[y1 * bufW + x0];
      const i11 = bufLum[y1 * bufW + x1];

      return (i00 * (1 - tx) + i10 * tx) * (1 - ty) + (i01 * (1 - tx) + i11 * tx) * ty;
    };

    let currentTime = 0;

    const draw = (time: number) => {
      currentTime = time;
      const width = Math.max(1, Math.round(container.clientWidth));
      const height = Math.max(1, Math.round(container.clientHeight));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!bufLum) return;

      // Maintain natural botanical spike proportions using cover-style horizontal scaling
      const viewAspect = width / height;
      const uScale = viewAspect / aspect;
      const uSpan = Math.min(1, uScale);
      const uOffset = (1 - uSpan) * 0.5;

      // Fine halftone pitch tuned for smooth, silky photographic gradation edge-to-edge
      const spacing = Math.max(3.6, Math.min(4.8, width / 360));
      const maxRadius = spacing * 0.43;

      // Compute rotated grid bounds covering the entire viewport rectangle
      const halfW = width * 0.5;
      const halfH = height * 0.5;
      const rxExtent = Math.abs(halfW * COS_A) + Math.abs(halfH * SIN_A) + spacing;
      const ryExtent = Math.abs(halfW * SIN_A) + Math.abs(halfH * COS_A) + spacing;

      const minI = Math.floor(-rxExtent / spacing);
      const maxI = Math.ceil(rxExtent / spacing);
      const minJ = Math.floor(-ryExtent / spacing);
      const maxJ = Math.ceil(ryExtent / spacing);

      // Bucket arcs by alpha tier for velvety smooth tonal falloff and high FPS
      const bucketCoords: Array<number[]> = Array.from({ length: BUCKET_COUNT }, () => []);

      for (let j = minJ; j <= maxJ; j++) {
        const ry = j * spacing;
        const ryCos = ry * COS_A;
        const rySin = ry * SIN_A;

        for (let i = minI; i <= maxI; i++) {
          const rx = i * spacing;
          const px = halfW + rx * COS_A - rySin;
          const py = halfH + rx * SIN_A + ryCos;

          if (px < -spacing || px > width + spacing || py < -spacing || py > height + spacing) {
            continue;
          }

          const xNorm = px / width;
          const yNorm = py / height;

          // Gentle soft top dissolve so the horizon emerges organically out of #111111
          const topFade = smoothstep(0.02, 0.28, yNorm);
          if (topFade <= 0.005) continue;

          // Rooted stems stay anchored at bottom while upper spikes drift gently in a breeze
          const swayWeight = Math.pow(Math.max(0, 1 - yNorm), 1.45);
          const wind = reducedMotion
            ? 0
            : (Math.sin(time * 0.58 + xNorm * 6.8) * 0.0042 +
                Math.sin(time * 1.12 - xNorm * 3.9 + yNorm * 2.2) * 0.0018) *
              swayWeight;

          // Sample panoramic buffer with slight horizontal softening for silky halftone transitions
          const u = uOffset + xNorm * uSpan - wind;
          const v = yNorm;
          const c0 = sampleLum(u, v);
          const c1 = sampleLum(u - 0.0011, v);
          const c2 = sampleLum(u + 0.0011, v);
          const raw = c0 * 0.64 + (c1 + c2) * 0.18;

          // Smooth, low-to-medium gentle contrast curve without harsh clipping
          const lifted = Math.pow(clamp01(raw * 1.04), 0.92);
          let tone = smoothstep(0.03, 0.96, lifted) * topFade;

          // Faint breathing modulation across the sunlit plumes
          if (!reducedMotion && tone > 0.08) {
            tone = clamp01(tone + Math.sin(time * 1.05 + xNorm * 8.5 - yNorm * 3.0) * 0.022 * tone);
          }

          if (tone < 0.032) continue;

          // Radius scales smoothly with luminance; soft alpha ramp completes the misty look
          const radius = maxRadius * Math.pow(tone, 0.7);
          if (radius < 0.28) continue;

          const normAlpha = clamp01(Math.pow(tone, 0.85));
          const bucketIdx = Math.min(BUCKET_COUNT - 1, Math.floor(normAlpha * BUCKET_COUNT));
          bucketCoords[bucketIdx].push(px, py, radius);
        }
      }

      for (let b = 0; b < BUCKET_COUNT; b++) {
        const list = bucketCoords[b];
        if (list.length === 0) continue;
        const t = (b + 0.5) / BUCKET_COUNT;
        const alpha = (0.14 + t * 0.78).toFixed(3);
        const shade = Math.round(218 + t * 28);
        ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade - 2}, ${alpha})`;
        ctx.beginPath();
        for (let k = 0; k < list.length; k += 3) {
          const x = list[k];
          const y = list[k + 1];
          const r = list[k + 2];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const img = new Image();
    img.onload = () => {
      if (disposed) return;

      const srcX = 0;
      const srcY = img.naturalHeight * CROP_Y;
      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight * CROP_H;

      // Composite two panels with a wide cosine crossfade to create a natural ~4.4:1 panorama
      // so foreground spikes stay un-squashed and rich across wide desktop screens
      const panelW = 760;
      const panelH = Math.max(180, Math.round(panelW * (srcH / srcW)));
      const overlap = Math.round(panelW * 0.24);
      const totalW = panelW * 2 - overlap;

      // Prepare single cropped panel data
      const pCanvas = document.createElement('canvas');
      pCanvas.width = panelW;
      pCanvas.height = panelH;
      const pctx = pCanvas.getContext('2d');
      if (!pctx) return;
      pctx.fillStyle = '#000000';
      pctx.fillRect(0, 0, panelW, panelH);
      pctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, panelW, panelH);

      // Prepare a softly shifted second panel to avoid obvious repetition
      const p1 = pctx.getImageData(0, 0, panelW, panelH).data;

      // Draw blended panorama into luminance array
      const lum = new Float32Array(totalW * panelH);
      const p2Start = panelW - overlap;

      for (let y = 0; y < panelH; y++) {
        // Subtle 4px vertical shift on second panel breaks horizon symmetry
        const y2 = Math.min(panelH - 1, Math.max(0, y + 4));
        const rowOut = y * totalW;
        const row1 = y * panelW;
        const row2 = y2 * panelW;

        for (let x = 0; x < totalW; x++) {
          let l = 0;
          if (x < p2Start) {
            const idx = (row1 + x) * 4;
            l = (0.299 * p1[idx] + 0.587 * p1[idx + 1] + 0.114 * p1[idx + 2]) / 255;
          } else if (x < panelW) {
            // Smooth cosine crossfade over the overlap zone
            const t = (x - p2Start) / overlap;
            const w = 0.5 - 0.5 * Math.cos(t * Math.PI);
            // Offset second panel read horizontally and subtly mirror for rich organic density
            const x2Raw = x - p2Start;
            const x2 = panelW - 1 - x2Raw;
            const idx1 = (row1 + x) * 4;
            const idx2 = (row2 + x2) * 4;
            const l1 = (0.299 * p1[idx1] + 0.587 * p1[idx1 + 1] + 0.114 * p1[idx1 + 2]) / 255;
            const l2 = (0.299 * p1[idx2] + 0.587 * p1[idx2 + 1] + 0.114 * p1[idx2 + 2]) / 255;
            l = l1 * (1 - w) + l2 * w;
          } else {
            // Mirror right continuation seamlessly from panel 1
            const x2Raw = x - p2Start;
            const x2 = Math.max(0, panelW - 1 - x2Raw);
            const idx2 = (row2 + x2) * 4;
            l = (0.299 * p1[idx2] + 0.587 * p1[idx2 + 1] + 0.114 * p1[idx2 + 2]) / 255;
          }
          lum[rowOut + x] = l;
        }
      }

      bufW = totalW;
      bufH = panelH;
      bufLum = lum;
      aspect = totalW / panelH;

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
        if (acc >= 0.042) {
          acc = 0;
          draw(t);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };
    img.src = SALVIA_FIELD_SRC;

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
