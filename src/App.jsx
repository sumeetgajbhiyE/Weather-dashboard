import { useEffect, useRef, useState } from "react";
import { cityToCameraAngles } from "./utils/geoUtils";
import Globe      from "./components/Globe/Globe";
import Controls   from "./components/Controls/Controls";
import SearchBar  from "./components/SearchBar/SearchBar";
import WeatherDashboard from "./components/WeatherDashboard/WeatherDashboard";
import Legend     from "./components/Legend/Legend";
import Hint       from "./components/Hint/Hint";

export default function App() {
  /**
   * stateRef holds all mutable Three.js interaction state so it can be
   * read synchronously inside the animation loop without stale closures.
   */
  const stateRef = useRef({
    theta:       0,
    phi:         Math.PI / 6,
    radius:      3.2,
    isDragging:  false,
    prev:        null,
    globeGroup:  null,
    autoRotate:  true,
    // Targeting state for smooth globe rotation
    isTargeting: false,
    targetTheta: 0,
    targetPhi:   0,
  });

  const [unit,        setUnit]        = useState("C");
  const [autoRotate,  setAutoRotate]  = useState(true);
  const [infoCity,    setInfoCity]    = useState(null);
  const [viewMode,    setViewMode]    = useState("realistic");

  /** Keep stateRef.autoRotate in sync with React state. */
  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  /**
   * Called by SearchBar when a city is selected.
   * Rotates the globe to face the city and opens the InfoWindow.
   */
  const handleCitySearch = (city) => {
    const { theta, phi } = cityToCameraAngles(city.lat, city.lon);
    stateRef.current.targetTheta = theta;
    stateRef.current.targetPhi   = phi;
    stateRef.current.isTargeting = true;
    stateRef.current.autoRotate  = false;
    setAutoRotate(false);
    setInfoCity(city);
  };

  /** Called by Controls when the toggle is pressed. */
  const handleAutoRotateChange = (val) => {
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
        viewMode={viewMode}
        onCityClick={() => {}}
      />

      {/* ── Search bar ─────────────────────────────────────── */}
      <SearchBar onSelectCity={handleCitySearch} />

      {/* ── Title ─────────────────────────────────────────── */}
      <div style={{ position: "absolute", top: 14, left: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>
          🌍 Live Weather Globe
        </div>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>
          Search any city to explore weather
        </div>
      </div>

      {/* ── Unit + rotate + view toggles ──────────────────────────── */}
      <Controls
        unit={unit}
        setUnit={setUnit}
        autoRotate={autoRotate}
        setAutoRotate={handleAutoRotateChange}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {/* ── Temperature legend ────────────────────────────── */}
      <Legend />

      {/* ── Interaction hints ─────────────────────────────── */}
      <Hint />

      {/* ── Weather Dashboard (bottom panel) ────────────────────── */}
      {infoCity && (
        <WeatherDashboard
          city={infoCity}
          unit={unit}
          onClose={() => setInfoCity(null)}
        />
      )}
    </div>
  );
}
