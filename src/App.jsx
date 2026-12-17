import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, ArrowLeftRight, Wallet, Target, Activity,
  Settings, Plus, Trash2, FileSpreadsheet, ShieldCheck,
  Check, X, Menu, AlertTriangle, Clock
} from "lucide-react";
import {
  AreaChart, Area, ResponsiveContainer, CartesianGrid,
  XAxis, YAxis, Tooltip
} from "recharts";
import WorkspacesBar from "./components/WorkspacesBar";
import QuickConverter from "./components/QuickConverter";
import CategoryBreakdown from "./components/CategoryBreakdown";
import { fetchVerifiedRates } from "./utils/ratesProvider";
import { downloadExcelReport, buildWhatsAppSummary } from "./utils/exportAndShare";

const CURRENCIES = ["VES", "USD", "CLP", "COP", "EUR", "BRL", "ARS", "PEN"];

const NAMES = {
  VES: "Bolívar", USD: "Dólar estadounidense", CLP: "Peso chileno",
  COP: "Peso colombiano", EUR: "Euro", BRL: "Real brasileño",
  ARS: "Peso argentino", PEN: "Sol peruano"
};

const CATEGORIES = [
  "Alimentación", "Transporte", "Alojamiento",
  "Compras", "Salud", "Entretenimiento", "Servicios", "Otros"
];

const RATE_SOURCES = [
  { id: "BCV", label: "BCV (Oficial)", desc: "Banco Central de Venezuela" },
  { id: "P2P", label: "USDT / P2P", desc: "Referencia mercado P2P / cripto" },
  { id: "BANK", label: "Referencia Bancaria", desc: "Tasa de banco o tarjeta" }
];

const DEFAULT_WORKSPACES = [
  { id: "ws-viaje", name: "Viaje a Venezuela", type: "Viaje", amount: 1000, currency: "USD" },
  { id: "ws-personal", name: "Finanzas personales", type: "Cotidiano", amount: 800000, currency: "CLP" }
];

const INITIAL_RATES = Object.fromEntries(CURRENCIES.map(c => [c, c === "USD" ? 1 : ""]));
const INITIAL_META = Object.fromEntries(
  CURRENCIES.map(c => [c, { source: c === "USD" ? "Base USD" : "Pendiente", updatedAt: c === "USD" ? "Moneda base" : "" }])
);

const read = (key, fallback) => {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
};

const money = (n, c) =>
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(Number(n || 0)) + " " + c;

const formatDateTime = iso => {
  if (!iso || iso === "Moneda base") return iso || "Sin fecha";
  try {
    return new Date(iso).toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
};
export default function App() {
  const [page, setPage] = useState("Conversor");
  const [activeSource, setActiveSource] = useState(() => read("fp5-active-source", "BCV"));
  const [ratesBySource, setRatesBySource] = useState(() =>
    read("fp5-rates-by-source", { BCV: { ...INITIAL_RATES }, P2P: { ...INITIAL_RATES }, BANK: { ...INITIAL_RATES } })
  );
  const [metaBySource, setMetaBySource] = useState(() =>
    read("fp5-meta-by-source", { BCV: { ...INITIAL_META }, P2P: { ...INITIAL_META }, BANK: { ...INITIAL_META } })
  );

  const [workspaces, setWorkspaces] = useState(() => read("fp5-workspaces", DEFAULT_WORKSPACES));
  const [activeWsId, setActiveWsId] = useState(() => read("fp5-active-ws", "ws-viaje"));
  const [expenses, setExpenses] = useState(() => read("fp5-expenses", []));
  const [filterCat, setFilterCat] = useState("Todas");
  const [searchTerm, setSearchTerm] = useState("");
  const [modal, setModal] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [message, setMessage] = useState("");
  const [loadingRates, setLoadingRates] = useState(false);

  const notify = text => {
    setMessage(text);
    setTimeout(() => setMessage(""), 2800);
  };

  const syncSourceRates = async (sourceId, silent = false) => {
    setLoadingRates(true);
    const updates = await fetchVerifiedRates(sourceId);
    const codes = Object.keys(updates);
    if (codes.length > 0) {
      setRatesBySource(prev => {
        const nextRates = { ...prev[sourceId] };
        codes.forEach(c => { nextRates[c] = updates[c].rate; });
        return { ...prev, [sourceId]: nextRates };
      });
      setMetaBySource(prev => {
        const nextMeta = { ...prev[sourceId] };
        codes.forEach(c => { nextMeta[c] = { source: updates[c].source, updatedAt: updates[c].updatedAt }; });
        return { ...prev, [sourceId]: nextMeta };
      });
      if (!silent) notify(`Tasas actualizadas (${sourceId})`);
    } else if (!silent) {
      notify("No se pudieron actualizar las tasas ahora");
    }
    setLoadingRates(false);
  };

  const handleRefreshRates = () => syncSourceRates(activeSource, false);

  useEffect(() => {
    syncSourceRates("BCV", true);
    syncSourceRates("P2P", true);
  }, []);

  useEffect(() => localStorage.setItem("fp5-active-source", JSON.stringify(activeSource)), [activeSource]);
  useEffect(() => localStorage.setItem("fp5-rates-by-source", JSON.stringify(ratesBySource)), [ratesBySource]);
  useEffect(() => localStorage.setItem("fp5-meta-by-source", JSON.stringify(metaBySource)), [metaBySource]);
  useEffect(() => localStorage.setItem("fp5-workspaces", JSON.stringify(workspaces)), [workspaces]);
  useEffect(() => localStorage.setItem("fp5-active-ws", JSON.stringify(activeWsId)), [activeWsId]);
  useEffect(() => localStorage.setItem("fp5-expenses", JSON.stringify(expenses)), [expenses]);

  const activeWs = workspaces.find(w => w.id === activeWsId) || workspaces[0];
  const wsExpenses = useMemo(
    () => expenses.filter(e => (e.workspaceId || "ws-viaje") === activeWs.id),
    [expenses, activeWs.id]
  );

  const filteredExpenses = useMemo(
    () =>
      wsExpenses.filter(e => {
        const matchCat = filterCat === "Todas" || e.category === filterCat;
        const matchText = e.description.toLowerCase().includes(searchTerm.toLowerCase());
        return matchCat && matchText;
      }),
    [wsExpenses, filterCat, searchTerm]
  );

  const currentRates = ratesBySource[activeSource] || INITIAL_RATES;
  const currentMeta = metaBySource[activeSource] || INITIAL_META;
  const ready = c => c === "USD" || Number(currentRates[c]) > 0;

  const convert = (n, a, b) => {
    if (!ready(a) || !ready(b)) return null;
    const rateA = a === "USD" ? 1 : Number(currentRates[a]);
    const rateB = b === "USD" ? 1 : Number(currentRates[b]);
    return (Number(n) / rateA) * rateB;
  };
  const missingCurrencies = useMemo(() => {
    const missing = new Set();
    if (!ready(activeWs.currency)) missing.add(activeWs.currency);
    wsExpenses.forEach(e => { if (!ready(e.currency)) missing.add(e.currency); });
    return Array.from(missing);
  }, [wsExpenses, activeWs.currency, currentRates]);

  const { spent, uncountedExpenses } = useMemo(() => {
    let total = 0, skipped = 0;
    wsExpenses.forEach(e => {
      const val = convert(e.amount, e.currency, activeWs.currency);
      if (val === null) skipped += 1;
      else total += val;
    });
    return { spent: total, uncountedExpenses: skipped };
  }, [wsExpenses, activeWs.currency, currentRates]);

  const remaining = Number(activeWs.amount) - spent;
  const activeSourceObj = RATE_SOURCES.find(s => s.id === activeSource) || RATE_SOURCES[0];

  const chart = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString("es-CL", { month: "short" }).replace(".", "");
      months.push({
        year: d.getFullYear(),
        monthIdx: d.getMonth(),
        month: `${label.charAt(0).toUpperCase() + label.slice(1)} ${String(d.getFullYear()).slice(-2)}`,
        total: 0
      });
    }
    wsExpenses.forEach(e => {
      const expDate = new Date(e.date + "T12:00:00");
      if (Number.isNaN(expDate.getTime())) return;
      const convertedVal = convert(e.amount, e.currency, activeWs.currency);
      if (convertedVal === null) return;
      const bucket = months.find(m => m.year === expDate.getFullYear() && m.monthIdx === expDate.getMonth());
      if (bucket) bucket.total = Number((bucket.total + convertedVal).toFixed(2));
    });
    return months;
  }, [wsExpenses, activeWs.currency, currentRates]);

  const updateActiveWs = patch =>
    setWorkspaces(prev => prev.map(w => (w.id === activeWs.id ? { ...w, ...patch } : w)));

  const createWorkspace = newWs => {
    setWorkspaces(prev => [...prev, newWs]);
    setActiveWsId(newWs.id);
    notify(`Espacio "${newWs.name}" creado`);
  };

  const updateRate = (currency, value) => {
    setRatesBySource(prev => ({ ...prev, [activeSource]: { ...prev[activeSource], [currency]: value } }));
    setMetaBySource(prev => ({
      ...prev,
      [activeSource]: { ...prev[activeSource], [currency]: { ...prev[activeSource]?.[currency], updatedAt: value ? new Date().toISOString() : "" } }
    }));
  };

  const updateMetaSource = (currency, sourceText) => {
    setMetaBySource(prev => ({
      ...prev,
      [activeSource]: { ...prev[activeSource], [currency]: { ...prev[activeSource]?.[currency], source: sourceText, updatedAt: new Date().toISOString() } }
    }));
  };

  const addExpense = item => {
    setExpenses(current => [{ ...item, id: Date.now(), workspaceId: activeWs.id }, ...current]);
    setModal(false);
    notify("Gasto guardado en " + activeWs.name);
  };

  const removeExpense = id => setExpenses(current => current.filter(e => e.id !== id));

  const handleShareWhatsApp = async () => {
    const text = buildWhatsAppSummary({
      workspace: activeWs, expenses: wsExpenses, spent, remaining, activeLabel: activeSourceObj.label, convert
    });
    try {
      await navigator.clipboard.writeText(text);
      notify("Resumen copiado listo para pegar en WhatsApp");
    } catch {
      alert(text);
    }
  };

  const clearFinanceProData = () => {
    if (!confirm("¿Borrar todos los datos locales de FinancePro 5.0?")) return;
    Object.keys(localStorage).filter(k => k.startsWith("fp5-")).forEach(k => localStorage.removeItem(k));
    location.reload();
  };

  const navigation = [
    ["Resumen", LayoutDashboard], ["Conversor", ArrowLeftRight], ["Gastos", Wallet],
    ["Presupuesto", Target], ["Tasas", Activity], ["Configuración", Settings]
  ];
  return (
    <div className="shell">
      <aside className={mobile ? "side open" : "side"}>
        <div className="brand">
          <span className="logo">FP</span>
          <div><b>FinancePro</b><small>PERSONAL FINANCE 5.0</small></div>
          <button className="mobileX" onClick={() => setMobile(false)}><X /></button>
        </div>
        <div className="space">● <span>{activeWs.name}</span></div>
        <small className="cap">GENERAL</small>
        {navigation.map(([name, Icon]) => (
          <button key={name} onClick={() => { setPage(name); setMobile(false); }} className={page === name ? "nav sel" : "nav"}>
            <Icon size={18} />{name}
          </button>
        ))}
        <div className="sidefoot">
          <ShieldCheck /><b>Tus datos bajo tu control</b>
          <p>Se guarda localmente en este navegador sin exigir cuenta.</p>
        </div>
      </aside>

      <main>
        <header>
          <button className="hamb" onClick={() => setMobile(true)}><Menu /></button>
          <span>{activeWs.name} / {page}</span>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <select value={activeSource} onChange={e => setActiveSource(e.target.value)} style={{ padding: "4px 10px", borderRadius: "999px", border: "1px solid #d5dceb", background: "#fff", fontSize: "12px", fontWeight: 600 }}>
              {RATE_SOURCES.map(src => <option key={src.id} value={src.id}>Tasa: {src.label}</option>)}
            </select>
            <label className="local">● Modo local</label>
          </div>
        </header>

        <div className="content">
          {message && <div className="toast"><Check size={15} /> {message}</div>}

          <WorkspacesBar
            workspaces={workspaces}
            activeId={activeWs.id}
            onSelect={setActiveWsId}
            onCreate={createWorkspace}
            onShareWhatsApp={handleShareWhatsApp}
          />

          {missingCurrencies.length > 0 && (
            <div className="warning" style={{ background: "#fff8eb", border: "1px solid #f5d08a", color: "#8a5300", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertTriangle size={18} />
                <span><b>Tasas pendientes ({activeSourceObj.label}):</b> faltan {missingCurrencies.join(", ")}.</span>
              </div>
              <button className="secondary" onClick={() => setPage("Tasas")}>Configurar tasas →</button>
            </div>
          )}

          <div className="heading">
            <div>
              <small>{activeWs.type.toUpperCase()} · {activeSourceObj.label.toUpperCase()}</small>
              <h1>{page === "Resumen" ? activeWs.name : page}</h1>
              <p>Control multidivisa para tus viajes y finanzas cotidianas.</p>
            </div>
            <span>{new Date().toLocaleDateString("es-CL", { dateStyle: "long" })}</span>
          </div>

          {page === "Resumen" && <>
            <section className="hero">
              <div><small>VISTA GENERAL</small><h2>Tu dinero, en perspectiva.</h2><p>Visión clara de {activeWs.name}.</p></div>
              <button className="primary" onClick={() => setModal(true)}><Plus size={16} /> Registrar gasto</button>
            </section>
            <div className="stats">
              <Stat title="Presupuesto definido" value={money(activeWs.amount, activeWs.currency)} note={activeWs.type} />
              <Stat title="Gastos contabilizados" value={money(spent, activeWs.currency)} note={uncountedExpenses > 0 ? `${wsExpenses.length - uncountedExpenses} de ${wsExpenses.length} mov.` : `${wsExpenses.length} movimientos`} />
              <Stat title="Saldo disponible" value={money(remaining, activeWs.currency)} note={`Ref: ${activeSourceObj.label}`} />
            </div>
            <div className="columns">
              <section className="panel">
                <Head title={`Actividad (${activeWs.currency})`} sub={`Últimos 6 meses en ${activeSourceObj.label}`} />
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chart}>
                      <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6689f5" stopOpacity=".3" /><stop offset="100%" stopColor="#6689f5" stopOpacity="0" /></linearGradient></defs>
                      <CartesianGrid stroke="#edf0f5" vertical={false} />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip formatter={v => [money(v, activeWs.currency), "Total"]} />
                      <Area dataKey="total" stroke="#6689f5" fill="url(#fill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <section className="panel">
                <Head title="Estado del presupuesto" sub={activeWs.name} />
                <h2 className="big">{money(activeWs.amount, activeWs.currency)}</h2>
                <div className="bar"><i style={{ width: Math.min(100, Math.max(0, spent / Math.max(1, activeWs.amount) * 100)) + "%" }} /></div>
                <p className="muted">Utilizado: {Math.round(spent / Math.max(1, activeWs.amount) * 100)}%</p>
                <p className="muted">Disponible: <b>{money(remaining, activeWs.currency)}</b></p>
                <button className="link" onClick={() => setPage("Presupuesto")}>Editar presupuesto →</button>
              </section>
            </div>
            <CategoryBreakdown expenses={wsExpenses} budgetCurrency={activeWs.currency} convert={convert} />
            <section className="panel">
              <Head title="Movimientos recientes" sub="Tus últimos gastos en este espacio" />
              <ExpenseTable items={wsExpenses.slice(0, 5)} del={removeExpense} budgetCurrency={activeWs.currency} convert={convert} />
            </section>
          </>}

          {page === "Conversor" && (
            <QuickConverter
              activeSource={activeSource}
              onSelectSource={setActiveSource}
              ratesBySource={ratesBySource}
              currentRates={currentRates}
              currentMeta={currentMeta}
              ready={ready}
              convert={convert}
              onRefreshRates={handleRefreshRates}
              loadingRates={loadingRates}
              formatDateTime={formatDateTime}
            />
          )}

{page === "Gastos" && <section className="panel">
            <div className="panelhead">
              <Head title={`Movimientos de ${activeWs.name}`} sub={`${filteredExpenses.length} de ${wsExpenses.length} gastos`} />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button className="secondary" onClick={() => { downloadExcelReport({ workspace: activeWs, expenses: filteredExpenses, spent, remaining, activeLabel: activeSourceObj.label, convert }); notify("Hoja de cálculo (.xls) descargada"); }} disabled={!filteredExpenses.length}>
                  <FileSpreadsheet size={15} /> Excel (.xls)
                </button>
                <button className="primary" onClick={() => setModal(true)}><Plus size={15} /> Nuevo gasto</button>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
              <input className="text" style={{ flex: 1, minWidth: "180px", margin: 0 }} placeholder="Buscar gasto..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              <select className="text" style={{ width: "auto", margin: 0 }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                <option value="Todas">Todas las categorías</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <ExpenseTable items={filteredExpenses} del={removeExpense} budgetCurrency={activeWs.currency} convert={convert} />
          </section>}

          {page === "Presupuesto" && <div className="columns">
            <section className="panel">
              <Head title="Configurar espacio activo" sub="Personaliza el nombre, monto y moneda base." />
              <label>NOMBRE</label>
              <input className="text" value={activeWs.name} onChange={e => updateActiveWs({ name: e.target.value })} />
              <label>TIPO</label>
              <select className="text" value={activeWs.type} onChange={e => updateActiveWs({ type: e.target.value })}>
                <option value="Viaje">Viaje</option>
                <option value="Cotidiano">Finanzas personales</option>
              </select>
              <label>MONTO TOTAL</label>
              <input className="text" type="number" value={activeWs.amount} onChange={e => updateActiveWs({ amount: Number(e.target.value) })} />
              <label>MONEDA BASE</label>
              <select className="text" value={activeWs.currency} onChange={e => updateActiveWs({ currency: e.target.value })}>
                {CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </section>
            <section className="panel dark">
              <small>SALDO DISPONIBLE ({activeSourceObj.label})</small>
              <h2>{money(remaining, activeWs.currency)}</h2>
              <p>Presupuesto: {money(activeWs.amount, activeWs.currency)}</p>
              <p>Gastos: {money(spent, activeWs.currency)}</p>
            </section>
          </div>}

          {page === "Tasas" && <section className="panel">
            <Head title="Fuentes y tasas de cambio" sub="Gestiona BCV, USDT/P2P y referencias bancarias por separado (unidades por 1 USD)." />
            <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
              {RATE_SOURCES.map(src => (
                <button key={src.id} type="button" className={activeSource === src.id ? "primary" : "secondary"} onClick={() => setActiveSource(src.id)}>{src.label}</button>
              ))}
            </div>
            {CURRENCIES.map(c => (
              <div className="rateEdit" key={c}>
                <div>
                  <b>{c}<small>{NAMES[c]}</small></b>
                  <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#6b768c", marginTop: "4px" }}>
                    <Clock size={12} /> {formatDateTime(currentMeta[c]?.updatedAt)}
                  </span>
                </div>
                <label>TASA POR 1 USD<input type="number" min="0" step="any" disabled={c === "USD"} placeholder={c === "USD" ? "1" : "Ingresa tasa"} value={currentRates[c] ?? ""} onChange={e => updateRate(c, e.target.value)} /></label>
                <label>FUENTE / DETALLE<input disabled={c === "USD"} value={currentMeta[c]?.source || ""} placeholder={`Ej. ${activeSourceObj.label}`} onChange={e => updateMetaSource(c, e.target.value)} /></label>
              </div>
            ))}
          </section>}

          {page === "Configuración" && <section className="panel">
            <Head title="Configuración general" sub="Privacidad y almacenamiento local" />
            <div className="warning"><ShieldCheck /> Los datos se guardan localmente en este navegador sin exigir cuenta.</div>
            <button className="danger" onClick={clearFinanceProData}><Trash2 size={15} /> Borrar datos de FinancePro</button>
          </section>}
        </div>

        <footer>FinancePro 5.0 <span>Finanzas personales y viajes multidivisa</span><span>Fase 4 · Tasas en vivo y viajes</span></footer>
      </main>

      {modal && <ExpenseModal close={() => setModal(false)} save={addExpense} defaultCurrency={activeWs.currency} />}
    </div>
  );
}

function Head({ title, sub }) {
  return <div className="panelhead"><div><h3>{title}</h3><p>{sub}</p></div></div>;
}

function Stat({ title, value, note }) {
  return <section className="panel stat"><span>{title}</span><h2>{value}</h2><small>{note}</small></section>;
}

function ExpenseTable({ items, del, budgetCurrency, convert }) {
  return items.length ? (
    <div className="tablewrap">
      <table>
        <thead><tr><th>DESCRIPCIÓN</th><th>CATEGORÍA</th><th>FECHA</th><th>ORIGINAL</th><th>EN {budgetCurrency}</th><th></th></tr></thead>
        <tbody>
          {items.map(e => {
            const eq = convert(e.amount, e.currency, budgetCurrency);
            return (
              <tr key={e.id}>
                <td>{e.description}</td><td>{e.category}</td><td>{e.date}</td>
                <td>{money(e.amount, e.currency)}</td>
                <td>{eq === null ? <span style={{ color: "#b45309", fontSize: "12px", fontWeight: 600 }}>Tasa pendiente</span> : money(eq, budgetCurrency)}</td>
                <td><button className="trash" onClick={() => del(e.id)}><Trash2 size={15} /></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : <div className="empty"><Wallet size={25} /><b>Aún no tienes movimientos</b><p>Registra un gasto para comenzar.</p></div>;
}

function ExpenseModal({ close, save, defaultCurrency }) {
  const [form, setForm] = useState({ description: "", amount: "", currency: defaultCurrency || "USD", category: "Alimentación", date: new Date().toISOString().slice(0, 10) });
  const [error, setError] = useState("");
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && close()}>
      <form className="modal" onSubmit={e => { e.preventDefault(); if (!form.description.trim() || Number(form.amount) <= 0) { setError("Completa la descripción y un importe mayor que cero."); return; } save(form); }}>
        <button type="button" className="x" onClick={close}><X /></button>
        <h2>Registrar gasto</h2><p>Agrega un movimiento a este espacio.</p>
        <label>DESCRIPCIÓN<input className="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Ej. Supermercado o traslado" /></label>
        <div className="two">
          <label>IMPORTE<input className="text" type="number" min="0" step="any" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>
          <label>MONEDA<select className="text" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div className="two">
          <label>CATEGORÍA<select className="text" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>FECHA<input className="text" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="primary">Guardar gasto</button>
      </form>
    </div>
  );
}
