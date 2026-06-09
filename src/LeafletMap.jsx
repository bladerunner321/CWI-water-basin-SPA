// src/LeafletMap.jsx
import { useState, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Rectangle,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect } from "react";

const DEFAULT_CENTER = [36.7378, -119.7871]; 
const CSU_FRESNO = [36.8121, -119.7470];

function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

// CLICK TWICE to draw rectangle
function DrawRectangle({ onRectangleChange }) {
  const firstPoint = useRef(null);

  useMapEvents({
    click(e) {
      if (!firstPoint.current) {
        firstPoint.current = e.latlng;
      } else {
        const p1 = firstPoint.current;
        const p2 = e.latlng;

        const sw = [
          Math.min(p1.lat, p2.lat),
          Math.min(p1.lng, p2.lng),
        ];
        const ne = [
          Math.max(p1.lat, p2.lat),
          Math.max(p1.lng, p2.lng),
        ];

        onRectangleChange([sw, ne]);
        firstPoint.current = null;
      }
    },
  });

  return null;
}

export default function LeafletMap({
  rectangle,
  onRectangleChange,
  onClearRectangle,
}) {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) return;

    setStatus("Searching...");

    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(search)}`
      );
      const data = await resp.json();

      if (!data.length) {
        setStatus("No results found.");
        return;
      }

      const { lat, lon, display_name } = data[0];
      setCenter([parseFloat(lat), parseFloat(lon)]);
      setStatus(`Centered on: ${display_name}`);
    } catch {
      setStatus("Search failed.");
    }
  };

  const buttonStyle = {
    background: "#00e1ff",
    border: "none",
    borderRadius: "6px",
    padding: "0.4rem 0.8rem",
    fontWeight: "bold",
    cursor: "pointer",
  };

  return (
    <div style={{ marginTop: "1.5rem" }}>
      {/* Toolbar */}
      <div
        style={{
          background: "rgba(255,255,255,0.85)",
          padding: "0.6rem 0.8rem",
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
      >
        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          style={{
            display: "flex",
            gap: "0.4rem",
            flexGrow: 1,
            minWidth: "260px",
          }}
        >
          <input
            type="text"
            placeholder="Search city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flexGrow: 1,
              padding: "0.4rem",
              borderRadius: "5px",
              border: "1px solid #ccc",
            }}
          />
          <button style={buttonStyle}>Search</button>
        </form>

        {/* Location Buttons */}
        <button style={buttonStyle} onClick={() => setCenter(DEFAULT_CENTER)}>
          Fresno
        </button>

        <button style={buttonStyle} onClick={() => setCenter(CSU_FRESNO)}>
          CSU Fresno
        </button>

        <button
          style={buttonStyle}
          onClick={() => {
            if (!navigator.geolocation) return;
            setStatus("Locating...");
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                setCenter([pos.coords.latitude, pos.coords.longitude]);
                setStatus("Centered on your location");
              },
              () => setStatus("Location error")
            );
          }}
        >
          My location
        </button>

        <button
          style={{ ...buttonStyle, background: "#ff6666", color: "white" }}
          onClick={() => {
            onClearRectangle();
            setStatus("Rectangle cleared.");
          }}
        >
          Clear rectangle
        </button>
      </div>

      {status && (
        <div style={{ marginTop: "0.4rem", color: "orange" }}>{status}</div>
      )}

      {/* Map */}
      <div
        style={{
          height: "400px",
          width: "100%",
          marginTop: "0.5rem",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: "100%", width: "100%" }}
        >
          <MapUpdater center={center} />

          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Restore click-to-draw */}
          <DrawRectangle onRectangleChange={onRectangleChange} />

          {rectangle && <Rectangle bounds={rectangle} />}
        </MapContainer>
      </div>
    </div>
  );
}

