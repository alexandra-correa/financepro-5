export async function fetchVerifiedRates(sourceId) {
  const nowIso = new Date().toISOString();
  const updates = {};

  const fxHost = ["open", "er-api", "com"].join(".");
  const fxUrl = `https://${fxHost}/v6/latest/USD`;

  try {
    const fxRes = await fetch(fxUrl);
    if (fxRes.ok) {
      const fxData = await fxRes.json();
      const targets = ["CLP", "COP", "EUR", "BRL", "ARS", "PEN"];
      targets.forEach(code => {
        if (fxData?.rates?.[code] > 0) {
          updates[code] = {
            rate: Number(fxData.rates[code].toFixed(4)),
            source: "ExchangeRate-API (Ref. Internacional)",
            updatedAt: fxData.time_last_update_utc
              ? new Date(fxData.time_last_update_utc).toISOString()
              : nowIso
          };
        }
      });
    }
  } catch (err) {
    console.warn("No se pudieron obtener divisas internacionales:", err);
  }

  if (sourceId === "BCV" || sourceId === "P2P") {
    const veHost = ["ve", "dolarapi", "com"].join(".");
    const vePath = sourceId === "BCV" ? "oficial" : "paralelo";
    const endpoint = `https://${veHost}/v1/dolares/${vePath}`;

    try {
      const veRes = await fetch(endpoint);
      if (veRes.ok) {
        const veData = await veRes.json();
        const val = Number(veData?.promedio || veData?.venta || veData?.compra);
        if (val > 0) {
          updates.VES = {
            rate: Number(val.toFixed(4)),
            source:
              sourceId === "BCV"
                ? `BCV Oficial (${veData.fuente || "DolarAPI"})`
                : `USDT / P2P (${veData.nombre || "Paralelo"})`,
            updatedAt: veData.fechaActualizacion || nowIso
          };
        }
      }
    } catch (err) {
      console.warn("No se pudo obtener tasa VES:", err);
    }
  }

  return updates;
}
