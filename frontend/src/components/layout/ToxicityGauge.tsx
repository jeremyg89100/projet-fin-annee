import { useEffect, type CSSProperties } from "react";
import { TOXICITY_ALERT_THRESHOLD } from "../../api/toxicityApi";
import { useToxicity } from "../../hooks/useToxicity";
import "../../styles/components/pressure-gauge.css";

const TICKS = [100, 75, 50, 25, 0];
const BUBBLES = [0, 1, 2, 3];

type GaugeState = "inconnue" | "calme" | "tendue" | "critique";

const STATE_LABELS: Record<GaugeState, string> = {
  inconnue: "Hors ligne",
  calme: "Calme",
  tendue: "Tendue",
  critique: "Alerte",
};

function getGaugeState(level: number | null): GaugeState {
  if (level === null) return "inconnue";
  if (level >= TOXICITY_ALERT_THRESHOLD) return "critique";
  if (level >= 50) return "tendue";
  return "calme";
}

/** Tube affiché sur le côté de chaque page : taux de toxicité de la colonie, lu sur le backend. */
export function ToxicityGauge() {
  const { level, isOffline } = useToxicity();
  const value = level === null ? null : Math.round(level);
  const state = getGaugeState(value);
  const isRedAlert = state === "critique";

  useEffect(() => {
    document.documentElement.classList.toggle("alert-red", isRedAlert);
    return () => {
      document.documentElement.classList.remove("alert-red");
    };
  }, [isRedAlert]);

  return (
    <aside className="jauge" aria-label="Taux de toxicité de la colonie">
      <div
        className={`jauge__corps jauge__corps--${state}`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
        aria-valuetext={
          value === null
            ? "Mesure indisponible"
            : `${value} %, ${STATE_LABELS[state].toLowerCase()}`
        }
        title={
          isOffline && value !== null
            ? "Dernière mesure connue (serveur injoignable)"
            : undefined
        }
        style={{ "--niveau": `${value ?? 0}%` } as CSSProperties}
      >
        <span
          className="jauge__bouchon jauge__bouchon--haut"
          aria-hidden="true"
        >
          <span className="jauge__valve" />
        </span>

        <div className="jauge__tube" aria-hidden="true">
          <ul className="jauge__graduations">
            {TICKS.map((tick) => (
              <li key={tick} />
            ))}
          </ul>
          <span
            className="jauge__seuil"
            style={{ bottom: `${TOXICITY_ALERT_THRESHOLD}%` }}
          />
          <div className="jauge__liquide">
            {BUBBLES.map((bubble) => (
              <span key={bubble} className="jauge__bulle" />
            ))}
          </div>
          <span className="jauge__reflet" />
        </div>

        <span
          className="jauge__bouchon jauge__bouchon--bas"
          aria-hidden="true"
        />

        <p className="jauge__plaque">
          <span className="jauge__valeur">
            {value === null ? "--" : `${value}%`}
          </span>
          <span className="jauge__etat">{STATE_LABELS[state]}</span>
        </p>
      </div>
    </aside>
  );
}
