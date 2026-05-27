import { CITIES } from "../../constants/cities";
import { tempColor } from "../../utils/geoUtils";

/**
 * WeatherCard – bottom panel showing the selected city's weather data.
 * Props:
 *   selected   – city object from CITIES
 *   unit       – "C" | "F"
 *   onSelect(city) – called when a city chip is clicked
 */
export default function WeatherCard({ selected, unit, onSelect }) {
  const toF = c => Math.round(c * 9 / 5 + 32);
  const fmt = c => unit === "C" ? `${c}°C` : `${toF(c)}°F`;
  const tc  = tempColor(selected.temp);

  return (
    <div style={{
      position: "absolute",
      bottom: 14, left: 14, right: 14,
      background: "rgba(10,15,30,0.88)",
      border: "0.5px solid rgba(255,255,255,0.12)",
      borderRadius: 12,
      padding: "12px 16px",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      gap: 16,
      flexWrap: "wrap",
    }}>
      {/* Temperature + icon */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "0 0 auto" }}>
        <span style={{ fontSize: 28 }}>{selected.icon}</span>
        <div>
          <div style={{ fontSize: 22, fontWeight: 500, color: tc, lineHeight: 1 }}>
            {fmt(selected.temp)}
          </div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", marginTop: 2 }}>
            Feels {fmt(selected.feels)}
          </div>
        </div>
      </div>

      {/* City name + condition */}
      <div style={{ flex: "1 1 80px" }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: "#fff" }}>{selected.name}</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)" }}>
          {selected.condition} · {selected.country}
        </div>
      </div>

      {/* Stats */}
      {[
        { label: "Humidity", val: `${selected.humidity}%` },
        { label: "Wind",     val: `${selected.wind} km/h` },
      ].map(s => (
        <div key={s.label} style={{ textAlign: "center", flex: "0 0 auto" }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>{s.val}</div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>{s.label}</div>
        </div>
      ))}

      {/* City chips */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", flex: "1 1 200px" }}>
        {CITIES.map(c => (
          <button
            key={c.name}
            onClick={() => onSelect(c)}
            style={{
              fontSize: 10,
              padding: "3px 8px",
              borderRadius: 999,
              border: `0.5px solid ${selected.name === c.name ? tempColor(c.temp) : "rgba(255,255,255,0.15)"}`,
              background: selected.name === c.name ? `${tempColor(c.temp)}22` : "transparent",
              color:      selected.name === c.name ? tempColor(c.temp)        : "rgba(255,255,255,0.45)",
              cursor: "pointer",
            }}
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
