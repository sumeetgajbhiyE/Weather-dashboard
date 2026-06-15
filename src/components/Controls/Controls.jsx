import { tempColor } from "../../utils/geoUtils";

/**
 * Controls – unit toggle (°C / °F) and auto-rotate toggle button row.
 * Props:
 *   unit        – "C" | "F"
 *   setUnit     – setter
 *   autoRotate  – boolean
 *   setAutoRotate – setter
 *   viewMode    - "realistic" | "thermal"
 *   setViewMode - setter
 */
export default function Controls({ unit, setUnit, autoRotate, setAutoRotate, viewMode, setViewMode }) {
  const btnBase = {
    fontSize: 11,
    padding: "4px 10px",
    borderRadius: 999,
    border: "0.5px solid rgba(255,255,255,0.2)",
    cursor: "pointer",
  };

  return (
    <div style={{ position: "absolute", top: 14, right: 14, display: "flex", gap: 6 }}>
      {["C", "F"].map(u => (
        <button
          key={u}
          onClick={() => setUnit(u)}
          style={{
            ...btnBase,
            background: unit === u ? "rgba(255,255,255,0.15)" : "transparent",
            color:      unit === u ? "#fff"                   : "rgba(255,255,255,0.45)",
          }}
        >
          °{u}
        </button>
      ))}

      {/* View Mode Toggle */}
      <div style={{ width: 1, background: "rgba(255,255,255,0.15)", margin: "0 2px" }} />
      {["realistic", "thermal"].map(mode => (
        <button
          key={mode}
          onClick={() => setViewMode(mode)}
          style={{
            ...btnBase,
            background: viewMode === mode ? "rgba(255,255,255,0.15)" : "transparent",
            color:      viewMode === mode ? "#fff"                   : "rgba(255,255,255,0.45)",
            textTransform: "capitalize",
          }}
        >
          {mode}
        </button>
      ))}

      <div style={{ width: 1, background: "rgba(255,255,255,0.15)", margin: "0 2px" }} />

      <button
        onClick={() => setAutoRotate(v => !v)}
        style={{
          ...btnBase,
          background: autoRotate ? "rgba(255,255,255,0.15)" : "transparent",
          color:      autoRotate ? "#fff"                   : "rgba(255,255,255,0.45)",
        }}
      >
        {autoRotate ? "⏸ Auto" : "▶ Auto"}
      </button>
    </div>
  );
}
