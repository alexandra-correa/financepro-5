import React, { useState } from "react";
import { ArrowLeftRight, RefreshCw, Clock, Users, Scale } from "lucide-react";

const CURRENCIES = ["VES", "USD", "CLP", "COP", "EUR", "BRL", "ARS", "PEN"];

const NAMES = {
  VES: "Bolívar", USD: "Dólar (USD)", CLP: "Peso chileno",
  COP: "Peso colombiano", EUR: "Euro", BRL: "Real brasileño",
  ARS: "Peso argentino", PEN: "Sol peruano"
};

const RATE_SOURCES = [
  { id: "BCV", label: "BCV Oficial" },
  { id: "P2P", label: "USDT / P2P" },
  { id: "BANK", label: "Bancaria" }
];

const money = (n, c) =>
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(Number(n || 0)) + " " + c;

export default function QuickConverter({
  activeSource,
  onSelectSource,
  ratesBySource,
  currentRates,
  currentMeta,
  ready,
  convert,
  onRefreshRates,
  loadingRates,
  formatDateTime
}) {
  const [amount, setAmount] = useState("4000");
  const [from, setFrom] = useState("VES");
  const [to, setTo] = useState("USD");
  const [people, setPeople] = useState(2);

  const converted = convert(amount, from, to);
  const quickTargets = ["USD", "CLP", "VES"].filter(c => c !== from);

  // Comparación lado a lado BCV vs USDT/P2P (expresado en USD cuando involucra VES)
  const bcvVes = Number(ratesBySource?.BCV?.VES || 0);
  const p2pVes = Number(ratesBySource?.P2P?.VES || 0);
  const numAmount = Number(amount || 0);
  const usdAtBcv = bcvVes > 0 && from === "VES" ? numAmount / bcvVes : null;
  const usdAtP2p = p2pVes > 0 && from === "VES" ? numAmount / p2pVes : null;
  const gapPct = bcvVes > 0 && p2pVes > 0 ? (((p2pVes - bcvVes) / bcvVes) * 100).toFixed(1) : null;

  const perPersonOrig = people > 0 ? numAmount / people : numAmount;
  const perPersonTarget = converted !== null && people > 0 ? converted / people : null;

  return (
    <div className="columns">
      <section className="panel">
        <div className="panelhead">
          <div>
            <h3>Conversor rápido</h3>
            <p>Escribe un monto y mira su valor al instante.</p>
          </div>
          <button type="button" className="secondary" onClick={onRefreshRates} disabled={loadingRates}>
            <RefreshCw size={14} />
            <span>{loadingRates ? "Actualizando..." : "Actualizar"}</span>
          </button>
        </div>

        <label>1. ELIGE LA TASA DE REFERENCIA</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6px", marginBottom: "14px" }}>
          {RATE_SOURCES.map(src => (
            <button
              key={src.id}
              type="button"
              className={activeSource === src.id ? "primary" : "secondary"}
              onClick={() => onSelectSource(src.id)}
              style={{ padding: "8px 6px", fontSize: "11px" }}
            >
              {src.label}
            </button>
          ))}
        </div>

        <label>2. MONTO Y MONEDA DE ORIGEN</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 105px", gap: "8px", marginBottom: "10px" }}>
          <input
            className="text"
            style={{ margin: 0, height: "48px", font: "700 18px Manrope" }}
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="4000"
          />
          <select
            className="text"
            style={{ margin: 0, height: "48px", fontWeight: 700 }}
            value={from}
            onChange={e => setFrom(e.target.value)}
          >
            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <button
          type="button"
          className="secondary"
          style={{ width: "100%", marginBottom: "14px" }}
          onClick={() => { setFrom(to); setTo(from); }}
        >
          <ArrowLeftRight size={15} /> Invertir ({from} ↔ {to})
        </button>

        <label>3. EQUIVALENTE EN {to}</label>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 105px",
            gap: "8px",
            alignItems: "center",
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            borderRadius: "10px",
            padding: "8px 10px"
          }}
        >
          <strong style={{ font: "800 20px Manrope", color: "#1e3a8a", overflow: "hidden", textOverflow: "ellipsis" }}>
            {converted === null ? "Sin tasa" : money(converted, to)}
          </strong>
          <select
            className="text"
            style={{ margin: 0, height: "40px", fontWeight: 700, background: "#fff" }}
            value={to}
            onChange={e => setTo(e.target.value)}
          >
            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "12px" }}>
          {quickTargets.map(target => {
            const val = convert(amount, from, target);
            return (
              <div key={target} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "10px" }}>
                <small style={{ color: "#64748b", fontSize: "10px", fontWeight: 700 }}>EN {target}</small>
                <div style={{ font: "800 15px Manrope", color: "#0f172a", marginTop: "3px" }}>
                  {val === null ? "Pendiente" : money(val, target)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparador lado a lado BCV vs USDT/P2P */}
        {from === "VES" && (usdAtBcv !== null || usdAtP2p !== null) && (
          <div style={{ marginTop: "14px", background: "#f8faff", border: "1px solid #dbeafe", borderRadius: "12px", padding: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", fontWeight: 700, color: "#1e40af" }}>
                <Scale size={14} /> COMPARADOR BCV vs. USDT/P2P
              </span>
              {gapPct !== null && (
                <span style={{ fontSize: "10px", fontWeight: 700, background: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: "999px" }}>
                  Brecha {gapPct}%
                </span>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div style={{ background: "#fff", padding: "8px 10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <small style={{ fontSize: "10px", color: "#64748b", display: "block" }}>A tasa BCV ({bcvVes || "—"})</small>
                <b style={{ font: "800 14px Manrope", color: "#0f172a" }}>{usdAtBcv !== null ? money(usdAtBcv, "USD") : "Pendiente"}</b>
              </div>
              <div style={{ background: "#fff", padding: "8px 10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <small style={{ fontSize: "10px", color: "#64748b", display: "block" }}>A tasa P2P ({p2pVes || "—"})</small>
                <b style={{ font: "800 14px Manrope", color: "#0f172a" }}>{usdAtP2p !== null ? money(usdAtP2p, "USD") : "Pendiente"}</b>
              </div>
            </div>
          </div>
        )}

        {/* Dividir cuenta entre amigos */}
        <div style={{ marginTop: "14px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "12px", padding: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", fontWeight: 700, color: "#166534" }}>
              <Users size={14} /> DIVIDIR ENTRE AMIGOS
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button type="button" className="secondary" style={{ padding: "4px 10px" }} onClick={() => setPeople(p => Math.max(1, p - 1))}>-</button>
              <b style={{ fontSize: "12px", minWidth: "65px", textAlign: "center" }}>{people} {people === 1 ? "persona" : "personas"}</b>
              <button type="button" className="secondary" style={{ padding: "4px 10px" }} onClick={() => setPeople(p => p + 1)}>+</button>
            </div>
          </div>
          <div style={{ marginTop: "8px", fontSize: "12px", color: "#14532d" }}>
            Cada uno pone: <b>{money(perPersonOrig, from)}</b>
            {perPersonTarget !== null && ` (≈ ${money(perPersonTarget, to)})`}
          </div>
        </div>

        {converted !== null && (
          <p className="muted" style={{ marginTop: "10px" }}>
            Fuente: {currentMeta[to]?.source || currentMeta[from]?.source} · {formatDateTime(currentMeta[to]?.updatedAt || currentMeta[from]?.updatedAt)}
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panelhead">
          <div>
            <h3>Tasas del día (1 USD)</h3>
            <p>Referencia activa: {RATE_SOURCES.find(s => s.id === activeSource)?.label}</p>
          </div>
        </div>
        {CURRENCIES.map(c => (
          <div className="rateLine" key={c}>
            <div>
              <b>{c}</b> <span>{NAMES[c]}</span>
              {ready(c) && (
                <small style={{ display: "flex", alignItems: "center", gap: "4px", color: "#64748b", fontSize: "11px", marginTop: "2px" }}>
                  <Clock size={11} /> {formatDateTime(currentMeta[c]?.updatedAt)}
                </small>
              )}
            </div>
            <em className={ready(c) ? "ok" : ""}>{ready(c) ? `${currentRates[c]}` : "Pendiente"}</em>
          </div>
        ))}
      </section>
    </div>
  );
}
