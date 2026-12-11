"use client";

export function AppleSpinner({ size = 28 }: { size?: number }) {
  const spokes = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div
      role="status"
      aria-label="Loading"
      className="relative inline-block"
      style={{ width: size, height: size }}
    >
      {spokes.map((index) => (
        <span
          key={index}
          className="apple-spinner-spoke"
          style={{
            transform: `rotate(${index * 30}deg) translate(0, -135%)`,
            animationDelay: `${-1 + index * (1 / 12)}s`,
          }}
        />
      ))}
    </div>
  );
}
