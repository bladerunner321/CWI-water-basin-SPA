// src/App.jsx
import { useState, useEffect, useRef } from "react";
import "./App.css";

import Hero from "./components/hero";
import Solution from "./components/Solution";
import ROI from "./components/ROI";
import Results from "./components/Results";
import AboutCWI from "./components/AboutCWI";
import InputFormsForWidth from "./components/InputFormsForWidth";
import InputFormsForHeight from "./components/InputFormsForHeight";
import ButtonForHeight from "./components/ButtonForHeight";

import LeafletMap from "./LeafletMap";

/* ===========================================
   Excel-like ROI engine
   =========================================== */

const INFILTRATION_RATES = {
  Sand: 1.0,
  "Sandy with some fine layering": 0.7,
  Loam: 0.6,
  "Loam with some fine layering": 0.5,
  "Silt or clay loam": 0.4,
  "Silt or clay loam with some fine layering": 0.3,
  "Clay soil with restrictive layers": 0.05,
};

const DEFAULT_INPUTS = {
  A7: 160,
  A11: 4,
  A12: 2,
  A13: 8,
  A14: 0,
  A15: 1,
  A16: 1,
  B17: "Loam",
  A21: 0.3,
  A22: 4,
  A25: 6000,
  A27: 12,
  A28: 0.05,
  A29: 10,
  A32: 35,
  A33: 200,
  A34: 5,
  Q35: 0,
  Q36: 0.3,
};

function excelRound(num, digits) {
  const factor = Math.pow(10, digits);
  const n = num * factor;
  const sign = n >= 0 ? 1 : -1;
  return (Math.floor(Math.abs(n) + 0.5) * sign) / factor;
}

function npvExcel(rate, values) {
  return values.reduce((acc, v, i) => acc + v / Math.pow(1 + rate, i + 1), 0);
}

function irr(values, guess = 0.05, maxIter = 100, tol = 1e-6) {
  const npv0 = (rate) => values.reduce((acc, v, i) => acc + v / Math.pow(1 + rate, i), 0);

  let rate = guess;
  for (let i = 0; i < maxIter; i++) {
    const npvVal = npv0(rate);
    const dnpv = values.reduce((acc, v, t) => {
      if (t === 0) return acc;
      return acc - (t * v) / Math.pow(1 + rate, t + 1);
    }, 0);

    if (Math.abs(dnpv) < 1e-9) break;

    const newRate = rate - npvVal / dnpv;
    if (Math.abs(newRate - rate) < tol) {
      rate = newRate;
      break;
    }
    rate = newRate;
  }
  return rate;
}

function computeRoiFromInputs(inputs) {
  const num = (key, def) => {
    const raw = inputs[key];
    if (typeof raw === "number") return raw;
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : def;
  };
  const str = (key, def) => {
    const raw = inputs[key];
    if (raw === undefined || raw === null || raw === "") return def;
    return String(raw);
  };

  const A7 = num("A7", 160);
  const A11 = num("A11", 4);
  const A12 = num("A12", 2);
  const A13 = num("A13", 8);
  const A14 = num("A14", 0);
  const A15 = num("A15", 1);
  const A16 = num("A16", 1);
  const soil = str("B17", "Loam");
  const A21 = num("A21", 0.3);
  const A22 = num("A22", 4);
  const A25 = num("A25", 6000);
  const A27 = num("A27", 12);
  const A28 = num("A28", 0.05);
  const A29 = num("A29", 10);
  const A32 = num("A32", 35);
  const A33 = num("A33", 200);
  const A34 = num("A34", 5);
  const Q35 = num("Q35", 0);
  const Q36 = num("Q36", 0.3);

  const A26 = 5280 / 2;

  const G5 = A7 / 640;
  const A9 = Math.sqrt(G5) * 5280;
  const A10 = Math.sqrt(G5) * 5280;
  const G6 = A9 * 2 + A10 * 2;

  const G9 = ((A9 + A10) * 2 * (A15 + A16) * A13) / 27;
  const G10 = ((A15 + A16) * A11 * (A15 + A16) * (A9 + A10) * 2) / 2 / 27;
  const G11 = ((A15 + A16) * A12 * (A15 + A16) * (A9 + A10) * 2) / 2 / 27;
  const G12 = G9 + G10 + G11;

  const P6 = A7 * A25;
  const P7 = G12 * A27;
  const P8 = 1 * 20000;
  const P9 = A26 * 200;
  const P10 = 0 * 6;

  const P11 = P6 + P7 + P8 + P9 + P10;
  const P12 = excelRound(P11 * 0.2, -2);
  const P13 = P11 + P12;

  const A18 = INFILTRATION_RATES[soil] ?? INFILTRATION_RATES.Loam;

  const H16 = G6 / 4;
  const H17 = (A15 + A16) * A12 * 2;
  const H18 = A13 * 2;
  const H19 = (A15 + A16) * A11 * 2;
  const H20 = A16 * A11 * 2;

  const H21 = H16 - (H17 + H18 + H19) + H20;
  const H22 = (H21 * H21) / 9;
  const H23 = H22 / 4840;

  const P15 = H23 * A18;
  const P16 = P15 * 30 * A22 * A21 * (1 - Q36);

  const P18 = A32;
  const P19 = A34;

  const cost0 = -P13;
  const ben0 = 0;
  const net0 = cost0;

  const annualCost = -((P18 + P19) * P16 + Q35 * H23);
  const annualBen = P16 * A33;
  const annualNet = annualBen + annualCost;

  const years = Array.from({ length: 11 }, (_, i) => i);
  const costs = [cost0, ...Array(10).fill(annualCost)];
  const benefits = [ben0, ...Array(10).fill(annualBen)];
  const nets = [net0, ...Array(10).fill(annualNet)];

  const discountRate = A28;
  const pvCosts = npvExcel(discountRate, costs);
  const pvBenefits = npvExcel(discountRate, benefits);
  const pvNets = -npvExcel(discountRate, nets);
  const bcRatio = pvCosts !== 0 ? pvBenefits / -pvCosts : null;
  const roiIrr = irr(nets, 0.05);

  return { years, costs, benefits, nets, discountRate, pvCosts, pvBenefits, pvNets, bcRatio, roiIrr };
}

function ExcelROIForm() {
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const roi = computeRoiFromInputs(inputs);

  const INPUT_ROWS = [
    { key: "A7", label: "Pond size", unit: "acres of pond area" },
    { key: "A11", label: "Inside slopes", unit: ":1" },
    { key: "A12", label: "Outside slopes", unit: ":1" },
    { key: "A13", label: "Top of levee", unit: "ft" },
    { key: "A14", label: "Slope across pond", unit: "ft" },
    { key: "A15", label: "Freeboard", unit: "ft" },
    { key: "A16", label: "Water depth", unit: "ft" },
    { key: "A21", label: "Wet year frequency", unit: "" },
    { key: "A22", label: "Wet-year duration", unit: "months" },
    { key: "A25", label: "Land cost", unit: "/acre" },
    { key: "A27", label: "Earthwork volume", unit: "cubic yd" },
    { key: "A28", label: "Interest rate", unit: "" },
    { key: "A29", label: "Loan length", unit: "years" },
    { key: "A32", label: "Recharge water cost", unit: "/acre foot" },
    { key: "A33", label: "Value of stored water", unit: "/acre foot" },
    { key: "A34", label: "Operation & Maintenance", unit: "/acre foot" },
  ];

  const handleNumberChange = (key) => (e) => {
    const raw = e.target.value;
    setInputs((prev) => ({ ...prev, [key]: raw === "" ? "" : parseFloat(raw) }));
  };

  const handleSoilChange = (e) => {
    setInputs((prev) => ({ ...prev, B17: e.target.value }));
  };

  return (
    <div className="excel-roi">
      <h2 className="excel-roi__title"> ROI</h2>

      <div className="excel-roi__grid">
        <div className="excel-roi__card">
          <h3 className="excel-roi__h3">Inputs</h3>

          <div className="excel-roi__field">
            <label className="excel-roi__label">
              <strong>Soil type</strong>
            </label>
            <select value={inputs.B17} onChange={handleSoilChange} className="excel-roi__select">
              {Object.keys(INFILTRATION_RATES).map((soil) => (
                <option key={soil} value={soil}>
                  {soil}
                </option>
              ))}
            </select>
          </div>

          <table className="excel-roi__table">
            <thead>
              <tr>
                <th>Description</th>
                <th style={{ textAlign: "right" }}>Value</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {INPUT_ROWS.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td style={{ textAlign: "right" }}>
                    <input
                      className="excel-roi__input"
                      type="number"
                      step="any"
                      value={inputs[row.key] === "" || inputs[row.key] === undefined ? "" : inputs[row.key]}
                      onChange={handleNumberChange(row.key)}
                    />
                  </td>
                  <td>{row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="excel-roi__card">
          <h3 className="excel-roi__h3">ROI</h3>

          <p>
            <strong>Discount rate:</strong> {(roi.discountRate * 100).toFixed(2)}%
          </p>
          <p>
            <strong>Benefit–Cost ratio:</strong> {roi.bcRatio != null ? roi.bcRatio.toFixed(2) : "—"}
          </p>
          <p>
            <strong>ROI – IRR:</strong> {(roi.roiIrr * 100).toFixed(2)}%
          </p>

          <h4 className="excel-roi__h4">Yearly Cashflows</h4>
          <table className="excel-roi__table">
            <thead>
              <tr>
                <th>Year</th>
                <th style={{ textAlign: "right" }}>Costs</th>
                <th style={{ textAlign: "right" }}>Benefits</th>
                <th style={{ textAlign: "right" }}>Net Benefit</th>
              </tr>
            </thead>
            <tbody>
              {roi.years.map((y, idx) => (
                <tr key={y}>
                  <td style={{ textAlign: "center" }}>{y}</td>
                  <td style={{ textAlign: "right" }}>{roi.costs[idx].toFixed(0)}</td>
                  <td style={{ textAlign: "right" }}>{roi.benefits[idx].toFixed(0)}</td>
                  <td style={{ textAlign: "right" }}>{roi.nets[idx].toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 className="excel-roi__h4">Present Values</h4>
          <ul className="excel-roi__list">
            <li>PV Costs: {roi.pvCosts.toFixed(0)}</li>
            <li>PV Benefits: {roi.pvBenefits.toFixed(0)}</li>
            <li>PV Net: {roi.pvNets.toFixed(0)}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* =========================
   Soil helpers
   ========================= */

// bounds: [[swLat, swLng],[neLat, neLng]]  -> GeoJSON ring (lon,lat)
function boundsToRing(bounds) {
  const [[swLat, swLng], [neLat, neLng]] = bounds;

  const nw = [swLng, neLat];
  const ne = [neLng, neLat];
  const se = [neLng, swLat];
  const sw = [swLng, swLat];

  return [nw, ne, se, sw, nw]; // closed ring
}

export default function App() {
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [area, setArea] = useState(null);

  const [rectangle, setRectangle] = useState(null);
  const lastUpdate = useRef(null); // "map" | "form" | null

  // ✅ Soil UI state
  const [soilLoading, setSoilLoading] = useState(false);
  const [soilError, setSoilError] = useState("");
  const [soilData, setSoilData] = useState(null); // { dominant, soils }

  // Cancel in-flight soil requests if user draws again quickly
  const soilAbortRef = useRef(null);

  // FORM → MAP
  useEffect(() => {
    if (lastUpdate.current === "map") return;
    if (!rectangle) return;
    if (!width || !height) return;

    const w = parseFloat(width);
    const h = parseFloat(height);
    if (isNaN(w) || isNaN(h) || w <= 0 || h <= 0) return;

    const [[swLat, swLng], [neLat]] = rectangle;
    const ulLat = neLat;
    const ulLng = swLng;

    const metersPerDegLat = 111_000;
    const metersPerDegLon = 111_000 * Math.cos((ulLat * Math.PI) / 180);

    const dLat = h / metersPerDegLat;
    const dLon = w / metersPerDegLon;

    const newSw = [ulLat - dLat, ulLng];
    const newNe = [ulLat, ulLng + dLon];

    lastUpdate.current = "form";
    setRectangle([newSw, newNe]);
    setArea(Math.round(w * h));
  }, [width, height, rectangle]);

  // MAP → FORM
  const handleRectangleChange = async (bounds) => {
    if (!bounds) {
      setRectangle(null);
      setWidth("");
      setHeight("");
      setArea(null);
      lastUpdate.current = null;

      // clear soil UI too
      setSoilLoading(false);
      setSoilError("");
      setSoilData(null);

      // cancel any request
      if (soilAbortRef.current) soilAbortRef.current.abort();
      soilAbortRef.current = null;
      return;
    }

    lastUpdate.current = "map";
    setRectangle(bounds);

    // compute width/height/area (your existing logic)
    const [[swLat, swLng], [neLat, neLng]] = bounds;
    const centerLat = (swLat + neLat) / 2;

    const latSpan = Math.abs(neLat - swLat);
    const lonSpan = Math.abs(neLng - swLng);

    const metersPerDegLat = 111_000;
    const metersPerDegLon = 111_000 * Math.cos((centerLat * Math.PI) / 180);

    const hMeters = latSpan * metersPerDegLat;
    const wMeters = lonSpan * metersPerDegLon;

    setWidth(wMeters.toFixed(1));
    setHeight(hMeters.toFixed(1));
    setArea(Math.round(wMeters * hMeters));

    // ✅ Soil lookup
    try {
      setSoilError("");
      setSoilData(null);
      setSoilLoading(true);

      // cancel previous request
      if (soilAbortRef.current) soilAbortRef.current.abort();
      const controller = new AbortController();
      soilAbortRef.current = controller;

      const ring = boundsToRing(bounds);

      const resp = await fetch("http://localhost:5000/soil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ring }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const t = await resp.text();
        throw new Error(t || "Soil API error");
      }

      const data = await resp.json();
      setSoilData(data);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setSoilError("Soil lookup failed. Is your server running on http://localhost:5000 ?");
        console.error(err);
      }
    } finally {
      setSoilLoading(false);
    }
  };

  const handleCalculate = () => {
    lastUpdate.current = "form";
    const w = parseFloat(width);
    const h = parseFloat(height);
    if (!isNaN(w) && !isNaN(h)) setArea(Math.round(w * h));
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

      {area !== null && <div className="result-value">Area = {area}</div>}

      {/* ✅ Soil display */}
      {(soilLoading || soilError || soilData?.dominant) && (
        <div className="soil-box" style={{ marginTop: "0.75rem" }}>
          {soilLoading && <div><strong>Soil:</strong> Looking up soil type…</div>}

          {!soilLoading && soilError && <div><strong>Soil:</strong> {soilError}</div>}

          {!soilLoading && !soilError && soilData?.dominant && (
            <div>
              <div>
                <strong>Dominant soil:</strong>{" "}
                <span className="soil-pill">{soilData.dominant.symbol}</span>{" "}
                {soilData.dominant.desc ? `— ${soilData.dominant.desc}` : ""}
              </div>
              {typeof soilData.dominant.acres === "number" && (
                <div style={{ fontSize: "0.9rem", marginTop: "0.25rem" }}>
                  Acres in rectangle (reported): {soilData.dominant.acres}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Results area={area} />

      <ExcelROIForm />

      <div style={{ marginTop: "2rem" }}>
        <LeafletMap
          rectangle={rectangle}
          onRectangleChange={handleRectangleChange}
          onClearRectangle={() => {
            lastUpdate.current = "form";
            setRectangle(null);
            setWidth("");
            setHeight("");
            setArea(null);

            setSoilLoading(false);
            setSoilError("");
            setSoilData(null);

            if (soilAbortRef.current) soilAbortRef.current.abort();
            soilAbortRef.current = null;
          }}
        />
      </div>
    </>
  );
}
