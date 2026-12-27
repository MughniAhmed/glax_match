import React, { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
  reducedMotion?: boolean;
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  hue: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

const SPLASH_DURATION_MS = 4200;

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; nx: number; ny: number; active: boolean }>({
    x: 0,
    y: 0,
    nx: 0,
    ny: 0,
    active: false,
  });
  const sparksRef = useRef<Spark[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const finishedRef = useRef(false);

  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  const triggerExit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(() => onComplete(), reducedMotion ? 80 : 420);
  };

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const pct = Math.min(100, ((performance.now() - start) / SPLASH_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        triggerExit();
      }
    }, 40);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#fde68a', '#7dd3fc', '#c4b5fd', '#f0abfc', '#ffffff'];
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = window.devicePixelRatio || 1;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: Star[] = Array.from({ length: 120 }, () => ({
      x: (Math.random() - 0.5) * w * 1.4,
      y: (Math.random() - 0.5) * h * 1.4,
      z: Math.random() * 1.4 + 0.2,
      size: Math.random() * 1.9 + 0.6,
      hue: palette[Math.floor(Math.random() * palette.length)],
    }));

    let rafId = 0;
    let last = performance.now();
    let angle = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      angle += dt * (reducedMotion ? 0 : 0.45);

      ctx.clearRect(0, 0, w, h);

      // Interactive nebula cursor aura
      const p = pointerRef.current;
      const gx = p.active ? p.x : w * 0.5 + Math.cos(angle) * 70;
      const gy = p.active ? p.y : h * 0.5 + Math.sin(angle * 0.8) * 40;
      const nebula = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(w, h) * 0.48);
      nebula.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      nebula.addColorStop(0.42, 'rgba(139, 92, 246, 0.1)');
      nebula.addColorStop(1, 'rgba(6, 10, 26, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, h);

      // Parallax starfield drifting toward viewer
      const cx = w * 0.5;
      const cy = h * 0.5;
      const px = p.nx * 55;
      const py = p.ny * 40;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reducedMotion) {
          s.z -= dt * 0.28;
          if (s.z <= 0.12) {
            s.x = (Math.random() - 0.5) * w * 1.4;
            s.y = (Math.random() - 0.5) * h * 1.4;
            s.z = 1.6;
          }
        }
        const sx = cx + s.x / s.z - px / s.z;
        const sy = cy + s.y / s.z - py / s.z;
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
        const r = (s.size / s.z) * 0.9;
        const alpha = Math.min(0.95, (1.7 - s.z) * 0.72);
        ctx.globalAlpha = Math.max(0.1, alpha);
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Rotating orbital precision rings behind emblem
      ctx.save();
      ctx.translate(cx - px * 0.18, cy - py * 0.18);
      ctx.strokeStyle = 'rgba(245, 190, 88, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.min(w, h) * 0.34, Math.min(w, h) * 0.13, angle * 0.25, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.min(w, h) * 0.28, Math.min(w, h) * 0.11, -angle * 0.35 + 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Click ripples
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rip = ripplesRef.current[i];
        rip.life += dt;
        if (rip.life >= rip.maxLife) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        const t = rip.life / rip.maxLife;
        ctx.globalAlpha = (1 - t) * 0.75;
        ctx.strokeStyle = rip.color;
        ctx.lineWidth = 3 * (1 - t) + 0.8;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.maxRadius * t, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Interactive sparks
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const spawnInteractiveBurst = (x: number, y: number, count: number, ripple: boolean) => {
    if (reducedMotion) return;
    const colors = ['#ffd670', '#38bdf8', '#f0abfc', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * (ripple ? 210 : 75);
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: ripple ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.2,
        size: ripple ? 2.5 + Math.random() * 3.2 : 1.6 + Math.random() * 2,
        color: colors[i % colors.length],
      });
    }
    if (ripple) {
      ripplesRef.current.push({
        x,
        y,
        radius: 0,
        maxRadius: 120,
        life: 0,
        maxLife: 0.7,
        color: '#38bdf8',
      });
      ripplesRef.current.push({
        x,
        y,
        radius: 0,
        maxRadius: 85,
        life: 0,
        maxLife: 0.55,
        color: '#ffd670',
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    pointerRef.current = { x: e.clientX, y: e.clientY, nx, ny, active: true };
    if (!reducedMotion) {
      setTilt({ rx: -ny * 8, ry: nx * 9 });
      if (Math.random() < 0.6) {
        spawnInteractiveBurst(e.clientX, e.clientY, 1, false);
      }
    }
  };

  const handleInteract = (e: React.PointerEvent<HTMLDivElement>) => {
    spawnInteractiveBurst(e.clientX, e.clientY, 18, true);
  };

  return (
    <div
      data-testid="mg-splash-screen"
      onPointerMove={handlePointerMove}
      onPointerDown={handleInteract}
      className={`fixed inset-0 z-50 overflow-hidden bg-[#050918] text-[#f4efe6] flex flex-col items-center justify-center transition-opacity duration-400 select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #13204b 0%, #070d21 56%, #030611 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Interactive Center Emblem */}
      <div
        className="relative z-10 flex flex-col items-center gap-6 short:gap-3 px-6 text-center transition-transform duration-150 ease-out"
        style={{
          transform: reducedMotion
            ? undefined
            : `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <div className="relative w-32 h-32 short:w-20 short:h-20 sm:w-40 sm:h-40 flex items-center justify-center anim-splash-emblem">
          {/* Glowing Outer Orbit */}
          <div
            className="absolute inset-0 rounded-full opacity-75 blur-xl pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(245,190,88,0.45) 0%, rgba(56,189,248,0.28) 50%, transparent 74%)',
            }}
          />
          <svg
            viewBox="0 0 160 160"
            className="relative w-full h-full drop-shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
            aria-label="MG Studio emblem"
          >
            <defs>
              <linearGradient id="mg-gold-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff7db" />
                <stop offset="45%" stopColor="#f5be58" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="mg-cyan-grad" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="55%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#e0f2fe" />
              </linearGradient>
            </defs>

            {/* Outer Hexagonal Crest */}
            <path
              d="M80 8 L142 44 V116 L80 152 L18 116 V44 Z"
              fill="#0b1330"
              stroke="url(#mg-gold-grad)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M80 18 L133 49 V111 L80 142 L27 111 V49 Z"
              fill="none"
              stroke="url(#mg-cyan-grad)"
              strokeWidth="1.6"
              opacity="0.7"
            />
            {/* Orbital slash arc */}
            <ellipse
              cx="80"
              cy="80"
              rx="66"
              ry="19"
              fill="none"
              stroke="url(#mg-cyan-grad)"
              strokeWidth="2.8"
              transform="rotate(-24 80 80)"
            />
            {/* MG Stylized Monogram */}
            <path
              d="M39 102 V58 L59 83 L79 58 V102"
              fill="none"
              stroke="url(#mg-gold-grad)"
              strokeWidth="9.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M121 67 C116 58 98 55 90 67 C82 79 86 102 106 102 C118 102 123 93 123 82 H105"
              fill="none"
              stroke="url(#mg-cyan-grad)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Star Accent */}
            <path
              d="M128 33 L131 41 L139 44 L131 47 L128 55 L125 47 L117 44 L125 41 Z"
              fill="#fff7db"
            />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-1.5 short:gap-0.5 anim-splash-text">
          <h1 className="font-display font-extrabold text-3xl short:text-2xl sm:text-5xl tracking-[0.22em] pl-[0.22em] text-transparent bg-clip-text bg-gradient-to-r from-[#fff7db] via-[#f5be58] to-[#7dd3fc]">
            MG STUDIO
          </h1>
          <p className="text-xs short:text-[10px] sm:text-sm tracking-[0.42em] pl-[0.42em] uppercase text-[#e8dfcf]/78 font-medium">
            Interactive Design
          </p>
        </div>

        {/* Sleek loading filament */}
        <div className="w-56 short:w-44 sm:w-64 h-1 rounded-full bg-[#152042] overflow-hidden border border-[#f4efe6]/12 mt-1">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #38bdf8 0%, #f5be58 65%, #fff7db 100%)',
              boxShadow: '0 0 12px rgba(245, 190, 88, 0.65)',
            }}
          />
        </div>

        <button
          type="button"
          data-testid="splash-enter-btn"
          onClick={(e) => {
            e.stopPropagation();
            triggerExit();
          }}
          className="mt-1 px-6 py-2.5 short:py-1.5 rounded-xl bg-[#f5be58]/16 hover:bg-[#f5be58] text-[#ffd670] hover:text-[#171108] border border-[#f5be58]/50 font-display font-bold text-xs sm:text-sm tracking-widest uppercase transition-all cursor-pointer active:scale-[0.97]"
        >
          Tap to Enter
        </button>
      </div>
    </div>
  );
};
