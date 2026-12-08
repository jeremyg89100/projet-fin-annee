import type { Server } from "socket.io";

export const TOXICITY_THRESHOLD = 70;
export const TOXICITY_INTERVAL_MS = 10_000;

export type ToxicityStatus = "NORMAL" | "WARNING" | "CRITICAL";

export interface ToxicityState {
  level: number;
  threshold: number;
  isAlert: boolean;
  status: ToxicityStatus;
  updatedAt: string;
}

function getStatusFromLevel(level: number): ToxicityStatus {
  if (level >= TOXICITY_THRESHOLD) return "CRITICAL";
  if (level > 50) return "WARNING";
  return "NORMAL";
}

let currentState: ToxicityState = {
  level: 35,
  threshold: TOXICITY_THRESHOLD,
  isAlert: false,
  status: "NORMAL",
  updatedAt: new Date().toISOString(),
};

export function getToxicityState(): ToxicityState {
  return currentState;
}

export function computeNextToxicityLevel(currentLevel: number): number {
  // Si le taux est très élevé, les filtres de la Colonie purgent légèrement l'air
  const minDelta = currentLevel >= 85 ? -15 : -10;
  const maxDelta = currentLevel >= 85 ? 5 : 12;

  const delta =
    Math.floor(Math.random() * (maxDelta - minDelta + 1)) + minDelta;
  const rawNext = currentLevel + delta;

  return Math.max(0, Math.min(100, rawNext));
}

export function updateToxicityState(): {
  state: ToxicityState;
  alertTriggered: boolean;
  alertCleared: boolean;
} {
  const wasAlert = currentState.isAlert;
  const nextLevel = computeNextToxicityLevel(currentState.level);
  const isAlert = nextLevel >= TOXICITY_THRESHOLD;

  currentState = {
    level: nextLevel,
    threshold: TOXICITY_THRESHOLD,
    isAlert,
    status: getStatusFromLevel(nextLevel),
    updatedAt: new Date().toISOString(),
  };

  return {
    state: currentState,
    alertTriggered: !wasAlert && isAlert,
    alertCleared: wasAlert && !isAlert,
  };
}

let toxicityNamespaceRef: ReturnType<Server["of"]> | null = null;

export function startToxicityMonitor(
  io: Server,
  intervalMs = TOXICITY_INTERVAL_MS,
): NodeJS.Timeout {
  const toxicityNamespace = io.of("/toxicity");
  toxicityNamespaceRef = toxicityNamespace;

  toxicityNamespace.on("connection", (socket) => {
    socket.emit("toxicity:update", getToxicityState());
  });

  const timer = setInterval(() => {
    const { state, alertTriggered, alertCleared } = updateToxicityState();

    toxicityNamespace.emit("toxicity:update", state);

    if (alertTriggered) {
      console.warn(
        `[toxicity] ALERTE CRITIQUE : taux de toxicité à ${state.level}% (seuil ${state.threshold}%)`,
      );
      // Note : une fois Backend-Logpublic mergée dans main, on pourra appeler addPublicLog ici
    } else if (alertCleared) {
      console.info(
        `[toxicity] Retour à la normale : taux de toxicité redescendu à ${state.level}%`,
      );
    }
  }, intervalMs);

  timer.unref();
  return timer;
}

export function setToxicityLevel(newLevel: number): ToxicityState {
  const clampedLevel = Math.max(0, Math.min(100, newLevel));
  const isAlert = clampedLevel >= TOXICITY_THRESHOLD;

  currentState = {
    level: clampedLevel,
    threshold: TOXICITY_THRESHOLD,
    isAlert,
    status: getStatusFromLevel(clampedLevel),
    updatedAt: new Date().toISOString(),
  };

  toxicityNamespaceRef?.emit("toxicity:update", currentState);

  return currentState;
}
