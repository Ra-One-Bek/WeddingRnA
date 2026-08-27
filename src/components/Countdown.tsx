import { useEffect, useState } from "react";
import Ornament from "./Ornament";

const WEDDING_DATE = new Date("2026-09-26T18:00:00+05:00").getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isFinished: boolean;
}

function calculateTimeLeft(): TimeLeft {
  const difference = WEDDING_DATE - Date.now();

  if (difference <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isFinished: true,
    };
  }

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
    isFinished: false,
  };
}

const timeLabels = [
  { key: "days", label: "күн" },
  { key: "hours", label: "сағат" },
  { key: "minutes", label: "минут" },
  { key: "seconds", label: "секунд" },
] as const;

export default function Countdown() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateTimeLeft);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <section
      id="countdown"
      className="relative overflow-hidden bg-[#2d2e30] px-5 py-24 font-cormorant text-[#f3eee5] sm:px-6 sm:py-32"
    >
      {/* Фоновое свечение */}
      <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025] blur-3xl" />

      {/* Боковые линии */}
      <div className="absolute bottom-0 left-5 top-0 w-px bg-white/[0.04] sm:left-10" />
      <div className="absolute bottom-0 right-5 top-0 w-px bg-white/[0.04] sm:right-10" />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-[#bdb5a8] sm:tracking-[0.4em]">
          Біздің қуанышты күнімізге дейін
        </p>

        <Ornament className="my-9 text-[#d5cec2]" />

        {timeLeft.isFinished ? (
          <div className="py-12">
            <h2 className="font-serif text-4xl leading-tight sm:text-6xl">
              Біздің тойымыз басталды!
            </h2>

            <p className="mt-6 text-base font-light text-[#c9c3b9] sm:text-lg">
              Қуанышымызға ортақ болғандарыңызға рақмет!
            </p>
          </div>
        ) : (
          <>
            <h2 className="font-cormorant text-4xl sm:text-5xl">
              қалған уақыт
            </h2>

            <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 border-l border-t border-white/10 md:grid-cols-4">
              {timeLabels.map(({ key, label }) => (
                <div
                  key={key}
                  className="relative flex min-h-36 flex-col items-center justify-center border-b border-r border-white/10 bg-[#292a2c]/70 px-3 py-7 backdrop-blur-sm sm:min-h-44"
                >
                  <span className="font-serif text-4xl tabular-nums sm:text-6xl">
                    {String(timeLeft[key]).padStart(2, "0")}
                  </span>

                  <span className="mt-4 text-[10px] uppercase tracking-[0.25em] text-[#9f988d] sm:text-xs">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-10 text-sm font-light leading-7 text-[#a9a297]">
              26 қыркүйек 2026 жыл · 18:00
            </p>
          </>
        )}
      </div>
    </section>
  );
}