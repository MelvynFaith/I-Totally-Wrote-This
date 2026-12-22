import type { CSSProperties } from "react";

// Radial pixel fragments. Keep the centre clear for the verdict or badge.
export function Burst() {
  return (
    <span aria-hidden="true" className="burst">
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ "--angle": `${i * 22.5}deg` } as CSSProperties} />
      ))}
    </span>
  );
}
