import { useEffect, useRef, useState } from "react";
import { CITIES } from "./constants/cities";
import Globe      from "./components/Globe/Globe";
import Controls   from "./components/Controls/Controls";
import WeatherCard from "./components/WeatherCard/WeatherCard";
import Legend     from "./components/Legend/Legend";
import Hint       from "./components/Hint/Hint";

export default function App() {
  /**
   * stateRef holds all mutable Three.js interaction state so it can be
   * read synchronously inside the animation loop without stale closures.
   */
  const stateRef = useRef({
    theta:      0,
    phi:        Math.PI / 6,
    radius:     3.2,
    isDragging: false,
    prev:       null,
    globeGroup: null,
    autoRotate: true,
  });

  const [selected,    setSelected]    = useState(CITIES[0]);
  const [unit,        setUnit]        = useState("C");
  const [autoRotate,  setAutoRotate]  = useState(true);

  /** Keep stateRef.autoRotate in sync with React state. */
  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  /** Called by Globe when a pin is clicked. */
  const handleCityClick = idx => setSelected(CITIES[idx]);

  /** Called by Controls when the drag starts (Globe sets autoRotate=false internally). */
  const handleAutoRotateChange = val => {
    setAutoRotate(val);
    stateRef.current.autoRotate = val;
  };

  return (
    <div style={{
      width:        "100%",
      height:       "560px",
      position:     "relative",
      background:   "#070b14",
      borderRadius: 14,
      overflow:     "hidden",
      fontFamily:   "Inter, system-ui, sans-serif",
    }}>
      {/* ── Three.js canvas ───────────────────────────────── */}
      <Globe
        stateRef={stateRef}
        onCityClick={handleCityClick}
      />

      {/* ── Title ─────────────────────────────────────────── */}
      <div style={{ position: "absolute", top: 14, left: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>
          🌍 Live Weather Globe
        </div>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>
          Click any city pin to explore
        </div>
      </div>

      {/* ── Unit + rotate toggles ──────────────────────────── */}
      <Controls
        unit={unit}
        setUnit={setUnit}
        autoRotate={autoRotate}
        setAutoRotate={handleAutoRotateChange}
      />

      {/* ── Temperature legend ────────────────────────────── */}
      <Legend />

      {/* ── Interaction hints ─────────────────────────────── */}
      <Hint />

      {/* ── Weather info card ─────────────────────────────── */}
      <WeatherCard
        selected={selected}
        unit={unit}
        onSelect={setSelected}
      />
    </div>
  );
}
