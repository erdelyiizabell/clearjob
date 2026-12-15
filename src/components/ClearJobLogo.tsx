interface Props {
  size?: "sm" | "md";
}

export default function ClearJobLogo({ size = "md" }: Props) {
  const iconSize = size === "sm" ? 26 : 32;
  const textClass = size === "sm" ? "text-lg" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Open "C" clarity ring */}
        <path
          d="M 26.55 10.31 A 11.5 11.5 0 1 0 26.55 25.69"
          stroke="#559477"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Soft pastel mint reply/focus dot in the opening */}
        <circle cx="27.2" cy="18" r="3.2" fill="#A8D5BE" />
      </svg>
      <span className={`${textClass} font-semibold tracking-[-0.02em] text-ink`}>
        Clear<span className="text-trust">Job</span>
      </span>
    </span>
  );
}
