import React, { useMemo } from "react";
import { PieChart } from "lucide-react";

const COLORS = [
  "#4f6ef7", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#06b6d4", "#ec4899", "#64748b"
];

const money = (n, c) =>
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(Number(n || 0)) + " " + c;

export default function CategoryBreakdown({ expenses, budgetCurrency, convert }) {
  const breakdown = useMemo(() => {
    const totals = {};
    let grandTotal = 0;

    expenses.forEach(e => {
      const val = convert(e.amount, e.currency, budgetCurrency);
      if (val === null) return;
      totals[e.category] = (totals[e.category] || 0) + val;
      grandTotal += val;
    });

    return Object.entries(totals)
      .map(([category, amount], idx) => ({
        category,
        amount,
        pct: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
        color: COLORS[idx % COLORS.length]
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, budgetCurrency, convert]);

  return (
    <section className="panel">
      <div className="panelhead">
        <div>
          <h3>Gastos por categoría ({budgetCurrency})</h3>
          <p>Distribución de tu presupuesto según los movimientos convertidos</p>
        </div>
        <PieChart size={18} style={{ color: "#64748b" }} />
      </div>

      {!breakdown.length ? (
        <p className="muted">Registra gastos con tasa configurada para ver el desglose por categoría.</p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {breakdown.map(item => (
            <div key={item.category}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "5px" }}>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{item.category}</span>
                <span style={{ color: "#475569" }}>
                  <b>{money(item.amount, budgetCurrency)}</b> ({item.pct}%)
                </span>
              </div>
              <div className="bar" style={{ marginBottom: 0 }}>
                <i style={{ width: `${item.pct}%`, background: item.color }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
