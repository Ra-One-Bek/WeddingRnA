// components/Hero.tsx
import { useEffect, useMemo, useState } from 'react';
import { makeCloudDataUrl } from '../lib/Cloudtexture';

/* Облачная гряда: основания стоят на линии центра, тела уходят вверх.
   bottom, а не top — иначе картинка растёт вниз и свисает ниже середины. */
/* Облачная гряда: основания стоят на линии центра, тела уходят вверх.
   bottom, а не top — иначе картинка растёт вниз и свисает ниже середины. */
const CLOUDS = [
  // ближние, крупные — три штуки с широкими разрывами
  { t: 2, left: '-22%', bottom: '47%', w: 58, o: 0.95, dx: 14, dy: -6, dur: 54, blur: 0 },
  { t: 1, left: '54%', bottom: '50%', w: 62, o: 0.93, dx: -16, dy: -5, dur: 62, blur: 0 },
  { t: 0, left: '20%', bottom: '43%', w: 40, o: 0.82, dx: 10, dy: -7, dur: 68, blur: 0.3 },

  // средний план — в разрывах нижнего ряда
  { t: 1, left: '-12%', bottom: '64%', w: 38, o: 0.55, dx: 20, dy: -9, dur: 74, blur: 0.7 },
  { t: 2, left: '68%', bottom: '68%', w: 40, o: 0.5, dx: -24, dy: -8, dur: 80, blur: 0.9 },
  { t: 0, left: '32%', bottom: '61%', w: 28, o: 0.4, dx: 16, dy: -10, dur: 86, blur: 1.1 },

  // далёкие — у самой кромки, редко
  { t: 3, left: '4%', bottom: '82%', w: 24, o: 0.24, dx: 26, dy: -7, dur: 92, blur: 1.6 },
  { t: 0, left: '72%', bottom: '86%', w: 20, o: 0.18, dx: -22, dy: -6, dur: 104, blur: 2 },
  { t: 3, left: '40%', bottom: '78%', w: 16, o: 0.14, dx: 18, dy: -5, dur: 112, blur: 2.4 },
] as const;

export default function Hero() {
  const [shown, setShown] = useState(false);

  const clouds = useMemo(() => {
    if (typeof document === 'undefined') return [];
    return [
      makeCloudDataUrl(11),
      makeCloudDataUrl(37),
      makeCloudDataUrl(73),
      makeCloudDataUrl(101, true),
    ];
  }, []);

  // Белая вуаль уходит на первом же кадре после монтирования.
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <section
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-6 text-[#2b3235]"
      style={{
        background:
          'linear-gradient(180deg, #a8c2d4 0%, #e0e8ee 18%, #ecf2f5 40%, #f9fbfc 64%, #f9fcfd 84%, #ffffff 100%)',
      }}
    >
      <style>{`
        @keyframes heroRise {
          from { opacity: 0; transform: translateY(24px); filter: blur(7px) }
          to   { opacity: 1; transform: translateY(0);    filter: blur(0) }
        }
        @keyframes heroFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes heroPop {
          from { opacity: 0; transform: scale(.3) rotate(45deg) }
          to   { opacity: 1; transform: scale(1)  rotate(45deg) }
        }
        @keyframes heroDraw { from { stroke-dashoffset: 1400 } to { stroke-dashoffset: 0 } }
        @keyframes heroDrift {
          0%, 100% { transform: translate3d(0, 0, 0) }
          50%      { transform: translate3d(var(--dx, 12px), var(--dy, -8px), 0) }
        }
        @keyframes heroDoves {
          0%   { transform: translate3d(-6vw, 8px, 0);  opacity: 0 }
          12%  { opacity: 1 }
          88%  { opacity: 1 }
          100% { transform: translate3d(14vw, -26px, 0); opacity: 0 }
        }
        @keyframes heroGlow {
          0%, 100% { opacity: .5;  transform: translate(-50%, -50%) scale(1) }
          50%      { opacity: .85; transform: translate(-50%, -50%) scale(1.08) }
        }
        @keyframes heroDot {
          0%   { transform: translateY(-10px); opacity: 0 }
          40%  { opacity: 1 }
          100% { transform: translateY(34px);  opacity: 0 }
        }

        .hero-rise  { animation: heroRise 1.1s cubic-bezier(.2,.7,.3,1) both }
        .hero-fade  { animation: heroFade 1.6s ease both }
        .hero-pop   { animation: heroPop .7s cubic-bezier(.34,1.56,.64,1) both }
        .hero-draw  { stroke-dasharray: 1400; animation: heroDraw 2.8s ease-out .3s both }
        .hero-cloud { animation: heroDrift var(--dur, 60s) ease-in-out infinite }
        .hero-doves { animation: heroDoves var(--dur, 34s) linear infinite }
        .hero-glow  { animation: heroGlow 11s ease-in-out infinite }
        .hero-dot   { animation: heroDot 2.1s cubic-bezier(.4,0,.6,1) infinite }

        @media (prefers-reduced-motion: reduce) {
          .hero-rise, .hero-fade, .hero-pop, .hero-draw,
          .hero-cloud, .hero-doves, .hero-glow, .hero-dot {
            animation: none;
            opacity: 1;
            filter: none;
            stroke-dashoffset: 0;
          }
          .hero-pop { transform: rotate(45deg) }
        }
      `}</style>

      {/* Солнечное свечение */}
      <div className="hero-glow pointer-events-none absolute left-1/2 top-[38%] h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fff8ea]/70 blur-[110px]" />

      {/* Облачная гряда */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {clouds.length > 0 &&
          CLOUDS.map((c, i) => (
            <img
              key={i}
              src={clouds[c.t]}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="hero-cloud absolute select-none"
              style={
                {
                  left: c.left,
                  bottom: c.bottom,
                  width: `${c.w}%`,
                  opacity: c.o,
                  filter: c.blur ? `blur(${c.blur}px)` : undefined,
                  '--dx': `${c.dx}px`,
                  '--dy': `${c.dy}px`,
                  '--dur': `${c.dur}s`,
                  animationDelay: `${-i * 7}s`,
                } as React.CSSProperties
              }
            />
          ))}
      </div>

      {/* Растворение гряды в белом низу */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-white via-white/80 to-transparent" />

      {/* Двойная рамка */}
      <div className="pointer-events-none absolute inset-5 border border-[#3f4d52]/25 sm:inset-8" />
      <div className="pointer-events-none absolute inset-[26px] border border-[#6d7d84]/15 sm:inset-[42px]" />

      {/* Ромбы в углах */}
      {[
        { pos: 'left-5 top-5 sm:left-8 sm:top-8', tx: '-50%', ty: '-50%' },
        { pos: 'right-5 top-5 sm:right-8 sm:top-8', tx: '50%', ty: '-50%' },
        { pos: 'left-5 bottom-5 sm:left-8 sm:bottom-8', tx: '-50%', ty: '50%' },
        { pos: 'right-5 bottom-5 sm:right-8 sm:bottom-8', tx: '50%', ty: '50%' },
      ].map((c, i) => (
        <span
          key={i}
          className={`pointer-events-none absolute h-2 w-2 ${c.pos}`}
          style={{ transform: `translate(${c.tx}, ${c.ty})` }}
        >
          <span
            className="hero-pop block h-2 w-2 border border-[#3f4d52]/55 bg-white/80"
            style={{ animationDelay: `${0.6 + i * 0.09}s` }}
          />
        </span>
      ))}

      {/* Веточки */}
      <Sprig
        className="hero-fade absolute left-10 top-12 hidden h-24 w-24 text-[#3f4d52]/30 sm:block"
        style={{ animationDelay: '.8s' }}
      />
      <Sprig
        className="hero-fade absolute right-10 top-12 hidden h-24 w-24 -scale-x-100 text-[#3f4d52]/30 sm:block"
        style={{ animationDelay: '.9s' }}
      />

      {/* Голуби летят через кадр */}
      <div className="pointer-events-none absolute right-[16%] top-[15%] hidden sm:block">
        <div className="hero-doves" style={{ '--dur': '38s' } as React.CSSProperties}>
          <Doves className="h-14 w-28 text-[#5c7080]/70" />
        </div>
      </div>

      <div className="pointer-events-none absolute left-[10%] top-[27%] hidden md:block">
        <div
          className="hero-doves"
          style={{ '--dur': '52s', animationDelay: '-18s' } as React.CSSProperties}
        >
          <Doves className="h-9 w-20 text-[#5c7080]/45" />
        </div>
      </div>

      {/* Контент */}
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <p
          className="hero-fade font-cormorant text-[11px] tracking-[0.42em] text-[#5c686d] sm:text-xs sm:tracking-[0.5em]"
          style={{ animationDelay: '.25s' }}
        >
          Үйлену тойына шақыру
        </p>

        <div
          className="hero-fade mt-7 h-14 w-px bg-gradient-to-b from-transparent via-[#3f4d52]/55 to-transparent"
          style={{ animationDelay: '.4s' }}
        />

        <div className="relative mt-6 w-full">
          <svg
            viewBox="0 0 520 340"
            preserveAspectRatio="none"
            fill="none"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[128%] w-[104%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#3f4d52]/25 sm:w-[86%]"
          >
            <path
              d="M40 336 L40 176 A220 150 0 0 1 480 176 L480 336"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className="hero-draw"
            />
          </svg>

          <h1 className="relative font-kz-2 leading-[1.05] text-[#2b3235]">
            <span
              className="hero-rise block text-6xl sm:text-7xl md:text-8xl"
              style={{ animationDelay: '.5s' }}
            >
              Rauanbek
            </span>

            <span
              className="hero-rise my-3 block font-cormorant text-4xl text-[#3f4d52] sm:my-4"
              style={{ animationDelay: '.68s' }}
            >
              &amp;
            </span>

            <span
              className="hero-rise block text-6xl sm:text-7xl md:text-8xl"
              style={{ animationDelay: '.86s' }}
            >
              Aruna
            </span>
          </h1>
        </div>

        <div
          className="hero-rise mt-10 flex w-full max-w-xs items-center gap-4"
          style={{ animationDelay: '1.05s' }}
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#3f4d52]/45" />
          <span className="h-1.5 w-1.5 rotate-45 border border-[#3f4d52]/70" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#3f4d52]/45" />
        </div>

        <p
          className="hero-rise mt-8 font-cormorant text-2xl tracking-[0.18em] text-[#2b3235] sm:text-3xl"
          style={{ animationDelay: '1.18s' }}
        >
          26 қыркүйек 2026
        </p>

        <p
          className="hero-rise mt-3 font-cormorant text-[11px] tracking-[0.34em] text-[#5c686d] sm:text-xs"
          style={{ animationDelay: '1.3s' }}
        >
          Сағат 18:00
        </p>

        <a
          href="#invitation"
          aria-label="Шақыру мәтініне өту"
          className="hero-fade group mt-14 flex flex-col items-center gap-3 font-cormorant text-[10px] tracking-[0.28em] text-[#5c686d]/75 transition-colors hover:text-[#3f4d52] sm:text-xs"
          style={{ animationDelay: '1.6s' }}
        >
          Төмен қарай
          <span className="relative block h-10 w-px overflow-hidden bg-[#3f4d52]/15">
            <span className="hero-dot absolute inset-x-0 top-0 block h-4 w-px bg-[#3f4d52]" />
          </span>
        </a>
      </div>

      {/* Белая вуаль при заходе */}
      <div
        className="pointer-events-none absolute inset-0 z-20 bg-white"
        style={{
          opacity: shown ? 0 : 1,
          transition: 'opacity 1.4s cubic-bezier(.4,0,.2,1)',
        }}
      />
    </section>
  );
}

/* ---------------------------------------------------------------------- */

function Doves({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" fill="none" className={className}>
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M6 26c6-9 13-9 18 0 5-9 12-9 18 0" />
        <path d="M50 12c4.5-7 10-7 14 0 4-7 9.5-7 14 0" />
        <path d="M78 38c3.5-5.5 8-5.5 11 0 3-5.5 7.5-5.5 11 0" />
      </g>
    </svg>
  );
}

function Sprig({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} style={style}>
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M6 6C22 20 38 40 52 66" />
        {(
          [
            [16, 16, -32],
            [26, 29, -28],
            [36, 43, -24],
            [45, 57, -20],
          ] as const
        ).map(([x, y, rot], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <path d="M0 0c9-7 18-6 21 1-7 6-16 5-21-1Z" />
            <path d="M0 0c-3-10 1-18 9-19 3 8-1 16-9 19Z" />
          </g>
        ))}
        <circle cx="53" cy="68" r="2.4" />
      </g>
    </svg>
  );
}