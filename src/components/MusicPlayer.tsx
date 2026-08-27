import { useEffect, useState } from "react";
import {
  subscribeAudio,
  toggleWeddingAudio,
  type AudioStatus,
} from "../lib/Weddingaudio";

export default function MusicPlayer() {
  const [status, setStatus] = useState<AudioStatus>({
    playing: false,
    blocked: false,
    error: "",
  });

  useEffect(() => subscribeAudio(setStatus), []);

  const { playing, blocked, error } = status;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-end gap-3 sm:bottom-7 sm:right-7">
      {error && (
        <p
          role="alert"
          className="max-w-44 border border-white/10 bg-[#242526]/95 px-3 py-2 text-right text-[11px] leading-4 text-[#bdb5a8] shadow-xl backdrop-blur-md"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={toggleWeddingAudio}
        aria-label={playing ? "Музыканы тоқтату" : "Музыканы қосу"}
        aria-pressed={playing}
        className={`relative flex h-14 w-14 items-center justify-center rounded-full border shadow-2xl backdrop-blur-md transition duration-300 sm:h-16 sm:w-16 ${
          playing
            ? "border-[#d5cec2]/70 bg-[#d5cec2] text-[#242526]"
            : "border-[#d5cec2]/30 bg-[#242526]/90 text-[#d5cec2]"
        }`}
      >
        {/* Пульсация: играет — ровная, заблокирован автоплей — зовущая */}
        {(playing || blocked) && (
          <span
            className={`absolute inset-0 rounded-full border ${
              playing
                ? "animate-ping border-[#d5cec2]/30"
                : "animate-ping border-[#d5cec2]/60"
            }`}
          />
        )}

        <span
          className="relative flex h-5 items-end gap-[3px]"
          aria-hidden="true"
        >
          {[10, 18, 14, 20].map((height, index) => (
            <span
              key={height}
              style={{
                height: playing ? height : 6,
                animationDelay: `${index * 120}ms`,
                transition: "height 300ms ease",
              }}
              className={`w-[2px] rounded-full bg-current ${
                playing ? "animate-pulse" : ""
              }`}
            />
          ))}
        </span>

        <span className="sr-only">
          {playing ? "Музыка қосулы" : "Музыка өшірулі"}
        </span>
      </button>
    </div>
  );
}