import { useEffect, useRef, useState } from "react";

const MUSIC_PATH = "/music/wedding-music.mp3";

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState("");

  async function toggleMusic() {
    const audio = audioRef.current;

    if (!audio) return;

    try {
      setError("");

      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch {
      setError("Музыканы қосу мүмкін болмады");
    }
  }

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleCanPlay = () => setIsReady(true);
    const handleError = () => {
      setIsReady(false);
      setError("Музыка файлы табылмады");
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("error", handleError);
    };
  }, []);

  return (
    <>
      <audio ref={audioRef} src={MUSIC_PATH} loop preload="metadata" />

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
          onClick={toggleMusic}
          disabled={!isReady}
          aria-label={isPlaying ? "Музыканы тоқтату" : "Музыканы қосу"}
          aria-pressed={isPlaying}
          className={`relative flex h-14 w-14 items-center justify-center rounded-full border shadow-2xl backdrop-blur-md transition duration-300 sm:h-16 sm:w-16 ${
            isPlaying
              ? "border-[#d5cec2]/70 bg-[#d5cec2] text-[#242526]"
              : "border-[#d5cec2]/30 bg-[#242526]/90 text-[#d5cec2]"
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {isPlaying && (
            <span className="absolute inset-0 animate-ping rounded-full border border-[#d5cec2]/30" />
          )}

          <span className="relative flex h-5 items-end gap-[3px]" aria-hidden="true">
            {[10, 18, 14, 20].map((height, index) => (
              <span
                key={height}
                style={{
                  height,
                  animationDelay: `${index * 120}ms`,
                }}
                className={`w-[2px] rounded-full bg-current ${
                  isPlaying ? "animate-pulse" : ""
                }`}
              />
            ))}
          </span>

          <span className="sr-only">
            {isPlaying ? "Музыка қосулы" : "Музыка өшірулі"}
          </span>
        </button>
      </div>
    </>
  );
}