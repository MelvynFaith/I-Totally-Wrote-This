import gauge from "../art/assets/meter.png";
import stamp from "../art/assets/caught.png";
import type { CSSProperties, ReactNode } from "react";
import { METER_MAX } from "../../shared/balance.js";

export function Lecturer({ children, name = "Lecturer" }: { children: ReactNode; name?: string }) {
  return (
    <div className="speech lecturer">
      <strong>{name}</strong>
      {children}
    </div>
  );
}

const percent = (value: number) => `${(value / METER_MAX) * 100}%`;

/** With `from`, the bar visibly moves from the old value to the new one. */
export function Meter({ value, caught, from }: { value: number; caught: boolean; from?: number }) {
  // Higher is worse, so the bar turns from green to red.
  const level = value >= 70 ? "high" : value >= 40 ? "mid" : "low";
  return (
    <div className="meter">
      <span>
        <img className="icon" src={gauge} alt="" /> LARP meter {value}/{METER_MAX}
      </span>
      <div className="track" role="meter" aria-label="LARP meter" aria-valuemin={0} aria-valuemax={METER_MAX} aria-valuenow={value}>
        <div
          className={from === undefined ? `fill ${level}` : `fill ${level} moving`}
          style={{ width: percent(value), "--from": percent(from ?? value) } as CSSProperties}
        />
      </div>
      {caught && <img className="caught slam" src={stamp} alt="CAUGHT" />}
    </div>
  );
}
