import type { ReactNode } from "react";
import { METER_MAX } from "../../shared/balance.js";

export function Lecturer({ children }: { children: ReactNode }) {
  return (
    <div className="speech lecturer">
      <strong>Lecturer</strong>
      {children}
    </div>
  );
}

export function Meter({ value, caught }: { value: number; caught: boolean }) {
  return (
    <div className="meter">
      <label>
        LARP meter {value}/{METER_MAX}
        {/* Higher is worse, so the bar turns from green to red. */}
        <meter min={0} max={METER_MAX} low={40} high={70} optimum={0} value={value} />
      </label>
      {caught && <span className="stamp">CAUGHT</span>}
    </div>
  );
}
