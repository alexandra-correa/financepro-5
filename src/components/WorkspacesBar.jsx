import React, { useState } from "react";
import { FolderPlus, Share2, Plane, Wallet, X } from "lucide-react";

const CURRENCIES = ["VES", "USD", "CLP", "COP", "EUR", "BRL", "ARS", "PEN"];

export default function WorkspacesBar({
  workspaces,
  activeId,
  onSelect,
  onCreate,
  onShareWhatsApp
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("Viaje");
  const [amount, setAmount] = useState("500");
  const [currency, setCurrency] = useState("USD");

  const handleCreate = e => {
    e.preventDefault();
    if (!name.trim() || Number(amount) <= 0) return;
    onCreate({
      id: "ws-" + Date.now(),
      name: name.trim(),
      type,
      amount: Number(amount),
      currency
    });
    setName("");
    setCreating(false);
  };

  return (
    <div style={{ marginBottom: "16px" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
          gap: "8px",
          background: "#ffffff",
          padding: "12px",
          borderRadius: "14px",
          border: "1px solid #e6ebf4"
        }}
      >
        {workspaces.map(ws => {
          const active = ws.id === activeId;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => onSelect(ws.id)}
              className={active ? "primary" : "secondary"}
              style={{ justifyContent: "flex-start", padding: "9px 12px" }}
            >
              {ws.type === "Viaje" ? <Plane size={14} /> : <Wallet size={14} />}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {ws.name}
              </span>
              <small style={{ opacity: 0.8, marginLeft: "auto" }}>{ws.currency}</small>
            </button>
          );
        })}

        <button
          type="button"
          className="secondary"
          onClick={() => setCreating(!creating)}
          style={{ justifyContent: "center", padding: "9px 12px" }}
        >
          {creating ? <X size={14} /> : <FolderPlus size={14} />}
          <span>{creating ? "Cancelar" : "Nuevo espacio"}</span>
        </button>

        <button
          type="button"
          className="secondary"
          onClick={onShareWhatsApp}
          style={{
            borderColor: "#25D366",
            color: "#15803d",
            fontWeight: 600,
            justifyContent: "center",
            padding: "9px 12px"
          }}
        >
          <Share2 size={14} />
          <span>Compartir resumen</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          style={{
            marginTop: "10px",
            background: "#f8faff",
            padding: "14px",
            borderRadius: "14px",
            border: "1px solid #d8e2f8",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "10px",
            alignItems: "end"
          }}
        >
          <label style={{ margin: 0 }}>
            NOMBRE DEL ESPACIO
            <input
              className="text"
              placeholder="Ej. Viaje Caracas"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>
          <label style={{ margin: 0 }}>
            TIPO
            <select className="text" value={type} onChange={e => setType(e.target.value)}>
              <option value="Viaje">Viaje</option>
              <option value="Cotidiano">Finanzas personales</option>
            </select>
          </label>
          <label style={{ margin: 0 }}>
            PRESUPUESTO
            <input
              className="text"
              type="number"
              min="1"
              value={amount}
              onChange={e => setAmount(e.target.value)}
            />
          </label>
          <label style={{ margin: 0 }}>
            MONEDA
            <select className="text" value={currency} onChange={e => setCurrency(e.target.value)}>
              {CURRENCIES.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="primary" style={{ height: "42px" }}>
            Crear espacio
          </button>
        </form>
      )}
    </div>
  );
}
