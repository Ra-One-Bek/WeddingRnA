import Ornament from "./Ornament";

const MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=Алтын+ғасыр+Ақтау";

export default function EventDetails() {
  return (
    <section
      id="event-details"
      className="relative overflow-hidden bg-[#242526] px-6 py-24 text-[#f3eee5] sm:py-32"
    >
      {/* Фоновый декоративный круг */}
      <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
      <div className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.03]" />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-[#bdb5a8]">
          Той салтанаты
        </p>

        <Ornament className="my-9 text-[#d5cec2]" />

        <h2 className="font-serif text-4xl sm:text-5xl">
          Кездесу орны мен уақыты
        </h2>

        <div className="mx-auto mt-14 grid max-w-3xl gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-3">
          {/* Күні */}
          <article className="bg-[#292a2c] px-6 py-10">
            <p className="text-xs uppercase tracking-[0.3em] text-[#9f988d]">
              Күні
            </p>

            <p className="mt-6 font-serif text-5xl">26</p>

            <p className="mt-3 text-lg text-[#d5cec2]">
              қыркүйек
            </p>

            <p className="mt-1 text-sm text-[#9f988d]">
              2026 жыл
            </p>
          </article>

          {/* Уақыты */}
          <article className="bg-[#292a2c] px-6 py-10">
            <p className="text-xs uppercase tracking-[0.3em] text-[#9f988d]">
              Басталуы
            </p>

            <p className="mt-9 font-serif text-5xl">
              18:00
            </p>

            <p className="mt-5 text-sm text-[#bdb5a8]">
              Сенбі
            </p>
          </article>

          {/* Мекенжайы */}
          <article className="bg-[#292a2c] px-6 py-10">
            <p className="text-xs uppercase tracking-[0.3em] text-[#9f988d]">
              Мекенжайы
            </p>

            <p className="mt-7 font-serif text-2xl">
              Ақтау қаласы
            </p>

            <p className="mt-3 text-base leading-7 text-[#d5cec2]">
              «Алтын ғасыр»
              <br />
              тойханасы
            </p>
          </article>
        </div>

        <a
          href={MAP_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-12 inline-flex min-h-12 items-center justify-center border border-[#d5cec2]/40 px-8 text-xs uppercase tracking-[0.25em] text-[#d5cec2] transition duration-300 hover:border-[#d5cec2] hover:bg-[#d5cec2] hover:text-[#242526]"
        >
          Картадан көру
        </a>

        <p className="mx-auto mt-7 max-w-md text-sm leading-6 text-[#8f8980]">
          Той басталуына дейін алдын ала келулеріңізді сұраймыз
        </p>
      </div>
    </section>
  );
}