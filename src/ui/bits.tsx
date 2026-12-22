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
        <meter min={0} max={METER_MAX} value={value} />
      </label>
      {caught && <span className="stamp">CAUGHT</span>}
    </div>
  );
}
