import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { ClearedEvent, TILE_META } from '../game/types';

export interface FxHandle {
  emitEvents: (events: ClearedEvent[], rows: number, cols: number, comboLabel?: string) => void;
  emitRipple: (row: number, col: number, rows: number, cols: number, color?: string) => void;
  emitPointerTrail: (xPx: number, yPx: number, color?: string) => void;
  clear: () => void;
}

type ParticleShape = 'orb' | 'shard' | 'spark' | 'star';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  shape: ParticleShape;
  life: number;
  maxLife: number;
  gravity: number;
}

interface Beam {
  kind: 'h' | 'v';
  pos: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface Starburst {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  rot: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface LaserRay {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  seed: number;
}

const POOL_SIZE = 280;

export const ParticleCanvas = React.forwardRef<FxHandle, { reducedMotion: boolean }>(
  ({ reducedMotion }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number>(0);

    const particlesRef = useRef<Particle[]>(
      Array.from({ length: POOL_SIZE }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        rot: 0,
        vrot: 0,
        color: '#fff',
        shape: 'orb',
        life: 0,
        maxLife: 0.5,
        gravity: 220,
      })),
    );
    const cursorRef = useRef(0);
    const beamsRef = useRef<Beam[]>([]);
    const raysRef = useRef<LaserRay[]>([]);
    const ringsRef = useRef<ShockRing[]>([]);
    const burstsRef = useRef<Starburst[]>([]);
    const textsRef = useRef<FloatingText[]>([]);
    const flashRef = useRef<{ alpha: number; color: string }>({ alpha: 0, color: '#fff' });

    const startLoop = () => {
      if (rafRef.current !== null) return;
      lastTimeRef.current = performance.now();
      const tick = (now: number) => {
        const dt = Math.max(0, Math.min((now - lastTimeRef.current) / 1000, 0.05));
        lastTimeRef.current = now;

        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = null;
          return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          rafRef.current = null;
          return;
        }

        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;
        ctx.clearRect(0, 0, w, h);

        let anyActive = false;

        // Subtle atmospheric energy flash on big blasts
        if (flashRef.current.alpha > 0.005) {
          anyActive = true;
          ctx.save();
          ctx.globalAlpha = flashRef.current.alpha;
          const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.72);
          grad.addColorStop(0, flashRef.current.color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          flashRef.current.alpha *= Math.pow(0.08, dt);
        } else {
          flashRef.current.alpha = 0;
        }

        // Additive glow pass for beams, rays, rings, starbursts, and sparks
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Chromatic Beams (row / column clears)
        for (let i = beamsRef.current.length - 1; i >= 0; i--) {
          const b = beamsRef.current[i];
          b.life += dt;
          if (b.life >= b.maxLife) {
            beamsRef.current.splice(i, 1);
            continue;
          }
          anyActive = true;
          const t = b.life / b.maxLife;
          const alpha = Math.max(0, 1 - t);
          const outer = (38 * (1 - t * 0.65) + 8);
          const inner = (12 * alpha + 3);
          ctx.globalAlpha = alpha * 0.45;
          ctx.fillStyle = b.color;
          if (b.kind === 'h') {
            ctx.fillRect(0, b.pos - outer / 2, w, outer);
            ctx.globalAlpha = alpha * 0.92;
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(0, b.pos - inner, w, inner * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, b.pos - inner * 0.45, w, inner * 0.9);
          } else {
            ctx.fillRect(b.pos - outer / 2, 0, outer, h);
            ctx.globalAlpha = alpha * 0.92;
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(b.pos - inner, 0, inner * 2, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(b.pos - inner * 0.45, 0, inner * 0.9, h);
          }
        }

        // Arcing multi-ray converging laser block beams
        for (let i = raysRef.current.length - 1; i >= 0; i--) {
          const ray = raysRef.current[i];
          ray.life += dt;
          if (ray.life >= ray.maxLife) {
            raysRef.current.splice(i, 1);
            continue;
          }
          anyActive = true;
          const alpha = Math.max(0, 1 - ray.life / ray.maxLife);
          const midX = (ray.x1 + ray.x2) * 0.5;
          const midY = (ray.y1 + ray.y2) * 0.5;
          const dx = ray.x2 - ray.x1;
          const dy = ray.y2 - ray.y1;
          const len = Math.max(1, Math.hypot(dx, dy));
          const jitter = Math.sin(now * 0.045 + ray.seed) * 14 * alpha;
          const cx = midX - (dy / len) * jitter;
          const cy = midY + (dx / len) * jitter;

          ctx.lineCap = 'round';
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = ray.color;
          ctx.lineWidth = 14 * alpha + 3;
          ctx.beginPath();
          ctx.moveTo(ray.x1, ray.y1);
          ctx.quadraticCurveTo(cx, cy, ray.x2, ray.y2);
          ctx.stroke();

          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.6 * alpha + 1.2;
          ctx.beginPath();
          ctx.moveTo(ray.x1, ray.y1);
          ctx.quadraticCurveTo(cx, cy, ray.x2, ray.y2);
          ctx.stroke();
        }

        // Shockwave rings
        for (let i = ringsRef.current.length - 1; i >= 0; i--) {
          const ring = ringsRef.current[i];
          ring.life += dt;
          if (ring.life >= ring.maxLife) {
            ringsRef.current.splice(i, 1);
            continue;
          }
          anyActive = true;
          const t = Math.max(0, Math.min(1, ring.life / ring.maxLife));
          const eased = 1 - Math.pow(1 - t, 3);
          const radius = Math.max(0, ring.maxRadius * eased);
          if (radius <= 0.01) continue;
          ctx.globalAlpha = Math.max(0, 1 - t);
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = Math.max(0.5, ring.lineWidth * (1 - t) + 1);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 4-point starburst flares
        for (let i = burstsRef.current.length - 1; i >= 0; i--) {
          const sb = burstsRef.current[i];
          sb.life += dt;
          if (sb.life >= sb.maxLife) {
            burstsRef.current.splice(i, 1);
            continue;
          }
          anyActive = true;
          const t = Math.max(0, Math.min(1, sb.life / sb.maxLife));
          const scale = Math.max(0, t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65);
          const r = Math.max(0, sb.maxRadius * scale);
          const inner = r * 0.22;
          ctx.save();
          ctx.translate(sb.x, sb.y);
          ctx.rotate(sb.rot + t * 0.4);
          ctx.globalAlpha = Math.max(0, 1 - t) * 0.9;
          ctx.fillStyle = sb.color;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? r : inner;
            const ang = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Pooled particles (orbs, sparks, crystal shards, twinkling stars)
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const p = pool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          anyActive = true;
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          const sz = p.size * (0.35 + 0.65 * alpha);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;

          if (p.shape === 'shard') {
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.6);
            ctx.lineTo(sz * 0.85, 0);
            ctx.lineTo(0, sz * 1.4);
            ctx.lineTo(-sz * 0.85, 0);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'spark') {
            ctx.fillRect(-sz * 1.9, -sz * 0.38, sz * 3.8, sz * 0.76);
          } else if (p.shape === 'star') {
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.5);
            ctx.lineTo(sz * 0.45, -sz * 0.45);
            ctx.lineTo(sz * 1.5, 0);
            ctx.lineTo(sz * 0.45, sz * 0.45);
            ctx.lineTo(0, sz * 1.5);
            ctx.lineTo(-sz * 0.45, sz * 0.45);
            ctx.lineTo(-sz * 1.5, 0);
            ctx.lineTo(-sz * 0.45, -sz * 0.45);
            ctx.closePath();
            ctx.fill();
          } else {
            const radius = Math.max(0, sz);
            if (radius > 0.01) {
              ctx.beginPath();
              ctx.arc(0, 0, radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
        ctx.restore();

        // Floating combo callouts with pop-scale easing
        for (let i = textsRef.current.length - 1; i >= 0; i--) {
          const ft = textsRef.current[i];
          ft.life += dt;
          if (ft.life >= ft.maxLife) {
            textsRef.current.splice(i, 1);
            continue;
          }
          anyActive = true;
          const t = ft.life / ft.maxLife;
          const pop = t < 0.16 ? 0.65 + (t / 0.16) * 0.55 : t < 0.32 ? 1.2 - ((t - 0.16) / 0.16) * 0.2 : 1;
          const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.28) / 0.72);
          ctx.save();
          ctx.translate(ft.x, ft.y - t * 52);
          ctx.scale(pop, pop);
          ctx.globalAlpha = alpha;
          ctx.font = '800 24px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#090e20';
          ctx.strokeText(ft.text, 0, 0);
          ctx.shadowColor = ft.color;
          ctx.shadowBlur = 14;
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, 0, 0);
          ctx.restore();
        }

        if (anyActive) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    useEffect(() => {
      const resize = () => {
        const canvas = canvasRef.current;
        if (!canvas || !canvas.parentElement) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      const ro = new ResizeObserver(resize);
      if (canvasRef.current?.parentElement) {
        ro.observe(canvasRef.current.parentElement);
      }
      return () => {
        ro.disconnect();
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }, []);

    const allocParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      color: string,
      shape: ParticleShape,
      maxLife: number,
      gravity = 220,
    ) => {
      const pool = particlesRef.current;
      const p = pool[cursorRef.current];
      cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.rot = Math.atan2(vy, vx);
      p.vrot = shape === 'shard' ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 4;
      p.color = color;
      p.shape = shape;
      p.life = 0;
      p.maxLife = maxLife;
      p.gravity = gravity;
    };

    useImperativeHandle(ref, () => ({
      emitPointerTrail: (xPx, yPx, color = '#ffd670') => {
        if (reducedMotion) return;
        const angle = Math.random() * Math.PI * 2;
        const spd = 12 + Math.random() * 34;
        allocParticle(
          xPx + (Math.random() - 0.5) * 8,
          yPx + (Math.random() - 0.5) * 8,
          Math.cos(angle) * spd,
          Math.sin(angle) * spd - 16,
          1.8 + Math.random() * 1.8,
          Math.random() < 0.35 ? '#ffffff' : color,
          Math.random() < 0.55 ? 'star' : 'orb',
          0.32 + Math.random() * 0.2,
          -18,
        );
        startLoop();
      },
      emitRipple: (row, col, rows, cols, color = '#ffd670') => {
        if (reducedMotion) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = window.devicePixelRatio || 1;
        const cellW = canvas.width / dpr / cols;
        const cellH = canvas.height / dpr / rows;
        const cx = (col + 0.5) * cellW;
        const cy = (row + 0.5) * cellH;
        ringsRef.current.push({
          x: cx,
          y: cy,
          maxRadius: Math.max(cellW, cellH) * 0.82,
          color,
          lineWidth: 3.5,
          life: 0,
          maxLife: 0.34,
        });
        startLoop();
      },
      emitEvents: (events, rows, cols, comboLabel) => {
        if (reducedMotion) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;
        const cellW = w / cols;
        const cellH = h / rows;

        const spawnBurst = (
          cx: number,
          cy: number,
          color: string,
          count: number,
          shape: ParticleShape = 'orb',
          speedScale = 1,
        ) => {
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (65 + Math.random() * 210) * speedScale;
            allocParticle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 65,
              2.6 + Math.random() * 3.8,
              i % 3 === 0 ? '#ffffff' : color,
              i % 4 === 0 ? 'spark' : shape,
              0.36 + Math.random() * 0.32,
              shape === 'star' ? 40 : 250,
            );
          }
        };

        let bigFlashColor: string | null = null;

        for (const evt of events) {
          const cx = (evt.col + 0.5) * cellW;
          const cy = (evt.row + 0.5) * cellH;
          const metaColor = TILE_META[evt.color]?.primary ?? '#fde68a';

          if (evt.kind === 'beam-h') {
            beamsRef.current.push({ kind: 'h', pos: cy, color: metaColor, life: 0, maxLife: 0.34 });
            bigFlashColor = '#ffd670';
          } else if (evt.kind === 'beam-v') {
            beamsRef.current.push({ kind: 'v', pos: cx, color: metaColor, life: 0, maxLife: 0.34 });
            bigFlashColor = '#7dd3fc';
          } else if (evt.kind === 'nova') {
            ringsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 2.6,
              color: '#fde68a',
              lineWidth: 9,
              life: 0,
              maxLife: 0.42,
            });
            ringsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 1.9,
              color: '#fb7185',
              lineWidth: 5,
              life: 0,
              maxLife: 0.34,
            });
            burstsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 1.65,
              color: '#fffbeb',
              rot: Math.random() * 0.6,
              life: 0,
              maxLife: 0.36,
            });
            spawnBurst(cx, cy, '#fde68a', 22, 'star', 1.25);
            bigFlashColor = '#fb7185';
          } else if (evt.kind === 'quantum') {
            ringsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: Math.max(w, h) * 0.56,
              color: metaColor,
              lineWidth: 8,
              life: 0,
              maxLife: 0.48,
            });
            burstsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 1.5,
              color: '#ffffff',
              rot: 0,
              life: 0,
              maxLife: 0.4,
            });
            if (evt.targets && evt.targets.length > 0) {
              evt.targets.forEach((t, ti) => {
                const tx = (t.col + 0.5) * cellW;
                const ty = (t.row + 0.5) * cellH;
                raysRef.current.push({
                  x1: cx,
                  y1: cy,
                  x2: tx,
                  y2: ty,
                  color: metaColor,
                  life: 0,
                  maxLife: 0.42,
                  seed: ti * 1.7 + Math.random() * 10,
                });
                burstsRef.current.push({
                  x: tx,
                  y: ty,
                  maxRadius: cellW * 0.72,
                  color: '#ffffff',
                  rot: ti * 0.4,
                  life: 0,
                  maxLife: 0.28,
                });
                spawnBurst(tx, ty, metaColor, 8, 'spark', 0.95);
              });
            }
            spawnBurst(cx, cy, metaColor, 26, 'star', 1.3);
            bigFlashColor = metaColor;
          } else if (evt.kind === 'ice') {
            spawnBurst(cx, cy, '#bae6fd', 10, 'shard', 1.05);
            burstsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 0.65,
              color: '#e0f2fe',
              rot: 0.3,
              life: 0,
              maxLife: 0.24,
            });
          } else if (evt.kind === 'crate') {
            spawnBurst(cx, cy, '#e6a944', 12, 'shard', 1.15);
            ringsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 0.85,
              color: '#fde68a',
              lineWidth: 4,
              life: 0,
              maxLife: 0.28,
            });
          } else {
            spawnBurst(cx, cy, metaColor, 7, 'orb', 0.9);
            burstsRef.current.push({
              x: cx,
              y: cy,
              maxRadius: cellW * 0.52,
              color: '#ffffff',
              rot: Math.random() * 0.8,
              life: 0,
              maxLife: 0.22,
            });
          }
        }

        if (bigFlashColor) {
          flashRef.current = { alpha: 0.28, color: bigFlashColor };
        } else if (comboLabel) {
          flashRef.current = { alpha: 0.16, color: '#ffd670' };
        }

        if (comboLabel) {
          textsRef.current.push({
            x: w / 2,
            y: h * 0.44,
            text: comboLabel,
            color: '#ffd670',
            life: 0,
            maxLife: 1.0,
          });
        }

        startLoop();
      },
      clear: () => {
        particlesRef.current.forEach((p) => (p.active = false));
        beamsRef.current = [];
        raysRef.current = [];
        ringsRef.current = [];
        burstsRef.current = [];
        textsRef.current = [];
        flashRef.current.alpha = 0;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
        }
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-30"
        aria-hidden="true"
      />
    );
  },
);
ParticleCanvas.displayName = 'ParticleCanvas';
