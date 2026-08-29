import Ornament from "./Ornament";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#242526] px-6 py-24 text-center text-[#f3eee5] sm:py-32">
      <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />

      <div className="absolute inset-4 border border-white/[0.05] sm:inset-7" />

      <div className="relative z-10 mx-auto max-w-2xl">
        <p className="text-xs uppercase tracking-[0.4em] text-[#bdb5a8]">
          Сіздерді асыға күтеміз
        </p>

        <Ornament className="my-10 text-[#d5cec2]" />

        <h2 className="font-kz-1 text-5xl leading-tight sm:text-7xl grid">
          Рауанбек
          <span className="mx-3 inline-block text-3xl font-light italic text-[#bdb5a8] sm:text-4xl">
            &
          </span>
          Аруна
        </h2>

        <p className="mt-9 font-serif text-2xl text-[#d5cec2]">
          26 · 09 · 2026
        </p>

        <div className="mx-auto my-10 h-px w-14 bg-[#d5cec2]/30" />

        <p className="font-light leading-7 text-[#aaa49a]">
          Қуанышымызға ортақ болып,
          <br />
          қадірлі қонағымыз болыңыздар!
        </p>

        <a
          href="#"
          className="mt-14 inline-block text-[10px] uppercase tracking-[0.3em] text-[#77736d] transition hover:text-[#d5cec2]"
        >
          Беттің басына оралу ↑
        </a>

        <p className="mt-20 font-light text-sm text-[#aaa49a]">
          По вопросам веб-сайта: 87789633405
        </p>
      </div>
    </footer>
  );
}