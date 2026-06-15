import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { X } from "lucide-react";

export default function WeatherDashboard({ city, unit, onClose }) {
  if (!city) return null;

  // Format daily date (e.g., "Mon 15")
  const formatDay = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
  };

  // Format hourly time (e.g., "9 AM")
  const formatTime = (timeStr) => {
    const d = new Date(timeStr);
    return d.toLocaleTimeString("en-US", { hour: "numeric", hour12: true });
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: "300px",
        background: "rgba(15, 20, 35, 0.9)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(255, 255, 255, 0.1)",
        display: "flex",
        flexDirection: "column",
        color: "#fff",
        zIndex: 500,
        fontFamily: "Inter, sans-serif",
        padding: "16px 24px",
        boxSizing: "border-box",
        animation: "slideUp 0.3s ease-out",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          {city.name}, {city.country}
        </h2>
        <button
          onClick={onClose}
          style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", opacity: 0.7 }}
        >
          <X size={24} />
        </button>
      </div>

      <div style={{ display: "flex", gap: 24, height: "100%", overflow: "hidden" }}>
        {/* Daily Forecast (Left) */}
        <div
          style={{
            flex: "0 0 380px",
            display: "flex",
            gap: 12,
            overflowX: "auto",
            paddingBottom: 8,
          }}
        >
          {city.daily && city.daily.map((day, i) => (
            <div
              key={i}
              style={{
                minWidth: 100,
                background: "rgba(255, 255, 255, 0.05)",
                borderRadius: 12,
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                border: i === 0 ? "1px solid rgba(255,255,255,0.3)" : "1px solid transparent",
              }}
            >
              <span style={{ fontSize: 13, opacity: 0.8 }}>
                {i === 0 ? "Today" : formatDay(day.time)}
              </span>
              <span style={{ fontSize: 28 }}>{day.icon}</span>
              <div style={{ display: "flex", gap: 8, fontSize: 14 }}>
                <span style={{ fontWeight: 600 }}>{day.maxTemp}°</span>
                <span style={{ opacity: 0.6 }}>{day.minTemp}°</span>
              </div>
            </div>
          ))}
        </div>

        {/* Hourly Forecast Chart (Right) */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Hourly Overview</span>
          </div>
          
          <div style={{ flex: 1, position: "relative", marginTop: 24 }}>
            {/* Custom X-Axis Labels placed above the chart area */}
            <div style={{ display: "flex", justifyContent: "space-between", position: "absolute", top: -20, left: 0, right: 0, zIndex: 10, padding: "0 20px" }}>
              {city.hourly && city.hourly.filter((_, i) => i % 3 === 0).map((hour, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 40, transform: "translateX(-50%)" }}>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>{formatTime(hour.time)}</span>
                  <span style={{ fontSize: 16, margin: "2px 0" }}>{hour.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{hour.temp}°</span>
                </div>
              ))}
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={city.hourly} margin={{ top: 30, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff7e5f" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#feb47b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div style={{ background: "rgba(0,0,0,0.8)", padding: "8px 12px", borderRadius: 8, fontSize: 13 }}>
                          <div>{formatTime(d.time)}</div>
                          <div style={{ fontWeight: 600, color: "#ff7e5f" }}>{d.temp}° {unit}</div>
                          <div>Precip: {d.precip}%</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="temp" 
                  stroke="#ff7e5f" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#tempGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
