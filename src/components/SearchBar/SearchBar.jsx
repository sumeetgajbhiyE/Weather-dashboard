import { useState, useEffect, useRef } from "react";
import { CITIES } from "../../constants/cities";

/**
 * SearchBar – top‑center search with autocomplete.
 * First filters against the built‑in CITIES list, then fetches live results
 * from OpenStreetMap Nominatim for any location worldwide.
 */
export default function SearchBar({ onSelectCity }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const debounceRef = useRef(null);

  // Close search suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // When query is empty show built-in cities; otherwise debounce and search
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions(
        CITIES.map((c) => ({
          ...c,
          isLocal: true,
        }))
      );
      setIsLoading(false);
      return;
    }

    // Instant filter of built-in cities
    const local = CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.country.toLowerCase().includes(query.toLowerCase())
    ).map((c) => ({ ...c, isLocal: true }));

    setSuggestions(local);

    // Debounced remote search via Nominatim (free, no API key)
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            query
          )}&limit=6&addressdetails=1`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();

        const remote = data
          .filter((d) => d.lat && d.lon)
          .map((d) => {
            const addr = d.address || {};
            const name =
              addr.city ||
              addr.town ||
              addr.village ||
              addr.state ||
              addr.county ||
              d.display_name.split(",")[0];
            const country =
              addr.country_code?.toUpperCase() || "";
            return {
              name,
              country,
              lat: parseFloat(d.lat),
              lon: parseFloat(d.lon),
              temp: null, // will be fetched
              feels: null,
              condition: "—",
              humidity: null,
              wind: null,
              icon: "📍",
              displayName: d.display_name,
              isLocal: false,
            };
          })
          // Remove duplicates that match local results
          .filter(
            (r) =>
              !local.some(
                (l) => l.name.toLowerCase() === r.name.toLowerCase()
              )
          );

        setSuggestions([...local, ...remote]);
      } catch {
        // silently keep local results
      } finally {
        setIsLoading(false);
      }
    }, 350);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleSelect = (city) => {
    // If it's missing hourly/daily weather data, fetch it
    if (!city.hourly || !city.daily || city.hourly.length === 0) {
      fetchWeather(city).then((enriched) => {
        onSelectCity(enriched);
      });
    } else {
      onSelectCity(city);
    }
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div
      ref={wrapperRef}
      style={{
        position: "absolute",
        top: 14,
        left: "50%",
        transform: "translateX(-50%)",
        width: "90%",
        maxWidth: 400,
        zIndex: 1000,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          background: "rgba(10, 15, 30, 0.85)",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          borderRadius: 12,
          padding: "8px 16px",
          backdropFilter: "blur(12px)",
          boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        }}
      >
        <span style={{ fontSize: 16, marginRight: 10, opacity: 0.6 }}>🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search any city, state, or place..."
          style={{
            background: "transparent",
            border: "none",
            color: "#fff",
            fontSize: 14,
            width: "100%",
            outline: "none",
          }}
        />
        {isLoading && (
          <span
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              marginRight: 6,
              animation: "spin 1s linear infinite",
            }}
          >
            ⏳
          </span>
        )}
        {query && (
          <button
            onClick={() => setQuery("")}
            style={{
              background: "transparent",
              border: "none",
              color: "rgba(255, 255, 255, 0.4)",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            ✕
          </button>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 8,
            background: "rgba(10, 15, 30, 0.95)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: 12,
            listStyle: "none",
            maxHeight: 260,
            overflowY: "auto",
            backdropFilter: "blur(12px)",
            boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.5)",
            padding: "6px 0",
          }}
        >
          {suggestions.map((city, i) => (
            <li key={`${city.name}-${city.country}-${i}`}>
              <button
                onClick={() => handleSelect(city)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  background: "transparent",
                  border: "none",
                  color: "#fff",
                  padding: "10px 16px",
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background =
                    "rgba(255, 255, 255, 0.08)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {city.isLocal ? city.icon : "📍"}{" "}
                  {city.isLocal
                    ? `${city.name}, ${city.country}`
                    : city.displayName
                      ? city.displayName.substring(0, 50)
                      : `${city.name}, ${city.country}`}
                </span>
                <span
                  style={{
                    opacity: 0.5,
                    fontSize: 11,
                    flexShrink: 0,
                  }}
                >
                  {city.isLocal && city.temp !== null
                    ? `${city.temp}°C`
                    : city.isLocal
                      ? ""
                      : "🌐"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Fetches real weather data from Open-Meteo (free, no API key).
 */
async function fetchWeather(city) {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
    );
    const data = await res.json();
    const c = data.current;
    
    // Parse hourly data for the next 24 hours
    const nowIdx = data.hourly.time.findIndex(t => new Date(t) >= new Date());
    const startIdx = nowIdx > -1 ? nowIdx : 0;
    const hourly = [];
    for (let i = 0; i < 24; i++) {
      const idx = startIdx + i;
      if (idx < data.hourly.time.length) {
        hourly.push({
          time: data.hourly.time[idx],
          temp: Math.round(data.hourly.temperature_2m[idx]),
          code: data.hourly.weather_code[idx],
          precip: data.hourly.precipitation_probability[idx],
          icon: weatherCodeToIcon(data.hourly.weather_code[idx])
        });
      }
    }

    // Parse daily data
    const daily = data.daily.time.map((t, idx) => ({
      time: t,
      maxTemp: Math.round(data.daily.temperature_2m_max[idx]),
      minTemp: Math.round(data.daily.temperature_2m_min[idx]),
      code: data.daily.weather_code[idx],
      icon: weatherCodeToIcon(data.daily.weather_code[idx])
    }));

    return {
      ...city,
      temp: Math.round(c.temperature_2m),
      feels: Math.round(c.apparent_temperature),
      humidity: Math.round(c.relative_humidity_2m),
      wind: Math.round(c.wind_speed_10m),
      condition: weatherCodeToText(c.weather_code),
      icon: weatherCodeToIcon(c.weather_code),
      hourly,
      daily,
    };
  } catch {
    return {
      ...city,
      temp: 20,
      feels: 20,
      humidity: 50,
      wind: 10,
      condition: "Data unavailable",
      icon: "❓",
      hourly: [],
      daily: [],
    };
  }
}

function weatherCodeToText(code) {
  const map = {
    0: "Clear Sky", 1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
    45: "Foggy", 48: "Rime Fog",
    51: "Light Drizzle", 53: "Drizzle", 55: "Heavy Drizzle",
    61: "Light Rain", 63: "Rain", 65: "Heavy Rain",
    71: "Light Snow", 73: "Snow", 75: "Heavy Snow",
    77: "Snow Grains", 80: "Light Showers", 81: "Showers", 82: "Heavy Showers",
    85: "Light Snow Showers", 86: "Snow Showers",
    95: "Thunderstorm", 96: "Thunderstorm + Hail", 99: "Heavy Thunderstorm",
  };
  return map[code] || "Unknown";
}

function weatherCodeToIcon(code) {
  if (code === 0) return "☀️";
  if (code <= 2) return "🌤";
  if (code === 3) return "☁️";
  if (code <= 48) return "🌫️";
  if (code <= 55) return "🌦";
  if (code <= 65) return "🌧";
  if (code <= 77) return "🌨";
  if (code <= 82) return "🌦";
  if (code <= 86) return "🌨";
  return "⛈";
}
