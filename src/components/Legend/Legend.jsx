/**
 * Legend – temperature colour legend shown on the left side of the globe.
 */
const ENTRIES = [
  ["#93c5fd", "≤0°C"],
  ["#6ee7b7", "1–10°C"],
  ["#fde68a", "11–20°C"],
  ["#fb923c", "21–30°C"],
  ["#ef4444", ">30°C"],
];

export default function Legend() {
  return (
    <div style={{
      position: "absolute",
      left: 14,
      top: "50%",
      transform: "translateY(-50%)",
      display: "flex",
      flexDirection: "column",
      gap: 5,
    }}>
      {ENTRIES.map(([col, label]) => (
        <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{
            width: 8, height: 8,
            borderRadius: "50%",
            background: col,
            flexShrink: 0,
          }} />
          <span style={{ fontSize: 9, color: "rgba(255,255,255,0.4)" }}>{label}</span>
        </div>
      ))}
    </div>
  );
}
