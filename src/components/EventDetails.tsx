import Ornament from "./Ornament";

const MAP_URL =
  "https://2gis.kz/aktau/search/%D0%90%D0%BB%D1%82%D1%8B%D0%BD%20%D2%93%D0%B0%D1%81%D1%8B%D1%80%20%D1%82%D0%BE%D0%B9%D1%85%D0%B0%D0%BD%D0%B0/firm/70000001090103888/51.183241%2C43.680039?m=51.183305%2C43.679791%2F18";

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

        <h2 className="font-cormorant text-4xl sm:text-5xl">
          Кездесу орыны мен уақыты
        </h2>

        <div className="mx-auto mt-14 grid max-w-3xl gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-3">
          
          {/* Мекенжайы */}
          <article className="bg-[#292a2c] px-6 py-10">
            <p className="text-xs uppercase tracking-[0.3em] text-[#9f988d]">
              Мекенжайы
            </p>
            
            <p className="font-cormorant mt-7 text-2xl leading-7 ">
              «Алтын ғасыр»
              <br />
              тойханасы
            </p>

            <p className="font-cormorant mt-3 font-serif text-[#d5cec2]">
              Ақтау қаласы,<br/> ​Микрорайон Шыгыс 2, 214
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