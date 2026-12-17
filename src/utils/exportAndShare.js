const escapeHtml = str =>
  String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const fmt = (n, c) =>
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(Number(n || 0)) + " " + c;

export function downloadExcelReport({ workspace, expenses, spent, remaining, activeLabel, convert }) {
  const rowsHtml = expenses
    .map(e => {
      const eq = convert(e.amount, e.currency, workspace.currency);
      return `
        <tr>
          <td>${escapeHtml(e.date)}</td>
          <td>${escapeHtml(e.description)}</td>
          <td>${escapeHtml(e.category)}</td>
          <td>${escapeHtml(e.currency)}</td>
          <td style="text-align:right;">${Number(e.amount).toFixed(2)}</td>
          <td style="text-align:right;">${eq === null ? "Tasa pendiente" : eq.toFixed(2)}</td>
          <td>${escapeHtml(activeLabel)}</td>
        </tr>
      `;
    })
    .join("");

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://w3.org">
    <head>
      <meta charset="UTF-8" />
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
      <x:Name>${escapeHtml(workspace.name)}</x:Name>
      <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
      </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    </head>
    <body>
      <table>
        <tr><th colspan="7" style="font-size:15px;text-align:left;">FinancePro 5.0 - ${escapeHtml(workspace.name)} (${escapeHtml(workspace.type)})</th></tr>
        <tr><td colspan="7">Presupuesto: ${Number(workspace.amount).toFixed(2)} ${escapeHtml(workspace.currency)} | Gastado: ${spent.toFixed(2)} ${escapeHtml(workspace.currency)} | Disponible: ${remaining.toFixed(2)} ${escapeHtml(workspace.currency)}</td></tr>
        <tr></tr>
        <tr style="background:#1e293b;color:#ffffff;font-weight:bold;">
          <th>Fecha</th>
          <th>Descripción</th>
          <th>Categoría</th>
          <th>Moneda Original</th>
          <th>Importe Original</th>
          <th>Equivalente (${escapeHtml(workspace.currency)})</th>
          <th>Referencia Tasa</th>
        </tr>
        ${rowsHtml}
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `financepro-${workspace.name.toLowerCase().replaceAll(" ", "-")}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildWhatsAppSummary({ workspace, expenses, spent, remaining, activeLabel, convert }) {
  const recent = expenses
    .slice(0, 6)
    .map(e => {
      const eq = convert(e.amount, e.currency, workspace.currency);
      const eqText = eq === null ? "(tasa pendiente)" : `≈ ${fmt(eq, workspace.currency)}`;
      return `• ${e.description} (${e.category}): ${fmt(e.amount, e.currency)} ${eqText}`;
    })
    .join("\n");

  return [
    `*FinancePro 5.0 — ${workspace.name}*`,
    `Tipo: ${workspace.type} | Tasa: ${activeLabel}`,
    ``,
    `💰 *Presupuesto:* ${fmt(workspace.amount, workspace.currency)}`,
    `💸 *Gastado:* ${fmt(spent, workspace.currency)}`,
    `✅ *Disponible:* ${fmt(remaining, workspace.currency)}`,
    ``,
    expenses.length ? `*Últimos movimientos (${expenses.length} en total):*\n${recent}` : `_Sin movimientos registrados aún._`
  ].join("\n");
}
