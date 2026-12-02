import type { SVGProps } from "react";
import type { DomainKey } from "@/lib/i18n/translations";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

/** Énergie : soleil géométrique au-dessus d'une cellule de stockage. */
export function EnergyGlyph({ size = 48, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <circle cx="24" cy="17" r="7" />
      <path d="M24 4v3M24 27v3M11 17H8M40 17h-3M14.8 7.8l2.1 2.1M31.1 24.1l2.1 2.1M14.8 26.2l2.1-2.1M31.1 9.9l2.1-2.1" />
      <rect x="14" y="34" width="20" height="10" rx="2.5" />
      <path d="M34 37.5h2v3h-2M23 36.5l-2.5 3.5h4l-2.5 3.5" />
    </svg>
  );
}

/** Robotique : bras articulé à trois segments. */
export function RoboticsGlyph({ size = 48, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M8 44h20" />
      <rect x="12" y="38" width="12" height="6" rx="1.5" />
      <path d="M18 38V28l10-12 10 4" />
      <circle cx="18" cy="28" r="3" />
      <circle cx="28" cy="16" r="3" />
      <path d="M38 20l4-4M38 20l4 3" />
    </svg>
  );
}

/** IA : réseau neuronal en hexagone. */
export function AIGlyph({ size = 48, ...p }: IconProps) {
  return (
    <svg {...base(size)} {...p}>
      <path d="M24 5l16 9.5v19L24 43 8 33.5v-19z" />
      <circle cx="24" cy="15" r="2.5" />
      <circle cx="16" cy="28" r="2.5" />
      <circle cx="32" cy="28" r="2.5" />
      <circle cx="24" cy="24" r="3" />
      <path d="M24 17.5V21M18.2 26.8l3.3-1.6M29.8 26.8l-3.3-1.6M16 30.5V34M32 30.5V34" />
    </svg>
  );
}

export const PillarGlyph: Record<DomainKey, (p: IconProps) => React.JSX.Element> = {
  energy: EnergyGlyph,
  robotics: RoboticsGlyph,
  ai: AIGlyph,
};
