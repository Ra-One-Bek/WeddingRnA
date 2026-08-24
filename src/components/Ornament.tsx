interface OrnamentProps {
  className?: string;
}

export default function Ornament({ className = "" }: OrnamentProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 ${className}`}
    >
      <span className="h-px w-12 bg-current opacity-30 sm:w-20" />

      <svg
        viewBox="0 0 72 32"
        className="h-8 w-[72px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M36 3C30 3 26 7 26 12C26 17 30 20 35 20C40 20 43 17 43 13C43 10 41 8 38 8C35 8 33 10 33 12"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        <path
          d="M36 3C42 3 46 7 46 12C46 17 42 20 37 20C32 20 29 17 29 13C29 10 31 8 34 8C37 8 39 10 39 12"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        <path
          d="M36 20V29M28 25L36 29L44 25"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M26 13H7L13 7M46 13H65L59 7"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="h-px w-12 bg-current opacity-30 sm:w-20" />
    </div>
  );
}