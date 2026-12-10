// Yellow graffiti star (absolutely positioned: place it with a className).
// --star-size caps the CSS-scaled width of the svg (see .graffiti-star svg in index.css).
export default function StarSticker({ size = 60, className }) {
  return (
    <div className={className ? `graffiti-star ${className}` : 'graffiti-star'} style={{ '--star-size': `${size}px` }}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <polygon
          points="50 0 60 40 100 50 60 60 50 100 40 60 0 50 40 40"
          fill="var(--clr-accent)"
          stroke="var(--clr-dark)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
