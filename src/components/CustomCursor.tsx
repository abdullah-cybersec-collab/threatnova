import { useEffect, useRef } from 'react';
import type { ColorMode, ThemePaletteId } from '../types';
import { getCanvasColors } from '../lib/themes';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface Props {
  enabled: boolean;
  palette: ThemePaletteId;
  mode: ColorMode;
}

export function CustomCursor({ enabled, palette, mode }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || !isFinePointer || reducedMotion) {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    document.body.classList.add('custom-cursor-active');

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return () => {
        document.body.classList.remove('custom-cursor-active');
      };
    }

    const colors = getCanvasColors(palette, mode);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let lastX = targetX;
    let lastY = targetY;
    let visible = false;
    let hoverState: 'default' | 'interactive' | 'text' = 'default';
    let pressed = false;
    let angle = 0;

    const particles: Particle[] = [];
    const trail: Array<{ x: number; y: number; alpha: number }> = [];
    const ripples: Ripple[] = [];

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const dx = targetX - lastX;
      const dy = targetY - lastY;
      const speed = Math.hypot(dx, dy);

      trail.push({ x: targetX, y: targetY, alpha: 0.72 });
      if (trail.length > 26) trail.shift();

      if (speed > 2.2) {
        const count = Math.min(3, Math.floor(speed / 9) + 1);
        for (let i = 0; i < count; i++) {
          particles.push({
            x: targetX + (Math.random() - 0.5) * 6,
            y: targetY + (Math.random() - 0.5) * 6,
            vx: -dx * 0.08 + (Math.random() - 0.5) * 1.4,
            vy: -dy * 0.08 + (Math.random() - 0.5) * 1.4,
            life: 0,
            maxLife: 18 + Math.random() * 18,
            size: 1.5 + Math.random() * 2.2,
          });
        }
        if (particles.length > 70) particles.splice(0, particles.length - 70);
      }

      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (el?.closest('input, textarea, [contenteditable="true"]')) {
        hoverState = 'text';
      } else if (el?.closest('button, a, select, summary, [role="button"], [data-cursor="interactive"]')) {
        hoverState = 'interactive';
      } else {
        hoverState = 'default';
      }

      lastX = targetX;
      lastY = targetY;
    };

    const onDown = (e: MouseEvent) => {
      pressed = true;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: 46,
        alpha: 0.8,
      });
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
        const spd = 1.6 + Math.random() * 1.8;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 24 + Math.random() * 10,
          size: 2 + Math.random() * 1.4,
        });
      }
    };

    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      visible = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('mouseleave', onLeave);

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      angle += hoverState === 'interactive' ? 0.06 : 0.022;

      // Comet trail ribbon
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        p1.alpha *= 0.88;
        const ratio = i / trail.length;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = Math.max(0, p1.alpha * ratio * 0.55);
        ctx.lineWidth = ratio * 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      if (trail.length > 0 && trail[0].alpha < 0.02) trail.shift();

      // Spark particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const alpha = 1 - p.life / p.maxLife;
        if (alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = colors.accent;
        ctx.globalAlpha = alpha * 0.78;
        ctx.fill();
      }

      // Click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.18 + 0.8;
        r.alpha *= 0.89;
        if (r.alpha < 0.03 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      if (dotRef.current) {
        const scale = pressed ? 0.6 : hoverState === 'interactive' ? 1.4 : 1;
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }

      if (ringRef.current) {
        const sizeScale = pressed
          ? 0.78
          : hoverState === 'interactive'
            ? 1.45
            : hoverState === 'text'
              ? 0.65
              : 1;
        ringRef.current.style.opacity = visible ? '1' : '0';
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) rotate(${angle}rad) scale(${sizeScale})`;
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      document.body.classList.remove('custom-cursor-active');
    };
  }, [enabled, palette, mode]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] hidden [@media(hover:hover)_and_(pointer:fine)]:block" aria-hidden="true">
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />
      {/* Outer rotating reticle */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-9 w-9 rounded-full opacity-0 transition-opacity duration-150"
        style={{
          border: '1.5px dashed var(--accent)',
          boxShadow: '0 0 18px var(--accent-glow)',
        }}
      />
      {/* Precision center beacon */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2.5 w-2.5 rounded-full opacity-0 transition-opacity duration-150"
        style={{
          backgroundColor: 'var(--accent)',
          boxShadow: '0 0 12px var(--accent)',
        }}
      />
    </div>
  );
}
