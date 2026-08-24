// components/Hero.tsx
export default function Hero() {
  return (
    <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-white px-6 text-[#2b3235]">
      <style>{`
        @keyframes heroRise {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes heroFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes heroDrift {
          0%, 100% { transform: translate(0, 0); }
          50%      { transform: translate(10px, -14px); }
        }
        @keyframes heroDraw {
          from { stroke-dashoffset: 1400; }
          to   { stroke-dashoffset: 0; }
        }
        .hero-rise  { animation: heroRise .9s cubic-bezier(.2,.7,.3,1) both; }
        .hero-fade  { animation: heroFade 1.4s ease both; }
        .hero-drift { animation: heroDrift 9s ease-in-out infinite; }
        .hero-draw  { stroke-dasharray: 1400; animation: heroDraw 2.6s ease-out .2s both; }
        @media (prefers-reduced-motion: reduce) {
          .hero-rise, .hero-fade, .hero-drift, .hero-draw {
            animation: none;
            stroke-dashoffset: 0;
          }
        }
      `}</style>

      {/* Холодное свечение по центру */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e3e8ea]/60 blur-[100px]" />

      {/* Двойная рамка */}
      <div className="pointer-events-none absolute inset-5 border border-[#3f4d52]/30 sm:inset-8" />
      <div className="pointer-events-none absolute inset-[26px] border border-[#6d7d84]/20 sm:inset-[42px]" />

      {/* Ромбы в углах рамки */}
      {[
        'left-5 top-5 sm:left-8 sm:top-8',
        'right-5 top-5 sm:right-8 sm:top-8',
        'left-5 bottom-5 sm:left-8 sm:bottom-8',
        'right-5 bottom-5 sm:right-8 sm:bottom-8',
      ].map((pos, i) => (
        <span
          key={i}
          className={`pointer-events-none absolute h-2 w-2 rotate-45 border border-[#3f4d52]/55 bg-white ${pos}`}
          style={{
            transform: `translate(${pos.includes('right') ? '50%' : '-50%'}, ${
              pos.includes('bottom') ? '50%' : '-50%'
            }) rotate(45deg)`,
          }}
        />
      ))}

      {/* Веточки в верхних углах */}
      <Sprig className="absolute left-10 top-12 hidden h-24 w-24 text-[#3f4d52]/30 sm:block" />
      <Sprig className="absolute right-10 top-12 hidden h-24 w-24 -scale-x-100 text-[#3f4d52]/30 sm:block" />

      {/* Голуби */}
      <div className="hero-drift pointer-events-none absolute right-[14%] top-[16%] hidden sm:block">
        <Doves className="h-14 w-28 text-[#6d7d84]/80" />
      </div>
      <div
        className="hero-drift pointer-events-none absolute left-[12%] top-[26%] hidden md:block"
        style={{ animationDelay: '-4s', animationDuration: '11s' }}
      >
        <Doves className="h-9 w-20 text-[#6d7d84]/55" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <p className="hero-fade font-cormorant text-[11px] uppercase tracking-[0.42em] text-[#5c686d] sm:text-xs sm:tracking-[0.5em]">
          Үйлену тойына шақыру
        </p>

        <div className="hero-fade mt-7 h-14 w-px bg-gradient-to-b from-transparent via-[#3f4d52]/55 to-transparent" />

        {/* Арка за именами */}
        <div className="relative mt-6 w-full">
          <svg
            viewBox="0 0 520 340"
            preserveAspectRatio="none"
            fill="none"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[128%] w-[104%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#3f4d52]/28 sm:w-[86%]"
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
            <span className="block text-6xl sm:text-7xl md:text-8xl">Rauanbek</span>
            <span className="my-3 block text-4xl font-cormorant italic text-[#3f4d52] sm:my-4 sm:text-4xl">
              &amp;
            </span>
            <span className="block text-6xl sm:text-7xl md:text-8xl">Aruna</span>
          </h1>
        </div>

        <div
          className="hero-rise mt-10 flex w-full max-w-xs items-center gap-4"
          style={{ animationDelay: '.15s' }}
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#3f4d52]/45" />
          <span className="h-1.5 w-1.5 rotate-45 border border-[#3f4d52]/70" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#3f4d52]/45" />
        </div>

        <p
          className="hero-rise mt-8 font-cormorant text-2xl font-light tracking-[0.16em] text-[#2b3235] sm:text-3xl"
          style={{ animationDelay: '.25s' }}
        >
          26 қыркүйек 2026
        </p>

        <p
          className="hero-rise mt-3 font-cormorant text-[11px] uppercase tracking-[0.34em] text-[#5c686d] sm:text-xs"
          style={{ animationDelay: '.32s' }}
        >
          Сағат 18:00
        </p>

        
        <a href="#invitation"
          aria-label="Шақыру мәтініне өту"
          className="hero-fade mt-14 flex flex-col items-center gap-3 font-cormorant text-[10px] uppercase tracking-[0.28em] text-[#5c686d]/75 transition-colors hover:text-[#3f4d52] sm:text-xs"
          style={{ animationDelay: '.5s' }}
        >
          Төмен қарай
          <span className="block h-10 w-px overflow-hidden bg-[#dde3e5]">
            <span className="block h-4 w-px animate-bounce bg-[#3f4d52]" />
          </span>
        </a>
      </div>

      {/* Растворение в сцену ниже */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-white" />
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

function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className}>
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