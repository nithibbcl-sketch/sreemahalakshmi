import { getStoredPrintPrefs } from "@/app/components/PrintSettingsModal";
import { BRAND_ADDRESS, BRAND_EN, BRAND_PHONE_DISPLAY } from "@/lib/brand";
import { MEASUREMENT_FIELDS, type MeasurementOrder } from "@/lib/measurements";

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

const row = (label: string, value: unknown) =>
  value ? `<div class="row"><span>${esc(label)}</span><b>${esc(value)}</b></div>` : "";

const slipHtml = (r: MeasurementOrder, roll: number) => {
  const items = r.items
    .map((it, idx) => {
      const sizes = MEASUREMENT_FIELDS.map((f) => row(f.label, it.measurements?.[f.key])).join("");
      return `<hr>
<div class="item">${esc(it.item_name || `Item ${idx + 1}`)}</div>
${row("Qty", Number(it.qty) || 1)}${it.due_date ? row("Due Date", fmtDate(it.due_date)) : ""}
${row("Front Neck", it.front_neck_type)}${row("Back Neck", it.back_neck_type)}
${row("Sleeve Type", it.sleeve_type)}${row("Sleeve Len", it.sleeve_length)}
${sizes ? `<hr><div class="c head">MEASUREMENTS (cm)</div>${sizes}` : ""}
${it.remarks?.length ? `<hr><div class="head">REMARKS</div>${it.remarks.map((m, i) => `<div class="note">${i + 1}. ${esc(m)}</div>`).join("")}` : ""}`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Measurements ${esc(r.invoice_no)}</title><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:${roll}mm;padding:3mm ${roll === 58 ? 2 : 3}mm;font:500 ${roll === 58 ? 10 : 11.5}px/1.4 "Courier New",monospace;color:#000;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.c{text-align:center}
h1{font-size:1.25em;text-transform:uppercase}
.addr{font-size:.9em}
hr{border:0;border-top:1px dashed #000;margin:2mm 0}
.row{display:flex;justify-content:space-between;gap:2mm}
.row span:last-child{text-align:right;font-weight:700}
.head{font-weight:700;margin-bottom:1mm}
.item{font-weight:700;font-size:1.15em;margin-bottom:1mm}
.note{margin-top:1mm}
.sign{margin:11mm 4mm 0;border-top:1px solid #000;padding-top:1mm;font-weight:700;text-align:center}
.foot{margin-top:3mm;font-size:.85em}
</style></head><body>
<div class="c"><h1>${esc(BRAND_EN)}</h1>
${BRAND_ADDRESS ? `<div class="addr">${esc(BRAND_ADDRESS)}</div>` : ""}
${BRAND_PHONE_DISPLAY ? `<div class="addr">Ph: ${esc(BRAND_PHONE_DISPLAY)}</div>` : ""}</div>
<hr><div class="c head">MEASUREMENT SHEET</div>
${row("Bill", `#${r.invoice_no}`)}${row("Date", fmtDate(r.created_at))}${row("Customer", r.customer_name || "Guest")}${row("Phone", r.phone)}
${items}
<div class="sign">Authorized Signature</div>
<div class="c foot">Powered by Cenexa Systems © ${new Date().getFullYear()}</div>
</body></html>`;
};

/** Prints one record's measurements on the thermal roll (58 mm if that is the saved size, else 80 mm). */
export function printMeasurementSlip(record: MeasurementOrder) {
  const roll = getStoredPrintPrefs().size === "58" ? 58 : 80;
  const frame = document.createElement("iframe");
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${roll}mm;height:0;border:0`;
  document.body.appendChild(frame);
  const win = frame.contentWindow;
  if (!win) return frame.remove();
  win.document.open();
  win.document.write(slipHtml(record, roll));
  win.document.close();
  // Size the page to the slip so the printer does not feed a full blank sheet.
  const heightMm = Math.ceil((win.document.body.scrollHeight * 25.4) / 96) + 4;
  const page = win.document.createElement("style");
  page.textContent = `@page{size:${roll}mm ${heightMm}mm;margin:0}`;
  win.document.head.appendChild(page);
  win.onafterprint = () => frame.remove();
  win.focus();
  win.print();
}
