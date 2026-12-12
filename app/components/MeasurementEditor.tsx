"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Plus, Trash2, Ruler, Loader2, UserCheck, Search } from "lucide-react";
import MeasurementModal from "./MeasurementModal";
import { createMeasurementOrder, findMeasurementCustomers, updateMeasurementOrder } from "@/app/pos/actions";
import {
  MEASUREMENT_FIELDS,
  emptyItemMeasurement,
  hasMeasurementData,
  isManualRef,
  newManualRef,
  unwrap,
  type CustomerMatch,
  type ItemMeasurement,
  type MeasurementLine,
  type MeasurementOrder,
} from "@/lib/measurements";
import { toast } from "@/lib/toast";

type Props = {
  /** Record to edit, or null to add a new measurement without a bill. */
  record: MeasurementOrder | null;
  onClose: () => void;
  onSaved: (r: MeasurementOrder) => void;
};

const label = "block text-[10px] font-black uppercase tracking-wider text-[#000000] mb-1";
const input =
  "w-full bg-white border border-black/10 focus:border-[#5A010B] rounded-lg px-3 py-2 text-xs font-semibold text-[#000000] focus:outline-none transition-colors";

const lineToMeasurement = (l: MeasurementLine): ItemMeasurement => ({
  due_date: l.due_date ?? null,
  front_neck_type: l.front_neck_type || "",
  back_neck_type: l.back_neck_type || "",
  sleeve_type: l.sleeve_type || "",
  sleeve_length: l.sleeve_length || "",
  measurements: { ...(l.measurements || {}) },
  remarks: [...(l.remarks || [])],
});

const blankLine = (): MeasurementLine => ({ ...emptyItemMeasurement(), item_name: "", price: 0, qty: 1 });

/** Add or edit one measurement record. Only the measurement row is written; bills are never changed. */
export default function MeasurementEditor({ record, onClose, onSaved }: Props) {
  const editing = Boolean(record);
  const fromBill = Boolean(record && !isManualRef(record.invoice_no));
  const [name, setName] = useState(record?.customer_name === "Guest" ? "" : record?.customer_name || "");
  const [phone, setPhone] = useState(record?.phone || "");
  const [address, setAddress] = useState(record?.address || "");
  const [lines, setLines] = useState<MeasurementLine[]>(record?.items.length ? record.items.map((l) => ({ ...l })) : [blankLine()]);
  const [measuring, setMeasuring] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [matches, setMatches] = useState<CustomerMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [linked, setLinked] = useState<string | null>(null);
  const searchSeq = useRef(0);

  // Look up existing customers (from saved bills) while typing a phone number or name.
  const lookup = (q: string) => {
    const seq = ++searchSeq.current;
    if (q.trim().length < 3) {
      setMatches([]);
      return;
    }
    setSearching(true);
    setTimeout(async () => {
      if (seq !== searchSeq.current) return;
      try {
        const found = unwrap(await findMeasurementCustomers(q));
        if (seq === searchSeq.current) setMatches(found);
      } catch {
        if (seq === searchSeq.current) setMatches([]);
      } finally {
        if (seq === searchSeq.current) setSearching(false);
      }
    }, 300);
  };

  useEffect(() => () => void searchSeq.current++, []);

  const pick = (c: CustomerMatch) => {
    setName(c.name);
    setPhone(c.phone);
    if (c.address) setAddress(c.address);
    setLinked(c.phone);
    setMatches([]);
  };

  const setLine = (i: number, patch: Partial<MeasurementLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const save = async () => {
    const digits = phone.replace(/\D/g, "");
    if (!name.trim() && !digits) return toast.error("Enter the customer's name or phone number.");
    if (digits && digits.length < 10) return toast.error("Enter a valid 10-digit phone number.");
    const items = lines
      .map((l) => ({ ...l, item_name: l.item_name.trim(), qty: Math.max(1, Number(l.qty) || 1), price: Math.max(0, Number(l.price) || 0) }))
      .filter((l) => l.item_name || hasMeasurementData(l));
    if (items.length === 0) return toast.error("Add at least one item with measurements.");
    if (items.some((l) => !l.item_name)) return toast.error("Give every item a name (e.g. Blouse).");

    setSaving(true);
    try {
      const saved = record
        ? unwrap(await updateMeasurementOrder(record.id, { customer_name: name, phone, address, items }))
        : unwrap(
            await createMeasurementOrder({
              invoice_no: newManualRef(),
              order_kind: "INVOICE",
              customer_name: name,
              phone,
              address,
              items,
            }),
          );
      toast.success(record ? "Measurements updated" : "Measurements saved");
      onSaved(saved);
    } catch (e) {
      toast.error((e as Error)?.message || "Failed to save measurements");
    } finally {
      setSaving(false);
    }
  };

  const active = measuring !== null ? lines[measuring] : null;

  return (
    <>
    <div className="fixed inset-0 z-[150] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={editing ? "Edit measurements" : "Add measurements"}
        className="bg-white w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-black/10 px-5 py-4 flex items-center justify-between z-10">
          <div>
            <h3 className="text-lg font-black text-[#000000] flex items-center gap-2">
              <Ruler className="w-5 h-5 text-[#5A010B]" /> {editing ? "Edit Measurements" : "Add Measurements"}
            </h3>
            {record && <p className="text-[11px] font-bold text-black/50 mt-0.5">{record.invoice_no}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Customer */}
          <div className="space-y-3">
            <div className="text-[11px] font-black uppercase tracking-wider text-[#5A010B]">Customer</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <label className={label}>Phone</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
                  <input
                    value={phone}
                    inputMode="tel"
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setLinked(null);
                      lookup(e.target.value);
                    }}
                    placeholder="Type to find an existing customer"
                    className={`${input} pl-8`}
                  />
                </div>
              </div>
              <div>
                <label className={label}>Name</label>
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setLinked(null);
                    if (!phone.trim()) lookup(e.target.value);
                  }}
                  placeholder="Customer name"
                  className={input}
                />
              </div>
            </div>
            {(searching || matches.length > 0) && (
              <div className="border border-black/10 rounded-xl overflow-hidden">
                {searching && matches.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] font-semibold text-black/50 flex items-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin" /> Looking for existing customers…
                  </div>
                ) : (
                  matches.map((c) => (
                    <button
                      key={c.phone}
                      onClick={() => pick(c)}
                      className="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-[#5A010B]/5 border-b last:border-b-0 border-black/5 cursor-pointer"
                    >
                      <span className="font-black">{c.name || "Unnamed"}</span>
                      <span className="text-black/50 ml-2">{c.phone}</span>
                      {c.address && <span className="text-black/40 ml-2 truncate">· {c.address}</span>}
                    </button>
                  ))
                )}
              </div>
            )}
            {linked && (
              <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" /> Existing customer selected
              </div>
            )}
            <div>
              <label className={label}>Address (optional)</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className={input} />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <div className="text-[11px] font-black uppercase tracking-wider text-[#5A010B]">Items</div>
            {fromBill && (
              <p className="text-[11px] font-semibold text-black/50">
                Items come from the bill. You can change the measurements here; the bill itself is not changed.
              </p>
            )}
            {lines.map((l, i) => {
              const filled = MEASUREMENT_FIELDS.filter((f) => l.measurements?.[f.key]).length;
              const has = hasMeasurementData(l);
              return (
                <div key={i} className="border border-black/10 rounded-xl p-3 space-y-2">
                  <div className="grid grid-cols-[1fr_64px_88px_auto] gap-2 items-end">
                    <div>
                      <label className={label}>Item</label>
                      <input
                        value={l.item_name}
                        onChange={(e) => setLine(i, { item_name: e.target.value })}
                        placeholder="e.g. Blouse"
                        disabled={fromBill}
                        className={`${input} disabled:bg-black/5`}
                      />
                    </div>
                    <div>
                      <label className={label}>Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={l.qty}
                        onChange={(e) => setLine(i, { qty: Number(e.target.value) })}
                        disabled={fromBill}
                        className={`${input} disabled:bg-black/5`}
                      />
                    </div>
                    <div>
                      <label className={label}>Price ₹</label>
                      <input
                        type="number"
                        min={0}
                        value={l.price}
                        onChange={(e) => setLine(i, { price: Number(e.target.value) })}
                        disabled={fromBill}
                        className={`${input} disabled:bg-black/5`}
                      />
                    </div>
                    {!fromBill && lines.length > 1 ? (
                      <button
                        onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                        className="p-2 rounded-lg border border-black/10 hover:bg-black/5 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-black/50">
                      {has
                        ? [l.front_neck_type && `Neck: ${l.front_neck_type}`, filled ? `${filled} measurement${filled === 1 ? "" : "s"}` : ""]
                            .filter(Boolean)
                            .join(" · ") || "Details added"
                        : "No measurements yet"}
                    </span>
                    <button
                      onClick={() => setMeasuring(i)}
                      className="text-[10px] font-black uppercase tracking-wider bg-[#5A010B] text-white px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer hover:bg-[#3F0008]"
                    >
                      <Ruler className="w-3.5 h-3.5" /> {has ? "Edit Measurements" : "Add Measurements"}
                    </button>
                  </div>
                </div>
              );
            })}
            {!fromBill && (
              <button
                onClick={() => setLines((ls) => [...ls, blankLine()])}
                className="text-[10px] font-black uppercase tracking-wider border border-dashed border-[#5A010B]/40 text-[#5A010B] w-full py-2.5 rounded-xl flex items-center justify-center gap-1.5 hover:bg-[#5A010B]/5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-black/10 px-5 py-4 flex justify-end gap-2">
          <button onClick={onClose} className="text-xs font-black uppercase tracking-wider border border-black/10 px-5 py-2.5 rounded-full hover:bg-black/5 cursor-pointer">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="text-xs font-black uppercase tracking-wider bg-[#5A010B] text-white px-6 py-2.5 rounded-full hover:bg-[#3F0008] disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} {editing ? "Save Changes" : "Save Measurements"}
          </button>
        </div>
      </div>
    </div>

      {active && measuring !== null && (
        <MeasurementModal
          itemName={active.item_name || `Item ${measuring + 1}`}
          initial={lineToMeasurement(active)}
          hasDraft={hasMeasurementData(active)}
          onClose={() => setMeasuring(null)}
          onSave={(m) => {
            setLine(measuring, m);
            setMeasuring(null);
          }}
          onRemove={() => {
            setLine(measuring, emptyItemMeasurement());
            setMeasuring(null);
          }}
        />
      )}
    </>
  );
}
