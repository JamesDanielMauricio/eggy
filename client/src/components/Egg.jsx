// Eggs drawn to scale, so the sizes are told apart by their size too, not only
// by name and colour. Heights in px; an egg is 4 wide for every 5 tall.
const HEIGHTS = { 'Extra Small': 15, Small: 18, Medium: 21, Large: 24, 'Extra Large': 27, Jumbo: 31, Reject: 22 };

// `outline` is the line's thickness in px whatever the scale; without it the
// line gets thinner on a smaller egg.
export function Egg({ size, scale = 1, outline }) {
  const height = (HEIGHTS[size] ?? HEIGHTS.Medium) * scale;
  const line = {
    stroke: 'var(--label-ink)',
    strokeWidth: outline ?? 2 / Math.sqrt(scale),
    vectorEffect: outline ? 'non-scaling-stroke' : undefined,
  };
  return (
    <svg width={height * 0.8} height={height} viewBox="0 0 24 30" className="shrink-0" aria-hidden="true">
      <path d="M12 1.5C6.8 1.5 2 10.5 2 18a10 10.5 0 0 0 20 0C22 10.5 17.2 1.5 12 1.5Z" fill="var(--egg)" {...line} />
      {size === 'Reject' && <path d="M3 15l5 3 3-4 4 5 3-3 3.500 2" fill="none" strokeLinejoin="round" {...line} />}
    </svg>
  );
}

// Six eggs in a tray, beside a board's name.
export function TrayIcon() {
  return (
    <svg width="24" height="20" viewBox="0 0 24 20" fill="var(--egg)" className="shrink-0" aria-hidden="true">
      {[4, 12, 20].flatMap((x) => [0.6, 10.2].map((y) => (
        <path key={`${x} ${y}`} d={`M${x} ${y}c-1.900 0-3.300 3-3.300 5.400a3.300 3.500 0 0 0 6.600 0c0-2.400-1.400-5.400-3.300-5.400Z`} />
      )))}
    </svg>
  );
}
