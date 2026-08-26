import Ornament from "./Ornament";

/** Угловая скобка из двух золотых волосков. */
function CornerMark({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute h-12 w-12 ${className}`}>
      <span className="absolute inset-x-0 top-0 h-px bg-[#c8b183]/35" />
      <span className="absolute inset-y-0 left-0 w-px bg-[#c8b183]/35" />
    </div>
  );
}

/** Разделитель: волосок — ромб — волосок. */
function Divider() {
  return (
    <div className="mx-auto flex items-center justify-center gap-4">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#d5cec2]/45 sm:w-24" />
      <span className="h-1.5 w-1.5 rotate-45 border border-[#c8b183]/70" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#d5cec2]/45 sm:w-24" />
    </div>
  );
}

export default function Invitation() {
  return (
    <section
      id="invitation"
      className="relative overflow-hidden bg-[#2d2e30] px-6 py-24 text-[#f3eee5] sm:py-32"
    >
      {/* Мягкие фоновые пятна */}
      <div className="absolute -left-40 top-16 h-80 w-80 rounded-full bg-[#c8b183]/[0.05] blur-3xl" />
      <div className="absolute -right-40 bottom-16 h-80 w-80 rounded-full bg-white/[0.03] blur-3xl" />
      <div className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d5cec2]/[0.02] blur-3xl" />

      {/* Вертикальные декоративные линии */}
      <div className="absolute bottom-0 left-5 top-0 w-px bg-white/[0.045] sm:left-10" />
      <div className="absolute bottom-0 right-5 top-0 w-px bg-white/[0.045] sm:right-10" />

      <div className="relative z-10 mx-auto max-w-2xl">
        {/* Рамка из угловых скобок */}
        <div className="relative px-4 py-2 text-center sm:px-10">
          <CornerMark className="left-0 top-0" />
          <CornerMark className="right-0 top-0 rotate-90" />
          <CornerMark className="bottom-0 right-0 rotate-180" />
          <CornerMark className="bottom-0 left-0 -rotate-90" />

          <p className="font-kz-1 text-2xl tracking-[0.42em] text-[#bdb5a8] sm:text-base">
            Құрметті <br/>қонақтар
          </p>

          <Ornament className="my-9 text-[#d5cec2]" />

          <h2 className="font-kz-3 text-3xl leading-[1.25] tracking-[0.06em] sm:text-5xl sm:leading-[1.2]">
            Сіздерді ақ некеміздің
            <span className="mt-2 block text-[#d5cec2]">
              куәсі болуға шақырамыз
            </span>
          </h2>

          <div className="my-10">
            <Divider />
          </div>

          <div className="font-cormorant space-y-6 text-base leading-8 tracking-[0.04em] text-[#d9d4cb] sm:text-lg sm:leading-9">
            <p>
              Өміріміздің ең маңызды әрі бақытты күнін сіздермен бірге
              өткізгіміз келеді.
            </p>

            <p>
              Жаңа отбасымыздың құрылуына арналған салтанатты кешіміздің
              қадірлі қонағы болыңыздар!
            </p>
          </div>
        </div>

        {/* Той иелері */}
        <div className="mt-16 text-center">
          <p className="font-cormorant text-xs tracking-[0.38em] text-[#a9a297] sm:text-sm">
            Той иелері
          </p>

          <span className="mx-auto mt-5 block h-px w-10 bg-[#c8b183]/40" />

          <p className="font-cormorant mt-6 text-2xl leading-relaxed text-[#f3eee5] sm:text-4xl">
            <span className="block">(Аби)-Базархан</span>
            <span className="block">Сәбит-Алтынгүл</span>
          </p>
        </div>

        <Ornament className="mt-14 rotate-180 text-[#d5cec2]" />
      </div>
    </section>
  );
}