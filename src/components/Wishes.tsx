import Ornament from "./Ornament";

export default function Wishes() {
  return (
    <section
      id="wishes"
      className="relative overflow-hidden bg-[#242526] px-6 py-24 text-[#f3eee5] sm:py-32"
    >
      {/* Декоративные окружности */}
      <div className="absolute -left-48 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full border border-white/[0.04]" />
      <div className="absolute -right-48 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full border border-white/[0.04]" />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-[#bdb5a8]">
          Ақ тілектен асқан сый жоқ
        </p>

        <Ornament className="my-9 text-[#d5cec2]" />

        <h2 className="font-serif text-4xl sm:text-5xl">Ізгі тілек</h2>

        <div className="relative mx-auto mt-12 max-w-2xl border border-white/10 bg-[#292a2c]/70 px-7 py-12 backdrop-blur-sm sm:px-14 sm:py-16">
          {/* Бұрыштардағы өрнектер */}
          <span className="absolute left-3 top-3 h-8 w-8 border-l border-t border-[#d5cec2]/30" />
          <span className="absolute right-3 top-3 h-8 w-8 border-r border-t border-[#d5cec2]/30" />
          <span className="absolute bottom-3 left-3 h-8 w-8 border-b border-l border-[#d5cec2]/30" />
          <span className="absolute bottom-3 right-3 h-8 w-8 border-b border-r border-[#d5cec2]/30" />

          <span
            aria-hidden="true"
            className="font-serif text-6xl leading-none text-[#d5cec2]/20"
          >
            “
          </span>

          <p className="mt-1 font-serif text-2xl italic leading-relaxed text-[#e3ded5] sm:text-3xl sm:leading-relaxed">
            Ақ некеміздің ақ жолына ақ тілектеріңізді арнап,
            қуанышымызға ортақ болыңыздар!
          </p>

          <div className="mx-auto my-8 h-px w-14 bg-[#d5cec2]/30" />

          <p className="text-base font-light leading-8 text-[#bdb7ad] sm:text-lg">
            Шаңырағымыз шаттыққа, жүрегіміз мейірімге толы болсын.
            Сіздердің ақ баталарыңыз біз үшін ең бағалы сый.
          </p>

          <p className="mt-10 font-serif text-xl italic text-[#f3eee5]">
            Рауанбек & Аруна
          </p>
        </div>
      </div>
    </section>
  );
}