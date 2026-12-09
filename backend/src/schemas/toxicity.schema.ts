export type ToxicityStatus = "NORMAL" | "WARNING" | "CRITICAL";

export interface ToxicityState {
  level: number;
  threshold: number;
  isAlert: boolean;
  status: ToxicityStatus;
  updatedAt: string;
}

export interface ToxicityUpdateResult {
  state: ToxicityState;
  alertTriggered: boolean;
  alertCleared: boolean;
}
