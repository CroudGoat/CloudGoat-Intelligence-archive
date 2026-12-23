interface SalviaMarkProps {
  className?: string;
}

/** Monochrome stipple-style Salvia flower-spike brand mark matching /public/favicon.svg */
export function SalviaMark({ className = 'w-[18px] h-[18px]' }: SalviaMarkProps) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={className}>
      {/* Stem */}
      <g opacity="0.62">
        <circle cx="32" cy="54" r="1.2" />
        <circle cx="32" cy="50.5" r="1.15" />
        <circle cx="32" cy="47" r="1.1" />
        <circle cx="32" cy="43.5" r="1.1" />
        <circle cx="32" cy="40" r="1.05" />
        <circle cx="32" cy="36.5" r="1.0" />
        <circle cx="32" cy="33" r="1.0" />
        <circle cx="32" cy="29.5" r="0.95" />
        <circle cx="32" cy="26" r="0.95" />
        <circle cx="32" cy="22.5" r="0.9" />
        <circle cx="32" cy="19" r="0.85" />
      </g>
      {/* Opposite leaves */}
      <g opacity="0.52">
        <circle cx="28" cy="46" r="1.3" /><circle cx="24" cy="45" r="1.4" /><circle cx="20" cy="43.6" r="1.25" /><circle cx="16.2" cy="41.8" r="1.05" /><circle cx="13.5" cy="40.2" r="0.85" />
        <circle cx="25.5" cy="47.2" r="0.95" /><circle cx="21.5" cy="46.2" r="0.95" /><circle cx="17.8" cy="44.6" r="0.8" />
        <circle cx="36" cy="46" r="1.2" /><circle cx="40" cy="45" r="1.25" /><circle cx="44" cy="43.6" r="1.1" /><circle cx="47.8" cy="41.8" r="0.95" /><circle cx="50.5" cy="40.2" r="0.75" />
        <circle cx="38.5" cy="47.2" r="0.85" /><circle cx="42.5" cy="46.2" r="0.85" /><circle cx="46.2" cy="44.6" r="0.75" />
      </g>
      {/* Lower whorl florets */}
      <g opacity="0.92">
        <circle cx="28.2" cy="36.8" r="1.55" /><circle cx="24.2" cy="35.6" r="1.65" /><circle cx="20.2" cy="34" r="1.5" /><circle cx="16.8" cy="32.2" r="1.15" />
        <circle cx="26" cy="38.4" r="1.05" /><circle cx="22.2" cy="37" r="1.0" />
        <circle cx="35.8" cy="36.8" r="1.45" /><circle cx="39.8" cy="35.6" r="1.5" /><circle cx="43.8" cy="34" r="1.3" /><circle cx="47.2" cy="32.2" r="1.0" />
        <circle cx="38" cy="38.4" r="0.9" /><circle cx="41.8" cy="37" r="0.85" />
      </g>
      {/* Middle whorl florets */}
      <g opacity="0.96">
        <circle cx="28.5" cy="28.6" r="1.5" /><circle cx="24.8" cy="27.3" r="1.55" /><circle cx="21.2" cy="25.5" r="1.35" /><circle cx="18.6" cy="23.9" r="0.95" />
        <circle cx="26.8" cy="30.2" r="1.0" />
        <circle cx="35.5" cy="28.6" r="1.4" /><circle cx="39.2" cy="27.3" r="1.4" /><circle cx="42.8" cy="25.5" r="1.2" /><circle cx="45.4" cy="23.9" r="0.9" />
        <circle cx="37.2" cy="30.2" r="0.85" />
      </g>
      {/* Upper whorl florets & apex bud */}
      <g opacity="1">
        <circle cx="29" cy="21" r="1.4" /><circle cx="25.8" cy="19.6" r="1.3" /><circle cx="23.2" cy="18" r="0.95" />
        <circle cx="35" cy="21" r="1.3" /><circle cx="38.2" cy="19.6" r="1.2" /><circle cx="40.8" cy="18" r="0.85" />
        <circle cx="32" cy="15.4" r="1.55" />
        <circle cx="30.2" cy="13.4" r="1.1" />
        <circle cx="33.8" cy="13.4" r="1.0" />
        <circle cx="32" cy="11.2" r="1.25" />
        <circle cx="32" cy="8.5" r="0.9" />
      </g>
    </svg>
  );
}
