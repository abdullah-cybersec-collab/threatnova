import { useEffect, useRef } from 'react';
import type { ColorMode, SeverityLevel, ThemePaletteId } from '../types';
import { getCanvasColors } from '../lib/themes';

interface Props {
  seed: string;
  severity: SeverityLevel;
  palette: ThemePaletteId;
  mode: ColorMode;
  category: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function ThreatCanvasThumb({ seed, severity, palette, mode, category }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 360;
    const h = 150;
    canvas.width = w;
    canvas.height = h;

    const { bg, accent, muted } = getCanvasColors(palette, mode);
    const s = hashSeed(seed);
    const styleVariant = s % 3;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial bloom
    const grad = ctx.createRadialGradient(
      w * (0.25 + ((s % 50) / 100)),
      h * (0.3 + (((s >> 4) % 40) / 100)),
      10,
      w * 0.5,
      h * 0.5,
      w * 0.72
    );
    grad.addColorStop(0, `${accent}36`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Hairline grid
    ctx.strokeStyle = muted;
    ctx.lineWidth = 0.6;
    for (let x = 0; x <= w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const sevColor =
      severity === 'CRITICAL'
        ? '#ef4444'
        : severity === 'HIGH'
          ? '#f97316'
          : accent;

    if (styleVariant === 0) {
      // Matrix telemetry columns
      ctx.font = '10px "JetBrains Mono", monospace';
      const cols = Math.floor(w / 18);
      const glyphs = '01A7F9X';
      for (let c = 0; c < cols; c++) {
        const colH = ((s + c * 37) % 10) + 3;
        for (let r = 0; r < colH; r++) {
          const ch = glyphs[(s + c * 13 + r * 7) % glyphs.length];
          ctx.fillStyle = r === colH - 1 ? sevColor : accent;
          ctx.globalAlpha = r === colH - 1 ? 0.85 : 0.14 + (r / colH) * 0.3;
          ctx.fillText(ch, 8 + c * 18, 16 + r * 14);
        }
      }
      ctx.globalAlpha = 1;
    } else if (styleVariant === 1) {
      // Radar rings & sweep
      const cx = w * 0.72;
      const cy = h * 0.52;
      for (let r = 18; r <= 78; r += 20) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const ang = ((s % 360) * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 78, ang - 0.5, ang);
      ctx.closePath();
      ctx.fillStyle = sevColor;
      ctx.globalAlpha = 0.22;
      ctx.fill();

      // Blip targets
      for (let i = 0; i < 4; i++) {
        const bx = cx + Math.cos(ang + i * 1.4) * (16 + ((s >> (i + 2)) % 52));
        const by = cy + Math.sin(ang + i * 1.4) * (14 + ((s >> (i + 3)) % 42));
        ctx.beginPath();
        ctx.arc(bx, by, i === 0 ? 3.5 : 2.2, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? sevColor : accent;
        ctx.globalAlpha = 0.9;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Signal oscilloscope waveform
      ctx.beginPath();
      const freq = 0.03 + ((s % 10) * 0.005);
      for (let x = 0; x <= w; x += 3) {
        const amp = 18 + Math.sin(x * 0.015 + s) * 18;
        const y = h * 0.54 + Math.sin(x * freq + s) * amp * Math.cos(x * 0.008);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = sevColor;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Quiet bottom-left category label
    ctx.fillStyle = mode === 'dark' ? 'rgba(255,255,255,0.72)' : 'rgba(17,17,21,0.72)';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(category.toUpperCase(), 12, h - 12);
  }, [seed, severity, palette, mode, category]);

  return (
    <canvas
      ref={ref}
      className="h-32 w-full rounded-t-xl object-cover"
      aria-hidden="true"
    />
  );
}
