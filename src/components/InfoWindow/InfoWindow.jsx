import { tempColor } from "../../utils/geoUtils";

export default function InfoWindow({ city, unit, onClose }) {
  if (!city) return null;

  const toF = (c) => Math.round((c * 9) / 5 + 32);
  const fmt = (c) => (c === null ? "—" : unit === "C" ? `${c}°C` : `${toF(c)}°F`);
  const accent = city.temp !== null ? tempColor(city.temp) : "#6ee7b7";

  return (
    <div
      style={{
        position: "absolute",
        bottom: "60px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 999,
        animation: "fadeInScale 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      }}
    >
      <div
        style={{
          width: 300,
          background: "rgba(10, 15, 30, 0.92)",
          border: `1.5px solid ${accent}55`,
          borderRadius: 16,
          padding: "16px 20px",
          backdropFilter: "blur(16px)",
          boxShadow: `0 12px 40px rgba(0, 0, 0, 0.6), 0 0 20px ${accent}15`,
          position: "relative",
        }}
      >
        {/* Top Accent Bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${accent}, ${accent}88)`,
            borderTopLeftRadius: 15,
            borderTopRightRadius: 15,
          }}
        />

        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
            marginTop: 4,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#fff" }}>
              {city.name}
            </div>
            <div style={{ fontSize: 11, color: "rgba(255, 255, 255, 0.4)", marginTop: 2 }}>
              {city.country}
              {city.displayName ? ` · ${city.displayName.split(",").slice(1, 3).join(",").trim()}` : ""}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255, 255, 255, 0.5)",
              cursor: "pointer",
              fontSize: 13,
              padding: "4px 8px",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#fff";
              e.currentTarget.style.background = "rgba(255,255,255,0.12)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "rgba(255, 255, 255, 0.5)";
              e.currentTarget.style.background = "rgba(255,255,255,0.06)";
            }}
          >
            ✕
          </button>
        </div>

        {/* Main Temperature Display */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 16,
          }}
        >
          <span style={{ fontSize: 40, lineHeight: 1 }}>{city.icon}</span>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: accent, lineHeight: 1 }}>
              {fmt(city.temp)}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255, 255, 255, 0.45)", marginTop: 4 }}>
              {city.condition}
            </div>
          </div>
        </div>

        {/* Info divider */}
        <div style={{ height: 1, background: "rgba(255,255,255,0.08)", marginBottom: 14 }} />

        {/* Detailed Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <StatItem label="FEELS LIKE" value={fmt(city.feels)} />
          <StatItem label="HUMIDITY" value={city.humidity !== null ? `${city.humidity}%` : "—"} />
          <StatItem label="WIND" value={city.wind !== null ? `${city.wind} km/h` : "—"} />
          <StatItem label="COORDINATES" value={`${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°`} />
        </div>
      </div>

      {/* Pointer Arrow */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: "10px solid transparent",
          borderRight: "10px solid transparent",
          borderTop: "10px solid rgba(10, 15, 30, 0.92)",
          position: "absolute",
          bottom: "-9px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 1001,
        }}
      />
      {/* Outer Glow Pointer Edge */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: "11px solid transparent",
          borderRight: "11px solid transparent",
          borderTop: `11px solid ${accent}55`,
          position: "absolute",
          bottom: "-11px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 1000,
        }}
      />
    </div>
  );
}

function StatItem({ label, value }) {
  return (
    <div style={{ padding: "6px 0" }}>
      <div style={{
        fontSize: 9,
        color: "rgba(255, 255, 255, 0.35)",
        letterSpacing: "0.05em",
        marginBottom: 3,
      }}>
        {label}
      </div>
      <div style={{ fontSize: 13, color: "#fff", fontWeight: 500 }}>
        {value}
      </div>
    </div>
  );
}
