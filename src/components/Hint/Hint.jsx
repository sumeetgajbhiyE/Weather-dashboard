/**
 * Hint – subtle interaction hints shown near the bottom of the globe.
 */
const HINTS = ["Drag to rotate", "Scroll to zoom", "Click pin or city"];

export default function Hint() {
  return (
    <div style={{
      position: "absolute",
      bottom: 110,
      left: "50%",
      transform: "translateX(-50%)",
      display: "flex",
      gap: 14,
    }}>
      {HINTS.map(text => (
        <span key={text} style={{ fontSize: 9, color: "rgba(255,255,255,0.25)" }}>
          {text}
        </span>
      ))}
    </div>
  );
}
