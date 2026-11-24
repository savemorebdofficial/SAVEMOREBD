import type { SVGProps } from "react";

/* Filled icons matching the orange bottom-bar icons in the Figma design. */

type IconProps = SVGProps<SVGSVGElement>;

export function HomeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M12 2.6 1.6 11.4h3.1V21h5.6v-5.8h3.4V21h5.6v-9.6h3.1z" fill="currentColor" />
    </svg>
  );
}

const burst = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 === 0 ? 11 : 9.2;
  const a = (Math.PI * 2 * i) / 24 - Math.PI / 2;
  return `${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

export function DiscountIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <polygon points={burst} fill="currentColor" />
      <g className="stroke-header" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <circle cx="9" cy="9" r="1.5" />
        <circle cx="15" cy="15" r="1.5" />
        <path d="M15.6 8.4 8.4 15.6" />
      </g>
    </svg>
  );
}

export function SunglassesIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M1 7.5h22v2.3c0 3.5-2.2 6.2-5.4 6.2s-5-2.7-5-5.4h-1.2c0 2.7-1.8 5.4-5 5.4S1 13.3 1 9.8z"
        fill="currentColor"
      />
      <path d="M1 7.6h22" className="stroke-header" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="7.2" r="4.6" fill="currentColor" />
      <path d="M3.2 22c0-5 3.9-8.4 8.8-8.4s8.8 3.4 8.8 8.4z" fill="currentColor" />
    </svg>
  );
}
