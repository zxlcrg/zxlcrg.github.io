// The logo: a script capital L drawn in one stroke (a tall loop, a small
// curl at the foot, a tail that ends in a curl), a few lights rising from
// the curl, and one star. The same drawing is the tab icon (app/icon.svg) and
// the downloadable files in public/ (logo.svg, logo-mark.svg).
const STROKE = "M29 31 C39 25 46 13 40.5 9 C34.5 5.5 29.5 15 27.5 27 C25.5 38.5 22.5 46.5 16 50 C10.5 53 8.5 46.5 14 44.8 C22 42.5 29.5 52.5 40 52.5 C47 52.5 52.5 48.5 52 43.5 C51.5 39 45.5 38.2 43.6 42 C42.2 45.2 45.2 47.8 47.8 46";
const STRAYS = [
  [55.6, 35.4, 1.5, 0.8],
  [57.6, 30.6, 1.1, 0.55],
  [58.6, 26.4, 0.8, 0.35],
];
const STAR = "M54.5 14.1 L55.6 18.4 L59.9 19.5 L55.6 20.6 L54.5 24.9 L53.4 20.6 L49.1 19.5 L53.4 18.4 Z";

export default function Mark({ size = 34 }) {
  return (
    <svg className="mark" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mark-lights" gradientUnits="userSpaceOnUse" x1="14" y1="8" x2="54" y2="54">
          <stop offset="0" className="mark__from" />
          <stop offset="1" className="mark__to" />
        </linearGradient>
      </defs>
      <path d={STROKE} fill="none" stroke="url(#mark-lights)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="url(#mark-lights)">
        {STRAYS.map(([x, y, r, o]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity={o} />)}
      </g>
      <path className="mark__star" d={STAR} />
    </svg>
  );
}
