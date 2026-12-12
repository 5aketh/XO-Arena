import React, { useEffect, useRef, useState } from 'react';
import { ALGORITHMS } from '../Algorithms';

const buildLandingBlurb = (algo: (typeof ALGORITHMS)[number]) => {
  const anyAlgo = algo as unknown as Record<string, unknown>;
  const detail = String(
    anyAlgo.tttMechanism || anyAlgo.mechanism || anyAlgo.description || 'evaluates open cells'
  )
    .trim()
    .replace(/\.+$/, '');
  const lowered = detail.charAt(0).toLowerCase() + detail.slice(1);
  return `${lowered}. When this happens, it makes a mark and the game continues.`;
};

interface LandingPageProps {
  totalMatches: number;
  algoMatchCounts: Record<string, number>;
  onRunBracket: () => void;
  onSimToCap: () => void;
  onExportJson: () => void;
}

const BOARD_BACK_CELLS: Array<'X' | 'O' | null> = [
  'X', null, null,
  null, null, null,
  'O', null, null,
];

const BOARD_FRONT_CELLS: Array<'X' | 'O' | null> = [
  'O', null, null,
  null, 'X', 'X',
  'X', 'X', 'O',
];

export const LandingPage: React.FC<LandingPageProps> = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardsSectionRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  useEffect(() => {
    const updateScroll = () => {
      if (window.scrollY <= 4) {
        setScrollProgress(0);
        return;
      }

      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalTravel = Math.max(rect.height * 0.45, window.innerHeight * 0.4);
      const scrolled = Math.min(Math.max(-rect.top, 0), totalTravel);
      const ratio = totalTravel > 0 ? scrolled / totalTravel : 0;
      setScrollProgress(Math.min(Math.max(ratio, 0), 1));
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);

    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const count = Math.min(44, Math.floor((width * height) / 26000));
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.8,
      isCyan: Math.random() > 0.35,
    }));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    const render = () => {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = isLight
          ? p.isCyan ? '#0284c7' : '#7c3aed'
          : p.isCyan ? '#22d3ee' : '#a855f7';
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = isLight
              ? `rgba(2, 132, 199, ${(1 - dist / 120) * 0.22})`
              : `rgba(34, 211, 238, ${(1 - dist / 120) * 0.12})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(render);
    };

    window.addEventListener('resize', handleResize);
    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const boardExitT = Math.min(scrollProgress, 1);
  const backArcX = -44 - boardExitT * 620;
  const backArcY = 10 - Math.sin(boardExitT * Math.PI * 0.5) * 340 - boardExitT * 200;
  const backArcRot = -18 - boardExitT * 36;

  const frontArcX = 38 + boardExitT * 620;
  const frontArcY = -12 - Math.sin(boardExitT * Math.PI * 0.5) * 360 - boardExitT * 210;
  const frontArcRot = 18 + boardExitT * 38;

  const heroFadeOut = Math.max(0, 1 - scrollProgress * 1.35);
  const cardsRevealT = Math.min(Math.max((scrollProgress - 0.15) / 0.5, 0), 1);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-screen w-full flex flex-col justify-between px-4 sm:px-8 lg:px-12 py-10 overflow-hidden border-b border-zinc-900 bg-black"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
      />
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.09),transparent_60%)] pointer-events-none" />

      <div className="relative min-h-[78vh] w-full flex items-center justify-center">
        <div
          aria-hidden="true"
          style={{ opacity: heroFadeOut }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 transition-opacity duration-75"
        >
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
            <div
              style={{
                transform: `translate3d(${backArcX}px, ${backArcY}px, 0) rotate(${backArcRot}deg)`,
                transition: boardExitT > 0 ? 'none' : undefined,
              }}
              className="absolute z-[1]"
            >
              <div className="xo-board-back-enter w-44 h-44 sm:w-56 sm:h-56 p-3 rounded-[28px] border-2 border-slate-400/35 bg-slate-800/45 grid grid-cols-3 gap-2.5 shadow-2xl">
                {BOARD_BACK_CELLS.map((mark, idx) => (
                  <div
                    key={idx}
                    className="rounded-[16px] border border-zinc-600/40 bg-zinc-900/85 flex items-center justify-center font-display font-bold text-lg sm:text-2xl text-zinc-200/80"
                  >
                    {mark}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                transform: `translate3d(${frontArcX}px, ${frontArcY}px, 0) rotate(${frontArcRot}deg)`,
                transition: boardExitT > 0 ? 'none' : undefined,
              }}
              className="absolute z-[2]"
            >
              <div className="xo-board-front-enter w-48 h-48 sm:w-60 sm:h-60 p-3 rounded-[28px] border-2 border-slate-300/45 bg-slate-700/50 grid grid-cols-3 gap-2.5 shadow-2xl">
                {BOARD_FRONT_CELLS.map((mark, idx) => (
                  <div
                    key={idx}
                    className="rounded-[16px] border border-zinc-500/45 bg-zinc-900/90 flex items-center justify-center font-display font-bold text-lg sm:text-2xl text-zinc-100/85"
                  >
                    {mark}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            opacity: heroFadeOut,
            transform: `translate3d(0, ${-scrollProgress * 60}px, 0)`,
          }}
          className="relative z-10 flex flex-col items-center justify-center text-center px-2"
        >
          <h1 className="font-display font-black text-5xl sm:text-7xl lg:text-8xl tracking-tight text-white leading-[1.04] drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
            XO ARENA
          </h1>
          <p className="hero-subtitle font-display font-bold text-xl sm:text-3xl lg:text-4xl mt-3 tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-violet-400 drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
            SWARM VS GENETIC TIC-TAC-TOE
          </p>
        </div>
      </div>

      {/* All 9 Algorithm Data Cards */}
      <div
        ref={cardsSectionRef}
        style={{
          opacity: cardsRevealT > 0 ? cardsRevealT : 0,
          transform: `translate3d(0, ${(1 - cardsRevealT) * 24}px, 0)`,
        }}
        className="relative z-10 max-w-[1440px] w-full mx-auto mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left"
      >
        {ALGORITHMS.map((algo) => (
          <div
            key={algo.id}
            className="p-3.5 rounded-xl bg-zinc-950/90 border border-zinc-900 hover:border-cyan-500/40 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: algo.color }}
                  />
                  <h2 className="font-display font-bold text-xs sm:text-sm text-white truncate">
                    {algo.name} [{algo.shortName}]
                  </h2>
                </div>
              </div>
              <p className="bg-transparent text-xs text-zinc-300 leading-relaxed">
                {buildLandingBlurb(algo)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default LandingPage;