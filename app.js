const pressureMode = document.querySelector("#pressureMode");
const pressureValue = document.querySelector("#pressureValue");
const pressureLabel = document.querySelector("#pressureLabel");
const pressureHint = document.querySelector("#pressureHint");
const key1Select = document.querySelector("#key1");
const key2Select = document.querySelector("#key2");
const value1Input = document.querySelector("#value1");
const value2Input = document.querySelector("#value2");
const label1 = document.querySelector("#label1");
const label2 = document.querySelector("#label2");
const resultGrid = document.querySelector("#resultGrid");
const stateTable = document.querySelector("#stateTable");
const processTable = document.querySelector("#processTable");
const reportOutput = document.querySelector("#reportOutput");
const status = document.querySelector("#status");
const cursorInfo = document.querySelector("#cursorInfo");
const diagramCanvas = document.querySelector("#diagramCanvas");
const ctx = diagramCanvas.getContext("2d");

const processKind = document.querySelector("#processKind");
const processStart = document.querySelector("#processStart");
const processVdot = document.querySelector("#processVdot");
const processFields = document.querySelector("#processFields");
const processInfo = document.querySelector("#processInfo");

const calculateBtn = document.querySelector("#calculateBtn");
const resetBtn = document.querySelector("#resetBtn");
const loadExampleBtn = document.querySelector("#loadExampleBtn");
const copyBtn = document.querySelector("#copyBtn");
const normPressureBtn = document.querySelector("#normPressureBtn");
const addStateBtn = document.querySelector("#addStateBtn");
const removeStateBtn = document.querySelector("#removeStateBtn");
const clearStatesBtn = document.querySelector("#clearStatesBtn");
const applyProcessBtn = document.querySelector("#applyProcessBtn");

const storageKey = "hx-rechner-state-v2";

// Stoffwerte
const R_L = 287.06; // J/(kg K) trockene Luft
const R_D = 461.52; // J/(kg K) Wasserdampf
const EPS = R_L / R_D; // ca. 0.622
const CP_L = 1.006; // kJ/(kg K)
const CP_D = 1.86; // kJ/(kg K)
const R0 = 2501; // kJ/kg
const CW = 4.19; // kJ/(kg K) Wasser
const CE = 2.09; // kJ/(kg K) Eis
const R_E = 333.4; // kJ/kg Schmelzenthalpie
const P_NORM = 101325;
const T_MIN = -60;
const T_MAX = 100;

// key: Bezeichnung, Kurzlabel, Einheit, Faktor intern -> Anzeige, Dezimalstellen
const QUANTITIES = {
  t: { name: "Temperatur", short: "t", unit: "°C", factor: 1, digits: 2 },
  phi: { name: "Relative Feuchte", short: "φ", unit: "%", factor: 100, digits: 1 },
  x: { name: "Wassergehalt", short: "x", unit: "g/kg", factor: 1000, digits: 3 },
  h: { name: "Enthalpie", short: "h", unit: "kJ/kg", factor: 1, digits: 2 },
  t_f: { name: "Feuchtkugeltemperatur", short: "t_f", unit: "°C", factor: 1, digits: 2 },
  t_tau: { name: "Taupunkt", short: "τ", unit: "°C", factor: 1, digits: 2 },
  pd: { name: "Dampfpartialdruck", short: "p_D", unit: "Pa", factor: 1, digits: 1 },
  ps: { name: "Sättigungsdruck", short: "p_s", unit: "Pa", factor: 1, digits: 1 },
  xs: { name: "Sättigungs-Wassergehalt", short: "x_s", unit: "g/kg", factor: 1000, digits: 3 },
  rho: { name: "Dichte", short: "ρ", unit: "kg/m³", factor: 1, digits: 4 },
  v: { name: "Spez. Volumen", short: "v", unit: "m³/kg", factor: 1, digits: 4 },
  p: { name: "Gesamtdruck", short: "p", unit: "hPa", factor: 0.01, digits: 2 }
};
const INPUT_KEYS = ["t", "phi", "x", "h", "t_f", "t_tau", "pd", "ps", "xs", "rho", "v"];
const RESULT_KEYS = ["t", "phi", "x", "h", "t_f", "t_tau", "pd", "ps", "xs", "rho", "v", "p"];
const TEMP_KEYS = ["t", "ps", "xs"];
const HUMIDITY_KEYS = ["x", "pd", "t_tau"];
const PRESSURE_UNITS = { hPa: 100, Pa: 1, kPa: 1000, bar: 1e5 };

// Zustandsänderungen nach Wollscheid/Kaup, „Raumlufttechnik h,x-Diagramm“,
// Umwelt-Campus Birkenfeld (Hochschule Trier) sowie Recknagel.
// Vorgabe/Zusatz: [Schlüssel, Bezeichnung, Einheit, Faktor Anzeige -> intern, Vorschlagswert]
const PROCESSES = {
  heat: {
    name: "Erwärmen (Erhitzer)",
    color: "#e11d48",
    targets: [
      ["t2", "Endtemperatur t₂", "°C", 1, "30"],
      ["dh", "Enthalpiezunahme Δh", "kJ/kg", 1, "10"],
      ["Q", "Heizleistung Q̇", "kW", 1, "5"],
      ["phi2", "Endfeuchte φ₂", "%", 0.01, "30"]
    ],
    extras: [],
    info: "x = konst. (senkrecht nach oben), dh/dx = ∞\nQ̇ = ṁ_L · Δh"
  },
  cool: {
    name: "Trockene Kühlung",
    color: "#2563eb",
    targets: [
      ["t2", "Endtemperatur t₂", "°C", 1, "16"],
      ["dh", "Enthalpieabnahme Δh", "kJ/kg", 1, "5"],
      ["Q", "Kühlleistung Q̇", "kW", 1, "2"],
      ["phi2", "Endfeuchte φ₂", "%", 0.01, "70"]
    ],
    extras: [],
    info: "x = konst. (senkrecht nach unten), nur bis zum Taupunkt τ₁\nQ̇ = ṁ_L · Δh"
  },
  cool_wet: {
    name: "Kühlung mit Entfeuchtung",
    color: "#0891b2",
    targets: [
      ["t2", "Endtemperatur t₂", "°C", 1, "14"],
      ["eta", "Entfeuchtungsgrad η_K", "%", 0.01, "70"],
      ["x2", "End-Wassergehalt x₂", "g/kg", 0.001, "8"]
    ],
    extras: [["t0", "Oberflächentemperatur t₀,eff", "°C", 1, "8"]],
    info: "Gerade von 1 zum Sättigungspunkt bei t₀,eff < τ₁\nη_K = (x₁ − x₂)/(x₁ − x₀) · t₀,eff ≈ t_Wm + 0,15·(t₁ − t_Wm)"
  },
  water: {
    name: "Befeuchtung mit Wasser",
    color: "#16a34a",
    targets: [
      ["phi2", "Endfeuchte φ₂", "%", 0.01, "60"],
      ["eta", "Befeuchtungsgrad η_B", "%", 0.01, "80"],
      ["t2", "Endtemperatur t₂", "°C", 1, "18"],
      ["x2", "End-Wassergehalt x₂", "g/kg", 0.001, "8"]
    ],
    extras: [["tw", "Wassertemperatur t_W", "°C", 1, "10"]],
    info: "dh/dx = h_W = c_W · t_W ≈ 0 → nahezu adiabat (h ≈ konst.)\nη_B = (x₂ − x₁)/(x_K − x₁)"
  },
  steam: {
    name: "Dampfbefeuchtung",
    color: "#9333ea",
    targets: [
      ["phi2", "Endfeuchte φ₂", "%", 0.01, "50"],
      ["x2", "End-Wassergehalt x₂", "g/kg", 0.001, "8"]
    ],
    extras: [["td", "Dampftemperatur t_D", "°C", 1, "100"]],
    info: "dh/dx = h_D = 1,86·t_D + 2501 → nahezu isotherm\nṁ_D = ṁ_L · Δx"
  },
  mix: {
    name: "Mischung zweier Luftströme",
    color: "#ea580c",
    targets: [],
    extras: [
      ["partner", "Strom 2 = Zustand Nr.", "", 1, "1"],
      ["v2", "Volumenstrom Strom 2 V̇₂", "m³/h", 1, "1000"]
    ],
    info: "Mischpunkt auf der Verbindungsgeraden (Hebelgesetz)\nx_M = Σṁ·x / Σṁ ,  h_M = Σṁ·h / Σṁ"
  },
  wrg: {
    name: "Wärmerückgewinnung",
    color: "#ca8a04",
    targets: [],
    extras: [
      ["partner", "Abluft = Zustand Nr.", "", 1, "1"],
      ["phit", "Temperaturänderungsgrad Φ_t", "%", 0.01, "70"]
    ],
    info: "Trockene WRG (PWÜ/KVS), x = konst.\nt₂ = t₁ + Φ_t · (t_ABL − t₁)"
  }
};
const SAVED_COLOR = "#000000";

let currentState = null;
let currentInputs = [];
let entries = []; // { state, proc: null | { kind, start, partner, aux: [[label, state]], lines } }
let lastPlot = null;

class HxError extends Error {}

// ---------------------------------------------------------------------------
// Thermodynamik feuchter Luft
// ---------------------------------------------------------------------------

function pSat(t) {
  // Sättigungsdampfdruck in Pa nach Sonntag (1990)
  const T = t + 273.15;
  if (t >= 0) {
    return Math.exp(-6096.9385 / T + 21.2409642 - 2.711193e-2 * T + 1.673952e-5 * T * T + 2.433502 * Math.log(T));
  }
  return Math.exp(-6024.5282 / T + 29.32707 + 1.0613868e-2 * T - 1.3198825e-5 * T * T - 0.49382577 * Math.log(T));
}

function xFromPd(pd, p) {
  if (pd >= p) throw new HxError("Dampfdruck muss kleiner als der Gesamtdruck sein.");
  return (EPS * pd) / (p - pd);
}

function pdFromX(x, p) {
  return (p * x) / (EPS + x);
}

function xSat(t, p) {
  const ps = pSat(t);
  if (ps >= p) return Infinity;
  return xFromPd(ps, p);
}

function enthalpy(t, x) {
  return CP_L * t + x * (R0 + CP_D * t);
}

function tFromHX(h, x) {
  return (h - R0 * x) / (CP_L + CP_D * x);
}

function waterEnthalpy(t) {
  return t >= 0 ? CW * t : -R_E + CE * t;
}

function bisect(f, lo, hi, tol = 1e-10) {
  let flo = f(lo);
  const fhi = f(hi);
  if (flo === 0) return lo;
  if (fhi === 0) return hi;
  if (flo * fhi > 0) throw new HxError("Keine Lösung im gültigen Bereich gefunden.");
  for (let i = 0; i < 200; i += 1) {
    const mid = 0.5 * (lo + hi);
    const fm = f(mid);
    if (fm === 0 || hi - lo < tol) return mid;
    if (flo * fm < 0) {
      hi = mid;
    } else {
      lo = mid;
      flo = fm;
    }
  }
  return 0.5 * (lo + hi);
}

function findRoots(f, lo = T_MIN, hi = T_MAX, steps = 640) {
  // Alle Vorzeichenwechsel suchen und per Bisektion verfeinern
  const roots = [];
  let prevT = null;
  let prevF = null;
  for (let i = 0; i <= steps; i += 1) {
    const t = lo + ((hi - lo) * i) / steps;
    let ft;
    try {
      ft = f(t);
    } catch {
      prevT = null;
      prevF = null;
      continue;
    }
    if (!Number.isFinite(ft)) {
      prevT = null;
      prevF = null;
      continue;
    }
    if (ft === 0) roots.push(t);
    else if (prevF !== null && prevF * ft < 0) roots.push(bisect(f, prevT, t));
    prevT = t;
    prevF = ft;
  }
  return roots;
}

function tFromPsat(ps) {
  if (!(ps > 0)) throw new HxError("Sättigungsdruck muss positiv sein.");
  return bisect((t) => pSat(t) - ps, -100, 200);
}

function dewPoint(pd) {
  return tFromPsat(pd);
}

function wetBulb(t, x, p) {
  // adiabate Sättigung: h1 + (x_s - x) * h_w(t_f) = h(t_f, x_s)
  const h1 = enthalpy(t, x);
  const res = (tf) => {
    const xs = xSat(tf, p);
    return enthalpy(tf, xs) - h1 - (xs - x) * waterEnthalpy(tf);
  };
  return res(t) > 0 ? bisect(res, -100, t) : t;
}

function tGiven(key, value, p) {
  if (key === "t") return value;
  if (key === "ps") return tFromPsat(value);
  if (key === "xs") {
    if (!(value > 0)) throw new HxError("Sättigungs-Wassergehalt muss positiv sein.");
    return tFromPsat(pdFromX(value, p));
  }
  throw new HxError(`Unbekannte Größe: ${key}`);
}

function xGivenT(key, value, t, p) {
  const T = t + 273.15;
  switch (key) {
    case "x":
      return value;
    case "pd":
      return xFromPd(value, p);
    case "t_tau":
      return xFromPd(pSat(value), p);
    case "phi":
      return xFromPd(value * pSat(t), p);
    case "h":
      return (value - CP_L * t) / (R0 + CP_D * t);
    case "t_f": {
      const xs = xSat(value, p);
      const hw = waterEnthalpy(value);
      return (enthalpy(value, xs) - xs * hw - CP_L * t) / (R0 + CP_D * t - hw);
    }
    case "v":
      // v = (R_L + x * R_D) * T / p
      return ((value * p) / T - R_L) / R_D;
    case "rho":
      // ρ = (1 + x) * p / ((R_L + x * R_D) * T)
      return (p - value * R_L * T) / (value * R_D * T - p);
    default:
      throw new HxError(`Unbekannte Größe: ${key}`);
  }
}

function stateFromTX(t, x, p) {
  if (!(t >= T_MIN - 1e-9 && t <= T_MAX + 1e-9)) throw new HxError("Temperatur außerhalb des gültigen Bereichs (−60 … 100 °C).");
  if (x < -1e-12) throw new HxError("Wassergehalt x wäre negativ – Eingaben nicht kombinierbar.");
  x = Math.max(x, 0);
  const ps = pSat(t);
  const xs = xSat(t, p);
  if (x > xs * (1 + 1e-6)) throw new HxError("Zustand liegt im Nebelgebiet (φ > 100 %).");
  const pd = pdFromX(x, p);
  const T = t + 273.15;
  const v = ((R_L + x * R_D) * T) / p;
  return {
    p,
    t,
    x,
    phi: Math.min(pd / ps, 1),
    h: enthalpy(t, x),
    t_f: wetBulb(t, x, p),
    t_tau: pd > 0 ? dewPoint(pd) : NaN,
    pd,
    ps,
    xs,
    rho: (1 + x) / v,
    v
  };
}

function stateFromHX(h, x, p) {
  return stateFromTX(tFromHX(h, x), x, p);
}

function solve(inputs, p) {
  if (!(p > 1000 && p <= 200000)) throw new HxError("Druck außerhalb des sinnvollen Bereichs (10 … 2000 hPa).");
  const keys = Object.keys(inputs);
  if (keys.length !== 2) throw new HxError("Bitte zwei verschiedene Größen wählen.");
  const [k1, k2] = keys;

  if ("phi" in inputs && !(inputs.phi > 0 && inputs.phi <= 1)) {
    throw new HxError("Relative Feuchte muss zwischen 0 und 100 % liegen.");
  }
  if (["rho", "v", "ps", "xs", "pd"].some((k) => k in inputs && !(inputs[k] > 0))) {
    throw new HxError("Dichte, Volumen und Drücke müssen positiv sein.");
  }
  if (TEMP_KEYS.includes(k1) && TEMP_KEYS.includes(k2)) {
    throw new HxError("t, p_s und x_s legen alle die Temperatur fest – bitte mit einer Feuchte- oder Energiegröße kombinieren.");
  }
  if (HUMIDITY_KEYS.includes(k1) && HUMIDITY_KEYS.includes(k2)) {
    throw new HxError("x, Dampfdruck und Taupunkt beschreiben dieselbe Größe – bitte mit t, φ, h, ρ, v … kombinieren.");
  }
  if (keys.includes("h") && keys.includes("t_f")) {
    throw new HxError("Isenthalpen und Feuchtkugel-Linien verlaufen fast parallel – diese Kombination ist nicht eindeutig lösbar.");
  }

  const tempKey = keys.find((k) => TEMP_KEYS.includes(k));
  if (tempKey) {
    const other = tempKey === k1 ? k2 : k1;
    const t = tGiven(tempKey, inputs[tempKey], p);
    return stateFromTX(t, xGivenT(other, inputs[other], t, p), p);
  }

  let lastError = null;
  for (const t of findRoots((tt) => xGivenT(k1, inputs[k1], tt, p) - xGivenT(k2, inputs[k2], tt, p))) {
    try {
      return stateFromTX(t, xGivenT(k1, inputs[k1], t, p), p);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new HxError("Keine Lösung im gültigen Bereich (−60 … 100 °C) gefunden.");
}

function pressureFromAltitude(z) {
  // ICAO-Normatmosphäre
  return P_NORM * Math.pow(1 - 2.25577e-5 * z, 5.25588);
}

function altitudeFromPressure(p) {
  return (1 - Math.pow(p / P_NORM, 1 / 5.25588)) / 2.25577e-5;
}

// ---------------------------------------------------------------------------
// Zustandsänderungen
// ---------------------------------------------------------------------------

function lineState(s1, slope, x) {
  // Zustand auf der Geraden h = h1 + (x - x1) * slope
  const h = s1.h + (x - s1.x) * slope;
  return [tFromHX(h, x), h];
}

function lineSaturationX(s1, slope, p) {
  // Schnittpunkt der Prozessgeraden mit der Sättigungslinie (x_K)
  const f = (x) => x - xSat(lineState(s1, slope, x)[0], p);
  let hi = s1.x + 0.001;
  while (f(hi) < 0) {
    hi += 0.002;
    if (hi > s1.x + 0.5) throw new HxError("Kein Schnittpunkt mit der Sättigungslinie gefunden.");
  }
  return bisect(f, s1.x, hi);
}

function applyProcess(kind, states, start, target, val, extras, vdot) {
  if (!(start >= 0 && start < states.length)) throw new HxError("Ausgangszustand existiert nicht.");
  const s1 = states[start];
  const p = s1.p;
  const mL = vdot > 0 ? vdot / s1.v / 3600 : null; // kg/s trockene Luft
  const res = { kind, start, partner: null, state: s1, aux: [], lines: [], mL };
  const needM = () => {
    if (!mL) throw new HxError("Für eine Leistungsvorgabe bitte einen Volumenstrom V̇ angeben.");
    return mL;
  };

  if (kind === "heat" || kind === "cool") {
    const sign = kind === "heat" ? 1 : -1;
    let s2;
    try {
      if (target === "t2") s2 = stateFromTX(val, s1.x, p);
      else if (target === "dh") s2 = stateFromHX(s1.h + sign * Math.abs(val), s1.x, p);
      else if (target === "Q") s2 = stateFromHX(s1.h + (sign * Math.abs(val)) / needM(), s1.x, p);
      else {
        if (!(val > 0 && val <= 1)) throw new HxError("φ₂ muss zwischen 0 und 100 % liegen.");
        s2 = solve({ x: s1.x, phi: val }, p);
      }
    } catch (error) {
      if (kind === "cool" && error.message.includes("Nebel")) {
        throw new HxError(`Taupunkt τ₁ = ${s1.t_tau.toFixed(1)} °C wird unterschritten – „Kühlung mit Entfeuchtung“ verwenden.`);
      }
      throw error;
    }
    if (kind === "heat" && s2.t < s1.t - 1e-9) {
      throw new HxError("Beim Erwärmen muss t₂ über t₁ liegen – für Abkühlen „Trockene Kühlung“ wählen.");
    }
    if (kind === "cool") {
      if (s2.t > s1.t + 1e-9) throw new HxError("Bei der Kühlung muss t₂ unter t₁ liegen.");
      if (s2.t < s1.t_tau - 1e-6) {
        throw new HxError(`Taupunkt τ₁ = ${s1.t_tau.toFixed(1)} °C wird unterschritten – „Kühlung mit Entfeuchtung“ verwenden.`);
      }
    }
    res.state = s2;
  } else if (kind === "cool_wet") {
    const t0 = extras.t0;
    if (!(t0 < s1.t_tau)) {
      throw new HxError(`t₀,eff muss unter dem Taupunkt τ₁ = ${s1.t_tau.toFixed(1)} °C liegen, sonst findet keine Entfeuchtung statt.`);
    }
    const k = stateFromTX(t0, xSat(t0, p), p);
    const point = (s) => [s1.h + s * (k.h - s1.h), s1.x + s * (k.x - s1.x)];
    let s;
    if (target === "t2") {
      if (!(val > t0 && val < s1.t)) throw new HxError(`t₂ muss zwischen t₀,eff = ${t0.toFixed(1)} °C und t₁ = ${s1.t.toFixed(1)} °C liegen.`);
      s = bisect((ss) => tFromHX(...point(ss)) - val, 0, 1);
    } else if (target === "eta") {
      s = val;
    } else {
      s = (s1.x - val) / (s1.x - k.x);
    }
    if (!(s > 0 && s < 1)) throw new HxError("Vorgabe liegt nicht zwischen Eintrittszustand und t₀,eff.");
    res.state = stateFromHX(...point(s), p);
    res.aux.push(["0,eff", k]);
    res.lines.push(`η_K = ${(s * 100).toFixed(1)} %`);
  } else if (kind === "water" || kind === "steam") {
    const slope = kind === "water" ? CW * extras.tw : R0 + CP_D * extras.td;
    const xK = lineSaturationX(s1, slope, p);
    let x2;
    if (target === "x2") {
      x2 = val;
    } else if (target === "eta") {
      x2 = s1.x + val * (xK - s1.x);
    } else if (target === "phi2") {
      if (!(val > s1.phi && val <= 1)) throw new HxError(`φ₂ muss zwischen φ₁ = ${(s1.phi * 100).toFixed(1)} % und 100 % liegen.`);
      x2 = bisect((x) => pdFromX(x, p) / pSat(lineState(s1, slope, x)[0]) - val, s1.x, xK);
    } else {
      const tK = lineState(s1, slope, xK)[0];
      if (!(val >= Math.min(s1.t, tK) && val <= Math.max(s1.t, tK))) {
        throw new HxError(`t₂ muss zwischen t₁ = ${s1.t.toFixed(1)} °C und t_K = ${tK.toFixed(1)} °C liegen.`);
      }
      x2 = bisect((x) => lineState(s1, slope, x)[0] - val, s1.x, xK);
    }
    if (!(x2 > s1.x && x2 <= xK * (1 + 1e-9))) {
      throw new HxError(`x₂ muss zwischen x₁ = ${(s1.x * 1000).toFixed(2)} und x_K = ${(xK * 1000).toFixed(2)} g/kg liegen.`);
    }
    x2 = Math.min(x2, xK);
    res.state = stateFromTX(lineState(s1, slope, x2)[0], x2, p);
    if (kind === "water") {
      res.aux.push(["K", stateFromTX(lineState(s1, slope, xK)[0], xK, p)]);
      res.lines.push(`η_B = ${(((x2 - s1.x) / (xK - s1.x)) * 100).toFixed(1)} %`);
    }
  } else if (kind === "mix") {
    const j = Math.round(extras.partner) - 1;
    if (!(j >= 0 && j < states.length) || j === start) throw new HxError("Bitte einen anderen gespeicherten Zustand als Strom 2 wählen.");
    if (!mL) throw new HxError("Für die Mischung bitte den Volumenstrom V̇ (Strom 1) angeben.");
    const sB = states[j];
    const mB = extras.v2 / sB.v / 3600;
    if (!(mB > 0)) throw new HxError("Volumenstrom von Strom 2 muss positiv sein.");
    const xM = (mL * s1.x + mB * sB.x) / (mL + mB);
    const hM = (mL * s1.h + mB * sB.h) / (mL + mB);
    try {
      res.state = stateFromHX(hM, xM, p);
    } catch {
      throw new HxError("Der Mischpunkt liegt im Nebelgebiet (Nebelbildung).");
    }
    res.partner = j;
    res.lines.push(`Massenanteil Strom 1 = ${((mL / (mL + mB)) * 100).toFixed(1)} %`);
    res.lines.push(`ṁ_M = ${((mL + mB) * 3600).toFixed(0)} kg/h tr. Luft`);
  } else if (kind === "wrg") {
    const j = Math.round(extras.partner) - 1;
    if (!(j >= 0 && j < states.length) || j === start) throw new HxError("Bitte einen anderen gespeicherten Zustand als Abluft wählen.");
    const phit = extras.phit;
    if (!(phit > 0 && phit <= 1)) throw new HxError("Φ_t muss zwischen 0 und 100 % liegen.");
    const t2 = s1.t + phit * (states[j].t - s1.t);
    if (t2 < s1.t_tau) throw new HxError("Taupunkt der Außenluft wird unterschritten – trockene WRG nicht anwendbar.");
    res.state = stateFromTX(t2, s1.x, p);
    res.partner = j;
  } else {
    throw new HxError(`Unbekannter Prozess: ${kind}`);
  }

  const s2 = res.state;
  const dh = s2.h - s1.h;
  const dx = s2.x - s1.x;
  if (kind !== "mix") res.lines.unshift(Math.abs(dx) < 1e-9 ? "dh/dx = ∞" : `dh/dx = ${(dh / dx).toFixed(0)} kJ/kg`);
  if (mL && kind !== "mix") {
    res.lines.push(`Q̇ = ${formatSigned(mL * dh, 2)} kW`);
    if (Math.abs(dx) > 1e-9) {
      res.lines.push(`${dx < 0 ? "Kondensat" : "Wasser/Dampf"} ṁ_W = ${Math.abs(mL * dx * 3600).toFixed(2)} kg/h`);
    }
  }
  return res;
}

// ---------------------------------------------------------------------------
// Ein- und Ausgabe
// ---------------------------------------------------------------------------

function formatValue(key, value) {
  if (!Number.isFinite(value)) return "-";
  const q = QUANTITIES[key];
  return (value * q.factor).toFixed(q.digits);
}

function formatSigned(value, digits) {
  if (!Number.isFinite(value)) return "-";
  if (Math.abs(value) < 0.5 * 10 ** -digits) value = 0;
  return `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
}

function trimNumber(value, digits) {
  return Number(value.toFixed(digits)).toString();
}

function setStatus(message, type = "ok") {
  status.textContent = message;
  status.className = `status ${type}`;
}

function quantityLabel(key) {
  const q = QUANTITIES[key];
  return `${q.short} [${q.unit}]`;
}

function stateColor(index) {
  const proc = entries[index]?.proc;
  return proc ? PROCESSES[proc.kind].color : SAVED_COLOR;
}

function fillSelects() {
  [key1Select, key2Select].forEach((select) => {
    INPUT_KEYS.forEach((key) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = `${QUANTITIES[key].name} ${QUANTITIES[key].short}`;
      select.appendChild(option);
    });
  });

  RESULT_KEYS.forEach((key) => {
    const tile = document.createElement("div");
    tile.dataset.key = key;
    tile.innerHTML = `<span>${quantityLabel(key)} ${QUANTITIES[key].name}</span><strong>-</strong>`;
    resultGrid.appendChild(tile);
  });

  Object.entries(PROCESSES).forEach(([key, proc]) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = proc.name;
    processKind.appendChild(option);
  });
}

function updateLabels() {
  label1.textContent = `Wert ${quantityLabel(key1Select.value)}`;
  label2.textContent = `Wert ${quantityLabel(key2Select.value)}`;
  pressureLabel.textContent = pressureMode.value === "alt" ? "Meereshöhe [m]" : `Druck [${pressureMode.value}]`;
}

function readPressure() {
  const value = Number(pressureValue.value);
  if (pressureValue.value.trim() === "" || !Number.isFinite(value)) {
    throw new HxError("Bitte einen gültigen Referenzdruck eingeben.");
  }
  if (pressureMode.value === "alt") {
    if (value < -500 || value > 10000) throw new HxError("Meereshöhe muss zwischen −500 und 10000 m liegen.");
    return pressureFromAltitude(value);
  }
  return value * PRESSURE_UNITS[pressureMode.value];
}

function writePressure(p) {
  if (pressureMode.value === "alt") {
    pressureValue.value = Math.round(altitudeFromPressure(p));
  } else {
    const digits = { Pa: 0, hPa: 2, kPa: 3, bar: 5 }[pressureMode.value];
    pressureValue.value = trimNumber(p / PRESSURE_UNITS[pressureMode.value], digits);
  }
}

function updatePressureHint() {
  try {
    const p = readPressure();
    pressureHint.textContent =
      pressureMode.value === "alt"
        ? `entspricht p = ${(p / 100).toFixed(2)} hPa (Normatmosphäre)`
        : `entspricht ${Math.round(altitudeFromPressure(p))} m Meereshöhe (Normatmosphäre)`;
  } catch {
    pressureHint.textContent = "";
  }
}

function readNumber(input, message) {
  const value = Number(input.value);
  if (input.value.trim() === "" || !Number.isFinite(value)) throw new HxError(message);
  return value;
}

function readInput(select, input) {
  const value = readNumber(input, "Bitte beide Zustandsgrößen mit gültigen Zahlen ausfüllen.");
  return [select.value, value / QUANTITIES[select.value].factor];
}

// --- Prozessformular -------------------------------------------------------

function buildProcessFields() {
  const proc = PROCESSES[processKind.value];
  processFields.innerHTML = "";
  if (proc.targets.length > 0) {
    const targetLabel = document.createElement("label");
    targetLabel.textContent = "Vorgabe";
    const select = document.createElement("select");
    select.id = "processTarget";
    proc.targets.forEach(([key, name]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = name;
      select.appendChild(option);
    });
    targetLabel.appendChild(select);

    const valueLabel = document.createElement("label");
    const valueText = document.createElement("span");
    const input = document.createElement("input");
    input.id = "processTargetValue";
    input.type = "number";
    input.step = "any";
    valueLabel.append(valueText, input);
    processFields.append(targetLabel, valueLabel);

    const updateTarget = () => {
      const target = proc.targets.find(([key]) => key === select.value);
      valueText.textContent = `Wert [${target[2]}]`;
      input.value = target[4];
    };
    select.addEventListener("change", updateTarget);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") runProcess();
    });
    updateTarget();
  }

  proc.extras.forEach(([key, name, unit, , def]) => {
    const label = document.createElement("label");
    label.append(document.createTextNode(unit ? `${name} [${unit}]` : name));
    let field;
    if (key === "partner") {
      field = document.createElement("select");
      fillStateOptions(field, Math.max(entries.length - 2, 0));
    } else {
      field = document.createElement("input");
      field.type = "number";
      field.step = "any";
      field.value = def;
      field.addEventListener("keydown", (event) => {
        if (event.key === "Enter") runProcess();
      });
    }
    field.dataset.extra = key;
    label.appendChild(field);
    processFields.appendChild(label);
  });
  processInfo.textContent = proc.info;
}

function fillStateOptions(select, selectedIndex) {
  const previous = select.value;
  select.innerHTML = "";
  if (entries.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "-";
    select.appendChild(option);
    return;
  }
  entries.forEach((_, i) => {
    const option = document.createElement("option");
    option.value = String(i + 1);
    option.textContent = String(i + 1);
    select.appendChild(option);
  });
  const keep = selectedIndex === undefined && previous && Number(previous) <= entries.length;
  select.value = keep ? previous : String(Math.min((selectedIndex ?? entries.length - 1) + 1, entries.length));
}

function refreshProcessStateOptions() {
  fillStateOptions(processStart, entries.length - 1);
  const partner = processFields.querySelector('[data-extra="partner"]');
  if (partner) fillStateOptions(partner);
}

function readProcessForm() {
  const kind = processKind.value;
  const proc = PROCESSES[kind];
  let target = null;
  let value = null;
  if (proc.targets.length > 0) {
    target = document.querySelector("#processTarget").value;
    const factor = proc.targets.find(([key]) => key === target)[3];
    value = readNumber(document.querySelector("#processTargetValue"), "Bitte einen gültigen Vorgabewert eingeben.") * factor;
  }
  const extras = {};
  proc.extras.forEach(([key, , , factor]) => {
    const field = processFields.querySelector(`[data-extra="${key}"]`);
    extras[key] = readNumber(field, "Bitte alle Prozessparameter ausfüllen.") * factor;
  });
  const start = Number(processStart.value) - 1;
  const vdot = processVdot.value.trim() === "" ? null : Number(processVdot.value);
  return { kind, start, target, value, extras, vdot };
}

// --- Speicherung -----------------------------------------------------------

function loadStorage() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!state || typeof state !== "object") return null;
    return state;
  } catch {
    return null;
  }
}

function saveStorage() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        pressureMode: pressureMode.value,
        pressureValue: pressureValue.value,
        key1: key1Select.value,
        value1: value1Input.value,
        key2: key2Select.value,
        value2: value2Input.value,
        vdot: processVdot.value,
        processKind: processKind.value,
        entries: entries.map((e) => ({
          t: e.state.t,
          x: e.state.x,
          p: e.state.p,
          proc: e.proc && {
            kind: e.proc.kind,
            start: e.proc.start,
            partner: e.proc.partner,
            lines: e.proc.lines,
            aux: e.proc.aux.map(([label, s]) => [label, s.t, s.x])
          }
        }))
      })
    );
  } catch {
    // Works without persistence when storage is restricted.
  }
}

function applyStorage(state) {
  pressureMode.value = PRESSURE_UNITS[state?.pressureMode] || state?.pressureMode === "alt" ? state.pressureMode : "hPa";
  pressureMode.dataset.previous = pressureMode.value;
  pressureValue.value = state?.pressureValue ?? "1013.25";
  key1Select.value = INPUT_KEYS.includes(state?.key1) ? state.key1 : "t";
  value1Input.value = state?.value1 ?? "";
  key2Select.value = INPUT_KEYS.includes(state?.key2) ? state.key2 : "phi";
  value2Input.value = state?.value2 ?? "";
  processVdot.value = state?.vdot ?? "1000";
  processKind.value = PROCESSES[state?.processKind] ? state.processKind : "heat";
  entries = [];
  try {
    (state?.entries || []).forEach((e) => {
      const proc = e.proc
        ? { ...e.proc, aux: (e.proc.aux || []).map(([label, t, x]) => [label, stateFromTX(t, x, e.p)]) }
        : null;
      entries.push({ state: stateFromTX(e.t, e.x, e.p), proc });
    });
  } catch {
    entries = []; // Ungültige gespeicherte Zustände verwerfen.
  }
  updateLabels();
  buildProcessFields();
  refreshProcessStateOptions();
}

// --- Berechnung und Darstellung ---------------------------------------------

function exampleValues() {
  applyStorage({ pressureMode: "hPa", pressureValue: "1013.25", key1: "t", value1: "20", key2: "phi", value2: "50", vdot: "1000" });
  renderTables();
  calculate();
}

function clearOutput() {
  currentState = null;
  currentInputs = [];
  resultGrid.querySelectorAll("div").forEach((tile) => {
    tile.classList.remove("is-input");
    tile.querySelector("strong").textContent = "-";
  });
  renderReport();
  drawDiagram();
}

function calculate() {
  updatePressureHint();
  let state;
  try {
    const p = readPressure();
    const [k1, v1] = readInput(key1Select, value1Input);
    const [k2, v2] = readInput(key2Select, value2Input);
    if (k1 === k2) throw new HxError("Bitte zwei verschiedene Größen wählen.");
    state = solve({ [k1]: v1, [k2]: v2 }, p);
    currentInputs = [k1, k2];
  } catch (error) {
    setStatus(error instanceof HxError ? error.message : `Berechnung fehlgeschlagen: ${error.message}`, "error");
    clearOutput();
    saveStorage();
    return;
  }

  currentState = state;
  if (state.t < -20 || state.t > 60) {
    setStatus("Hinweis: Temperatur außerhalb des üblichen Diagrammbereichs (−20 … 60 °C).", "warn");
  } else {
    setStatus("Berechnung erfolgreich.", "ok");
  }
  renderResults();
  renderReport();
  drawDiagram();
  saveStorage();
}

function loadIntoInputs(state, keys = ["t", "phi"]) {
  key1Select.value = keys[0];
  value1Input.value = trimNumber(state[keys[0]] * QUANTITIES[keys[0]].factor, 3);
  key2Select.value = keys[1];
  value2Input.value = trimNumber(state[keys[1]] * QUANTITIES[keys[1]].factor, 3);
  updateLabels();
}

function renderResults() {
  resultGrid.querySelectorAll("div").forEach((tile) => {
    const key = tile.dataset.key;
    tile.querySelector("strong").textContent = formatValue(key, currentState[key]);
    tile.classList.toggle("is-input", currentInputs.includes(key));
  });
}

function renderTables() {
  stateTable.innerHTML = "";
  processTable.innerHTML = "";
  if (entries.length === 0) {
    stateTable.innerHTML = `<tr class="empty-row"><td></td><td colspan="5">Noch keine Zustände gespeichert.</td></tr>`;
    processTable.innerHTML = `<tr class="empty-row"><td></td><td colspan="6">Noch keine Prozesse – Zustand berechnen und „Prozess anwenden“.</td></tr>`;
    return;
  }
  entries.forEach((e, i) => {
    const s = e.state;
    const row = document.createElement("tr");
    row.dataset.index = String(i);
    row.title = "Zustand laden";
    row.innerHTML = [
      `<td><span class="state-no" style="background:${stateColor(i)}">${i + 1}</span></td>`,
      `<td>${s.t.toFixed(1)}</td>`,
      `<td>${(s.phi * 100).toFixed(0)}</td>`,
      `<td>${(s.x * 1000).toFixed(2)}</td>`,
      `<td>${s.h.toFixed(1)}</td>`,
      `<td>${s.rho.toFixed(3)}</td>`
    ].join("");
    stateTable.appendChild(row);
  });

  let processCount = 0;
  entries.forEach((e, i) => {
    if (!e.proc) return;
    processCount += 1;
    const proc = e.proc;
    const s1 = entries[proc.start].state;
    const s2 = e.state;
    let from = `${proc.start + 1}`;
    if (proc.kind === "mix") from += ` + ${proc.partner + 1}`;
    if (proc.kind === "wrg") from += ` (ABL ${proc.partner + 1})`;
    const row = document.createElement("tr");
    row.innerHTML = [
      `<td>${processCount}</td>`,
      `<td style="color:${PROCESSES[proc.kind].color}">${PROCESSES[proc.kind].name}</td>`,
      `<td>${from} &rarr; ${i + 1}</td>`,
      `<td>${formatSigned(s2.t - s1.t, 1)}</td>`,
      `<td>${formatSigned(s2.h - s1.h, 2)}</td>`,
      `<td>${formatSigned((s2.x - s1.x) * 1000, 2)}</td>`,
      `<td>${proc.lines.join(" | ")}</td>`
    ].join("");
    processTable.appendChild(row);
  });
  if (processCount === 0) {
    processTable.innerHTML = `<tr class="empty-row"><td></td><td colspan="6">Noch keine Prozesse – „Prozess anwenden“ nutzen.</td></tr>`;
  }
}

function renderReport() {
  const lines = ["h,x-Rechner - Zustand feuchter Luft", ""];
  const s = currentState;
  if (s) {
    const line = (key) =>
      `${QUANTITIES[key].name.padEnd(24)} ${QUANTITIES[key].short.padEnd(4)} = ${formatValue(key, s[key]).padStart(10)} ${QUANTITIES[key].unit}`;
    lines.push(
      `Referenzdruck p = ${(s.p / 100).toFixed(2)} hPa (ca. ${Math.round(altitudeFromPressure(s.p))} m Meereshöhe)`,
      `Vorgaben: ${currentInputs.map((k) => `${QUANTITIES[k].short} = ${formatValue(k, s[k])} ${QUANTITIES[k].unit}`).join(", ")}`,
      "",
      "Zustandsgrößen:",
      ...RESULT_KEYS.map(line),
      "",
      "Rechenweg:",
      `p_s(${s.t.toFixed(2)} °C) = ${s.ps.toFixed(1)} Pa`,
      `p_D = p * x / (0.622 + x) = ${s.pd.toFixed(1)} Pa`,
      `φ = p_D / p_s = ${s.pd.toFixed(1)} / ${s.ps.toFixed(1)} = ${(s.phi * 100).toFixed(1)} %`,
      `h = 1.006 * ${s.t.toFixed(2)} + ${s.x.toFixed(5)} * (2501 + 1.86 * ${s.t.toFixed(2)}) = ${s.h.toFixed(2)} kJ/kg`,
      `v = (287.06 + ${s.x.toFixed(5)} * 461.52) * ${(s.t + 273.15).toFixed(2)} / ${s.p.toFixed(0)} = ${s.v.toFixed(4)} m³/kg`,
      `ρ = (1 + x) / v = ${s.rho.toFixed(4)} kg/m³`
    );
  }

  if (entries.length > 0) {
    lines.push("", "Zustände und Prozesse:");
    entries.forEach((e, i) => {
      const st = e.state;
      lines.push(`${i + 1}: t = ${st.t.toFixed(2)} °C, φ = ${(st.phi * 100).toFixed(1)} %, x = ${(st.x * 1000).toFixed(3)} g/kg, h = ${st.h.toFixed(2)} kJ/kg, ρ = ${st.rho.toFixed(4)} kg/m³`);
      if (e.proc) {
        const s1 = entries[e.proc.start].state;
        lines.push(
          `   ${PROCESSES[e.proc.kind].name} ab Zustand ${e.proc.start + 1}: Δt = ${formatSigned(st.t - s1.t, 2)} K, Δh = ${formatSigned(st.h - s1.h, 2)} kJ/kg, Δx = ${formatSigned((st.x - s1.x) * 1000, 3)} g/kg`,
          `   ${e.proc.lines.join(", ")}`
        );
      }
    });
  }
  reportOutput.textContent = s || entries.length > 0 ? lines.join("\n") : "";
}

// ---------------------------------------------------------------------------
// h,x-Diagramm
// ---------------------------------------------------------------------------

function mollierY(t, xG) {
  // schiefwinklige Mollier-Ordinate, bei x = 0 auf °C normiert
  return (t * (CP_L + (CP_D * xG) / 1000)) / CP_L;
}

function tFromMollier(y, xG) {
  return (y * CP_L) / (CP_L + (CP_D * xG) / 1000);
}

function isenthalpY(h, xG) {
  return (h - (R0 * xG) / 1000) / CP_L;
}

function plotPoint(s) {
  return [s.x * 1000, mollierY(s.t, s.x * 1000)];
}

function resizeDiagramCanvas() {
  const rect = diagramCanvas.getBoundingClientRect();
  if (rect.width <= 0) return null;

  const dpr = window.devicePixelRatio || 1;
  const displayHeight = Math.max(360, Math.min(rect.width * 0.68, 760));
  diagramCanvas.style.height = `${displayHeight}px`;

  const nextWidth = Math.floor(rect.width * dpr);
  const nextHeight = Math.floor(displayHeight * dpr);
  if (diagramCanvas.width !== nextWidth || diagramCanvas.height !== nextHeight) {
    diagramCanvas.width = nextWidth;
    diagramCanvas.height = nextHeight;
  }
  return { width: rect.width, height: displayHeight, dpr };
}

function drawLabel(text, x, y, color, align = "left", baseline = "bottom", bold = false) {
  ctx.font = `${bold ? "bold " : ""}12px Consolas, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const w = ctx.measureText(text).width;
  let left = x;
  if (align === "right") left = x - w;
  if (align === "center") left = x - w / 2;
  let top = y - 14;
  if (baseline === "top") top = y;
  if (baseline === "middle") top = y - 7;
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fillRect(left - 3, top - 1, w + 6, 16);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawArrow(x1, y1, x2, y2, color) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const shrink = Math.min(9, len / 3);
  const ex = x2 - Math.cos(angle) * shrink;
  const ey = y2 - Math.sin(angle) * shrink;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  const head = 10;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - head * Math.cos(angle - 0.4), ey - head * Math.sin(angle - 0.4));
  ctx.lineTo(ex - head * Math.cos(angle + 0.4), ey - head * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

function drawDiagram() {
  const size = resizeDiagramCanvas();
  if (!size) return;
  const { width, height, dpr } = size;
  let p = P_NORM;
  if (currentState) p = currentState.p;
  else if (entries.length > 0) p = entries[0].state.p;
  else {
    try {
      p = readPressure();
    } catch {
      p = P_NORM;
    }
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Bereich
  const states = [...entries.map((e) => e.state), ...(currentState ? [currentState] : [])];
  entries.forEach((e) => e.proc?.aux.forEach(([, s]) => states.push(s)));
  let tLo = -20;
  let tHi = 50;
  let xHi = 30;
  states.forEach((s) => {
    tLo = Math.min(tLo, Math.floor((s.t - 5) / 5) * 5);
    tHi = Math.max(tHi, Math.ceil((s.t + 5) / 5) * 5);
    xHi = Math.max(xHi, Math.ceil((s.x * 1000 + 3) / 5) * 5);
  });
  tLo = Math.max(tLo, T_MIN);
  tHi = Math.min(tHi, T_MAX);
  const yLo = tLo;
  const yHi = mollierY(tHi, 0) + 2;

  const left = 52;
  const right = width - 16;
  const top = 40;
  const bottom = height - 24;
  const toPxX = (xG) => left + (xG / xHi) * (right - left);
  const toPxY = (y) => bottom - ((y - yLo) / (yHi - yLo)) * (bottom - top);
  const toPx = ([a, b]) => [toPxX(a), toPxY(b)];
  lastPlot = { left, right, top, bottom, xHi, yLo, yHi, p };

  const xsG = (t) => {
    const v = xSat(t, p) * 1000;
    return Number.isFinite(v) ? v : 1e6;
  };
  const ts = [];
  for (let i = 0; i <= 400; i += 1) ts.push(tLo - 5 + (i * (tHi - tLo + 10)) / 400);
  const sat = ts.map((t) => [xsG(t), mollierY(t, xsG(t))]).filter(([a]) => a < xHi * 4);

  const polyline = (points) => {
    ctx.beginPath();
    points.forEach(([a, b], i) => {
      if (i === 0) ctx.moveTo(toPxX(a), toPxY(b));
      else ctx.lineTo(toPxX(a), toPxY(b));
    });
    ctx.stroke();
  };
  const lastVisible = (points) =>
    points.filter(([a, b]) => a < xHi * 0.97 && b < yHi - (yHi - yLo) * 0.05 && b > yLo).pop();

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();

  // Nebelgebiet
  ctx.fillStyle = "#f7f7f7";
  ctx.beginPath();
  sat.forEach(([a, b], i) => {
    if (i === 0) ctx.moveTo(toPxX(a), toPxY(b));
    else ctx.lineTo(toPxX(a), toPxY(b));
  });
  ctx.lineTo(toPxX(xHi * 4), toPxY(sat[sat.length - 1][1]));
  ctx.lineTo(toPxX(xHi * 4), toPxY(yLo - 50));
  ctx.lineTo(toPxX(sat[0][0]), toPxY(yLo - 50));
  ctx.closePath();
  ctx.fill();

  // Isenthalpen
  const hMin = Math.floor(enthalpy(tLo, 0) / 5) * 5;
  const hMax = Math.ceil(enthalpy(tHi, xHi / 1000) / 5) * 5 + 40;
  const hLabels = [];
  for (let h = hMin; h <= hMax; h += 5) {
    const major = h % 10 === 0;
    ctx.strokeStyle = major ? "rgba(168, 80, 0, 0.5)" : "rgba(168, 80, 0, 0.22)";
    ctx.lineWidth = major ? 1 : 0.7;
    polyline([
      [0, isenthalpY(h, 0)],
      [xHi, isenthalpY(h, xHi)]
    ]);
    if (major) {
      try {
        const tsH = bisect((t) => enthalpy(t, xSat(t, p)) - h, -100, 99);
        const xh = xsG(tsH);
        const yh = mollierY(tsH, xh);
        if (xh < xHi - 0.8 && yh > yLo + 1 && yh < yHi) hLabels.push([h, xh, yh]);
      } catch {
        // Keine Schnittstelle mit der Sättigungslinie.
      }
    }
  }

  // Isothermen
  const step = tHi - tLo <= 90 ? 5 : 10;
  for (let t = tLo; t <= tHi; t += step) {
    const xe = Math.min(xsG(t), xHi);
    ctx.strokeStyle = t % 10 === 0 ? "rgba(0, 0, 0, 0.28)" : "rgba(0, 0, 0, 0.14)";
    ctx.lineWidth = 1;
    polyline([
      [0, mollierY(t, 0)],
      [xe, mollierY(t, xe)]
    ]);
  }

  // Linien konstanter relativer Feuchte
  const phiLabels = [];
  for (let phi = 10; phi < 100; phi += 10) {
    const pts = [];
    for (const t of ts) {
      const pd = (phi / 100) * pSat(t);
      if (pd >= p) break;
      const xg = xFromPd(pd, p) * 1000;
      pts.push([xg, mollierY(t, xg)]);
    }
    ctx.strokeStyle = "rgba(47, 111, 176, 0.55)";
    ctx.lineWidth = 1;
    polyline(pts);
    const lab = lastVisible(pts);
    if (lab) phiLabels.push([`${phi} %`, lab]);
  }

  // Sättigungslinie
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2.5;
  polyline(sat);

  hLabels.forEach(([h, xh, yh]) => drawLabel(`${h}`, toPxX(xh) + 5, toPxY(yh) + 4, "#a85000", "left", "top"));
  phiLabels.forEach(([text, [a, b]]) => drawLabel(text, toPxX(a), toPxY(b) - 2, "#2f6fb0", "right", "bottom"));
  const satLab = lastVisible(sat);
  if (satLab) drawLabel("φ = 100 %", toPxX(satLab[0]), toPxY(satLab[1]) - 2, "#000000", "right", "bottom", true);

  // Prozesse
  const usedKinds = [];
  entries.forEach((e) => {
    const proc = e.proc;
    if (!proc) return;
    const color = PROCESSES[proc.kind].color;
    if (!usedKinds.includes(proc.kind)) usedKinds.push(proc.kind);
    const a = toPx(plotPoint(entries[proc.start].state));
    const b = toPx(plotPoint(e.state));
    if (proc.kind === "mix") {
      const c = toPx(plotPoint(entries[proc.partner].state));
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...c);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      drawArrow(...c, ...b, color);
    }
    drawArrow(...a, ...b, color);
    proc.aux.forEach(([label, s]) => {
      const k = toPx(plotPoint(s));
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(...b);
      ctx.lineTo(...k);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(k[0], k[1] - 5);
      ctx.lineTo(k[0] + 5, k[1]);
      ctx.lineTo(k[0], k[1] + 5);
      ctx.lineTo(k[0] - 5, k[1]);
      ctx.closePath();
      ctx.fill();
      drawLabel(label, k[0] + 8, k[1] + 4, color, "left", "top");
    });
  });

  // Gespeicherte Zustände
  entries.forEach((e, i) => {
    const [px, py] = toPx(plotPoint(e.state));
    const color = stateColor(i);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawLabel(`${i + 1}`, px - 9, py - 6, color, "right", "bottom", true);
  });

  // Aktueller Zustand mit Taupunkt und Feuchtkugeltemperatur
  if (currentState) {
    const s = currentState;
    const xg = s.x * 1000;
    const px = toPxX(xg);
    const py = toPxY(mollierY(s.t, xg));
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "rgba(193, 40, 114, 0.7)";
    ctx.lineWidth = 2;
    let tauPx = null;
    if (Number.isFinite(s.t_tau)) {
      tauPx = [px, toPxY(mollierY(s.t_tau, xg))];
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(...tauPx);
      ctx.stroke();
    }
    const xf = xSat(s.t_f, p) * 1000;
    const tfPx = [toPxX(xf), toPxY(mollierY(s.t_f, xf))];
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(...tfPx);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#a91f63";
    [tauPx, tfPx].filter(Boolean).forEach(([a, b]) => {
      ctx.beginPath();
      ctx.arc(a, b, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    if (tauPx) drawLabel(`τ = ${s.t_tau.toFixed(1)} °C`, tauPx[0] - 8, tauPx[1] + 4, "#a91f63", "right", "top");
    drawLabel(`t_f = ${s.t_f.toFixed(1)} °C`, tfPx[0] + 8, tfPx[1] + 4, "#a91f63", "left", "top");

    ctx.fillStyle = "#c12872";
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(`P (${s.t.toFixed(1)} °C | ${(s.phi * 100).toFixed(0)} %)`, px + 10, py - 10, "#111111");
  }

  // Legende der Prozesse
  if (usedKinds.length > 0) {
    ctx.font = "12px Consolas, monospace";
    const boxW = Math.max(...usedKinds.map((k) => ctx.measureText(PROCESSES[k].name).width)) + 46;
    const boxH = usedKinds.length * 18 + 10;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
    ctx.lineWidth = 1;
    ctx.fillRect(left + 8, top + 8, boxW, boxH);
    ctx.strokeRect(left + 8, top + 8, boxW, boxH);
    usedKinds.forEach((k, i) => {
      const y = top + 22 + i * 18;
      ctx.strokeStyle = PROCESSES[k].color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left + 16, y);
      ctx.lineTo(left + 36, y);
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(PROCESSES[k].name, left + 44, y);
    });
  }
  ctx.restore();

  // Achsen
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, top);
  ctx.lineTo(right, top);
  ctx.stroke();

  ctx.font = "12px Consolas, monospace";
  ctx.fillStyle = "#111111";
  ctx.lineWidth = 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  const xStep = xHi <= 40 ? 2 : 5;
  for (let xg = 0; xg <= xHi + 1e-9; xg += xStep) {
    const px = toPxX(xg);
    ctx.beginPath();
    ctx.moveTo(px, top - 5);
    ctx.lineTo(px, top);
    ctx.stroke();
    ctx.fillText(`${xg}`, px, top - 7);
  }
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let t = tLo; t <= tHi; t += step) {
    const py = toPxY(t);
    ctx.beginPath();
    ctx.moveTo(left - 5, py);
    ctx.lineTo(left, py);
    ctx.stroke();
    ctx.fillText(`${t}`, left - 8, py);
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText("t [°C]", 8, top - 22);
  ctx.textAlign = "right";
  ctx.fillText("x [g/kg tr. Luft]", right, top - 22);
  ctx.textBaseline = "top";
  ctx.fillText(`p = ${(p / 100).toFixed(2)} hPa | Isenthalpen h in kJ/kg`, right, bottom + 6);
}

function plotToState(event) {
  if (!lastPlot) return null;
  const rect = diagramCanvas.getBoundingClientRect();
  const cx = event.clientX - rect.left;
  const cy = event.clientY - rect.top;
  const { left, right, top, bottom, xHi, yLo, yHi } = lastPlot;
  if (cx < left || cx > right || cy < top || cy > bottom) return null;
  const xG = ((cx - left) / (right - left)) * xHi;
  const y = yLo + ((bottom - cy) / (bottom - top)) * (yHi - yLo);
  return { t: tFromMollier(y, xG), xG };
}

// ---------------------------------------------------------------------------
// Aktionen
// ---------------------------------------------------------------------------

function refreshAll() {
  renderTables();
  refreshProcessStateOptions();
  renderReport();
  drawDiagram();
  saveStorage();
}

function changeQuantity(select, input) {
  // Wert der neuen Größe aus dem aktuellen Zustand übernehmen
  if (currentState && Number.isFinite(currentState[select.value])) {
    const q = QUANTITIES[select.value];
    input.value = trimNumber(currentState[select.value] * q.factor, q.digits);
  }
  updateLabels();
  calculate();
}

function changePressureMode() {
  let p = P_NORM;
  const previous = pressureMode.dataset.previous || "hPa";
  const value = Number(pressureValue.value);
  p = previous === "alt" ? pressureFromAltitude(value) : value * PRESSURE_UNITS[previous];
  if (!Number.isFinite(p)) p = P_NORM;
  pressureMode.dataset.previous = pressureMode.value;
  writePressure(p);
  updateLabels();
  calculate();
}

function addState() {
  if (!currentState) {
    setStatus("Es gibt keinen gültigen Zustand zum Speichern.", "warn");
    return;
  }
  if (entries.length > 0 && Math.abs(entries[0].state.p - currentState.p) > 0.01) {
    setStatus("Alle Zustände müssen denselben Referenzdruck haben.", "error");
    return;
  }
  entries.push({ state: currentState, proc: null });
  refreshAll();
  setStatus(`Zustand ${entries.length} gespeichert.`, "ok");
}

function runProcess() {
  if (entries.length === 0) {
    if (!currentState) {
      setStatus("Bitte zuerst einen gültigen Zustand berechnen.", "error");
      return;
    }
    entries.push({ state: currentState, proc: null });
    refreshProcessStateOptions();
  }
  let res;
  try {
    const form = readProcessForm();
    res = applyProcess(form.kind, entries.map((e) => e.state), form.start, form.target, form.value, form.extras, form.vdot);
  } catch (error) {
    refreshAll();
    setStatus(error instanceof HxError ? error.message : `Prozess fehlgeschlagen: ${error.message}`, "error");
    return;
  }
  const { state, ...proc } = res;
  entries.push({ state, proc });
  currentState = state;
  currentInputs = ["t", "phi"];
  loadIntoInputs(state);
  renderResults();
  refreshAll();
  setStatus(`${PROCESSES[proc.kind].name}: Zustand ${proc.start + 1} → ${entries.length}`, "ok");
}

function removeState() {
  if (entries.length === 0) return;
  entries.pop();
  refreshAll();
  setStatus("Letzter Zustand entfernt.", "ok");
}

function clearStates() {
  entries = [];
  refreshAll();
  setStatus("Alle Zustände gelöscht.", "ok");
}

function resetInputs() {
  applyStorage({ pressureMode: "hPa", pressureValue: "1013.25", key1: "t", value1: "", key2: "phi", value2: "", vdot: "1000" });
  renderTables();
  updatePressureHint();
  clearOutput();
  setStatus("Eingaben zurückgesetzt.", "ok");
  saveStorage();
}

calculateBtn.addEventListener("click", calculate);
resetBtn.addEventListener("click", resetInputs);
loadExampleBtn.addEventListener("click", exampleValues);
addStateBtn.addEventListener("click", addState);
removeStateBtn.addEventListener("click", removeState);
clearStatesBtn.addEventListener("click", clearStates);
applyProcessBtn.addEventListener("click", runProcess);
normPressureBtn.addEventListener("click", () => {
  writePressure(P_NORM);
  calculate();
});
pressureMode.addEventListener("change", changePressureMode);
key1Select.addEventListener("change", () => changeQuantity(key1Select, value1Input));
key2Select.addEventListener("change", () => changeQuantity(key2Select, value2Input));
processKind.addEventListener("change", () => {
  buildProcessFields();
  saveStorage();
});
processVdot.addEventListener("change", saveStorage);

stateTable.addEventListener("click", (event) => {
  const row = event.target.closest("tr[data-index]");
  if (!row) return;
  const state = entries[Number(row.dataset.index)].state;
  loadIntoInputs(state);
  calculate();
  setStatus(`Zustand ${Number(row.dataset.index) + 1} geladen.`, "ok");
});

copyBtn.addEventListener("click", async () => {
  const content = reportOutput.textContent.trim();
  if (!content) {
    setStatus("Es gibt noch keine Ausgabe zum Kopieren.", "warn");
    return;
  }

  try {
    await navigator.clipboard.writeText(content);
    setStatus("Textausgabe wurde in die Zwischenablage kopiert.", "ok");
  } catch {
    setStatus("Kopieren war nicht möglich. Browserberechtigung prüfen.", "error");
  }
});

[pressureValue, value1Input, value2Input].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") calculate();
  });
  input.addEventListener("input", calculate);
});

diagramCanvas.addEventListener("mousemove", (event) => {
  const point = plotToState(event);
  if (!point) {
    cursorInfo.textContent = "Klick ins Diagramm übernimmt den Punkt (t, x) als Eingabe.";
    return;
  }
  const { t, xG } = point;
  const phi = pdFromX(xG / 1000, lastPlot.p) / pSat(t);
  const h = enthalpy(t, xG / 1000);
  const phiText = phi > 1 ? "Nebelgebiet" : `φ = ${(phi * 100).toFixed(1)} %`;
  cursorInfo.textContent = `Cursor: t = ${t.toFixed(2)} °C | x = ${xG.toFixed(2)} g/kg | ${phiText} | h = ${h.toFixed(2)} kJ/kg`;
});

diagramCanvas.addEventListener("click", (event) => {
  const point = plotToState(event);
  if (!point) return;
  key1Select.value = "t";
  value1Input.value = trimNumber(point.t, 2);
  key2Select.value = "x";
  value2Input.value = trimNumber(point.xG, 3);
  updateLabels();
  calculate();
});

window.addEventListener("resize", drawDiagram);

fillSelects();
const stored = loadStorage();
if (!stored || stored.value1 === "" || stored.value2 === "") {
  exampleValues();
} else {
  applyStorage(stored);
  renderTables();
  calculate();
}
