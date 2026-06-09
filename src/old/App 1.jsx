// src/App.jsx
import { useState, useEffect, useRef } from 'react';
import './App.css';

import Hero from './components/hero';
import Solution from './components/Solution';
import ROI from './components/ROI';
import Results from './components/Results';
import AboutCWI from './components/AboutCWI';
import InputFormsForWidth from './components/InputFormsForWidth';
import InputFormsForHeight from './components/InputFormsForHeight';
import ButtonForHeight from './components/ButtonForHeight';
import LeafletMap from './LeafletMap 1';

export default function App() {
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [area, setArea] = useState(null);

  // rectangle from map: [[swLat, swLng], [neLat, neLng]]
  const [rectangle, setRectangle] = useState(null);

  // track who updated last (prevents infinite loops)
  const lastUpdate = useRef(null); // "map" | "form" | null

  // FORM → MAP : resize rectangle when width/height change
  useEffect(() => {
    if (lastUpdate.current === "map") return; // skip if map was source
    if (!rectangle) return;
    if (!width || !height) return;

    const w = parseFloat(width);
    const h = parseFloat(height);
    if (isNaN(w) || isNaN(h) || w <= 0 || h <= 0) return;

    // existing UL corner = North-West = [maxLat, minLng]
    const [[swLat, swLng], [neLat, neLng]] = rectangle;
    const ulLat = neLat; // north = larger lat
    const ulLng = swLng; // west  = smaller lng

    const metersPerDegLat = 111_000;
    const metersPerDegLon =
      111_000 * Math.cos((ulLat * Math.PI) / 180);

    const dLat = h / metersPerDegLat;
    const dLon = w / metersPerDegLon;

    const newSw = [ulLat - dLat, ulLng];
    const newNe = [ulLat, ulLng + dLon];

    lastUpdate.current = "form";
    setRectangle([newSw, newNe]);
    setArea(Math.round(w * h));
  }, [width, height]);

  // MAP → FORM : when clicking two corners creates rectangle
  const handleRectangleChange = (bounds) => {
    if (!bounds) {
      setRectangle(null);
      setWidth('');
      setHeight('');
      setArea(null);
      lastUpdate.current = null;
      return;
    }

    lastUpdate.current = "map";
    setRectangle(bounds);

    const [[swLat, swLng], [neLat, neLng]] = bounds;
    const centerLat = (swLat + neLat) / 2;

    const latSpan = Math.abs(neLat - swLat);
    const lonSpan = Math.abs(neLng - swLng);

    const metersPerDegLat = 111_000;
    const metersPerDegLon =
      111_000 * Math.cos((centerLat * Math.PI) / 180);

    const hMeters = latSpan * metersPerDegLat;
    const wMeters = lonSpan * metersPerDegLon;

    setWidth(wMeters.toFixed(1));
    setHeight(hMeters.toFixed(1));
    setArea(Math.round(wMeters * hMeters));
  };

  const handleCalculate = () => {
    lastUpdate.current = "form";
    const w = parseFloat(width);
    const h = parseFloat(height);
    if (!isNaN(w) && !isNaN(h)) {
      setArea(Math.round(w * h));
    }
  };

  return (
    <>
      <Hero />
      <Solution />
      <AboutCWI />
      <ROI />

      <InputFormsForWidth
        value={width}
        onChange={(e) => {
          lastUpdate.current = "form";
          setWidth(e.target.value);
        }}
      />

      <InputFormsForHeight
        value={height}
        onChange={(e) => {
          lastUpdate.current = "form";
          setHeight(e.target.value);
        }}
      />

      <ButtonForHeight onClick={handleCalculate} />

      {area !== null && (
        <div style={{ color: "orange", marginTop: "1rem" }}>
          Area = {area}
        </div>
      )}

      <Results area={area} />

      <div style={{ marginTop: "2rem" }}>
        <LeafletMap
          rectangle={rectangle}
          onRectangleChange={handleRectangleChange}
          onClearRectangle={() => {
            lastUpdate.current = "form";
            setRectangle(null);
            setWidth('');
            setHeight('');
            setArea(null);
          }}
        />
      </div>
    </>
  );
}
