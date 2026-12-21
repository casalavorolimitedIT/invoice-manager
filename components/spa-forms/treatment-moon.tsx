import type { SpaFormType } from "@/lib/spa-forms/types";

// Selene is the moon, so each form is a moon marked by what the treatment does.
const SAND = "#eee3cd";
const MID = "#c9ae78";
const BRONZE = "#8f6d33";

/** A full moon: the whole face, looked at before anything is done to it. */
function Consultation() {
  return (
    <>
      <circle cx="100" cy="100" r="84" fill={SAND} />
      <g fill={MID} opacity="0.55">
        <circle cx="72" cy="70" r="19" />
        <circle cx="122" cy="88" r="13" />
        <circle cx="84" cy="124" r="25" />
        <circle cx="136" cy="130" r="9" />
        <circle cx="112" cy="50" r="7" />
      </g>
    </>
  );
}

/** Outer layers slipping off a brighter surface. */
function ChemicalPeel() {
  return (
    <>
      <circle cx="80" cy="118" r="66" fill={BRONZE} />
      <circle cx="93" cy="107" r="66" fill={MID} stroke="#3d2e10" strokeWidth="3" />
      <circle cx="112" cy="90" r="68" fill={SAND} stroke="#3d2e10" strokeWidth="3" />
    </>
  );
}

/** A field of fine, evenly spaced points. */
function Microneedling() {
  const points = [];
  for (let row = -6; row <= 6; row += 1) {
    for (let column = -6; column <= 6; column += 1) {
      const x = column * 13 + (row % 2 === 0 ? 0 : 6.5);
      const y = row * 11.5;
      const distance = Math.hypot(x, y);
      if (distance < 76) points.push({ x: 100 + x, y: 100 + y, r: Number((3.6 - distance / 34).toFixed(2)) });
    }
  }
  return (
    <>
      <circle cx="100" cy="100" r="84" fill={SAND} />
      <g fill={BRONZE}>
        {points.map((point) => (
          <circle key={`${point.x}-${point.y}`} cx={point.x} cy={point.y} r={point.r} />
        ))}
      </g>
    </>
  );
}

/** Sea water, where the algae comes from. */
function AlgaePeel() {
  return (
    <>
      <clipPath id="algae-moon">
        <circle cx="100" cy="100" r="84" />
      </clipPath>
      <g clipPath="url(#algae-moon)">
        <rect x="16" y="16" width="168" height="168" fill={SAND} />
        <path d="M0 96q25-18 50 0t50 0 50 0 50 0V200H0Z" fill={MID} />
        <path d="M-20 124q25-18 50 0t50 0 50 0 50 0 50 0V200H-20Z" fill="#ab8b50" />
        <path d="M0 152q25-18 50 0t50 0 50 0 50 0V200H0Z" fill={BRONZE} />
      </g>
    </>
  );
}

const moons: Record<SpaFormType, () => React.ReactNode> = {
  "facial-consultation": Consultation,
  "chemical-peel": ChemicalPeel,
  microneedling: Microneedling,
  "zena-algae-peel": AlgaePeel,
};

export function TreatmentMoon({ type, className }: { type: SpaFormType; className?: string }) {
  const Drawing = moons[type];
  return (
    <svg viewBox="12 12 176 176" aria-hidden className={className}>
      <Drawing />
    </svg>
  );
}
