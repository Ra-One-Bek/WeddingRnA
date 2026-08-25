import Ornament from "./Ornament";

export default function Invitation() {
  return (
    <section
      id="invitation"
      className="relative overflow-hidden bg-[#2d2e30] px-6 py-24 text-[#f3eee5] sm:py-32"
    >
      {/* Мягкие фоновые пятна */}
      <div className="absolute -left-40 top-20 h-80 w-80 rounded-full bg-white/[0.025] blur-3xl" />
      <div className="absolute -right-40 bottom-20 h-80 w-80 rounded-full bg-white/[0.025] blur-3xl" />

      {/* Вертикальные декоративные линии */}
      <div className="absolute bottom-0 left-5 top-0 w-px bg-white/[0.04] sm:left-10" />
      <div className="absolute bottom-0 right-5 top-0 w-px bg-white/[0.04] sm:right-10" />

      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-[#bdb5a8]">
          Құрметті қонақтар
        </p>

        <Ornament className="my-9 text-[#d5cec2]" />

        <h2 className="font-serif text-3xl leading-tight sm:text-5xl">
          Сіздерді ақ некеміздің
          <span className="block italic text-[#d5cec2]">
            куәсі болуға шақырамыз
          </span>
        </h2>

        <div className="mx-auto my-10 h-px w-16 bg-[#d5cec2]/40" />

        <div className="space-y-6 text-base font-light leading-8 text-[#d9d4cb] sm:text-lg sm:leading-9">
          <p>
            Өміріміздің ең маңызды әрі бақытты күнін сіздермен бірге
            өткізгіміз келеді.
          </p>

          <p>
            Жаңа отбасымыздың құрылуына арналған салтанатты кешіміздің
            қадірлі қонағы болыңыздар!
          </p>
        </div>

        <div className="mt-14">
          <p className="text-sm uppercase tracking-[0.3em] text-[#a9a297]">
            Той иелері
          </p>

          <p className="mt-4 font-serif text-xl italic text-[#f3eee5] sm:text-3xl">
            (Аби)-Базархан, Сәбит-Алтынгүл
          </p>
        </div>

        <Ornament className="mt-12 rotate-180 text-[#d5cec2]" />
      </div>
    </section>
  );
}