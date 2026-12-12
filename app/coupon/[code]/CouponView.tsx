"use client";

import React, { useState } from "react";
import { Copy, Check, Download, Loader2, MapPin, Phone, AtSign } from "lucide-react";
import { buildCouponPdf, couponPdfFileName, COUPON_COLORS } from "@/lib/couponPdf";

export type CouponCardData = {
  code: string;
  percentage: number;
  minOrder: number;
  expiry: string | null; // YYYY-MM-DD
  personal: boolean;
  status: "valid" | "expired" | "inactive" | "used_up";
};

type Shop = { name: string; phone: string; address: string; instagram: string };

const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const inr = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

const STATUS_TEXT: Record<Exclude<CouponCardData["status"], "valid">, string> = {
  expired: "This privilege has expired.",
  inactive: "This privilege is no longer active.",
  used_up: "This privilege has reached its usage limit.",
};

// Gold foil for headline text: light gold to deep gold only, so it stays readable on maroon.
const FOIL = "bg-gradient-to-b from-[#FFF4D2] via-[#F0CF6E] to-[#C9982F] bg-clip-text text-transparent";
const PAGE_BG =
  "bg-[radial-gradient(ellipse_at_top,#5A0F18_0%,#2A0006_50%,#160003_100%)]";

/** Loads the logo as a round, sharp JPEG (stub colour outside the circle) for the PDF. */
async function logoDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.src = "/icon.png";
    await img.decode();
    const size = 600;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = COUPON_COLORS.stub;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, 0, 0, size, size);
    ctx.restore();
    return canvas.toDataURL("image/jpeg", 0.92);
  } catch {
    return null;
  }
}

async function downloadPdf(shop: Shop, c: CouponCardData, customerName: string) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), logoDataUrl()]);
  buildCouponPdf(jsPDF, shop, c, customerName, logo).save(couponPdfFileName(shop, c));
}

/** Small gold diamond ornament flanked by hairlines. */
function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]/70" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#D4AF37]" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]/70" />
    </div>
  );
}

/** Gold L-shaped corner flourishes (double line + diamond) inside the card frame. */
function Corners() {
  const outer = "pointer-events-none absolute h-6 w-6 border-[#D4AF37]";
  const inner = "pointer-events-none absolute h-3 w-3 border-[#D4AF37]/70";
  const dot = "pointer-events-none absolute h-1.5 w-1.5 rotate-45 bg-[#D4AF37]";
  return (
    <>
      <span className={`${outer} left-3 top-3 border-l-[1.5px] border-t-[1.5px]`} />
      <span className={`${inner} left-[18px] top-[18px] border-l border-t`} />
      <span className={`${dot} left-[38px] top-[9px]`} />
      <span className={`${outer} right-3 top-3 border-r-[1.5px] border-t-[1.5px]`} />
      <span className={`${inner} right-[18px] top-[18px] border-r border-t`} />
      <span className={`${dot} right-[38px] top-[9px]`} />
      <span className={`${outer} bottom-3 left-3 border-b-[1.5px] border-l-[1.5px]`} />
      <span className={`${inner} bottom-[18px] left-[18px] border-b border-l`} />
      <span className={`${dot} bottom-[9px] left-[38px]`} />
      <span className={`${outer} bottom-3 right-3 border-b-[1.5px] border-r-[1.5px]`} />
      <span className={`${inner} bottom-[18px] right-[18px] border-b border-r`} />
      <span className={`${dot} bottom-[9px] right-[38px]`} />
    </>
  );
}

/** Faint gold sunburst behind the logo. */
function Sunburst() {
  return (
    <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute left-1/2 top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2 opacity-30">
      {Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        const r1 = 70;
        const r2 = i % 2 === 0 ? 96 : 86;
        return (
          <line key={i} x1={100 + Math.cos(a) * r1} y1={100 + Math.sin(a) * r1} x2={100 + Math.cos(a) * r2} y2={100 + Math.sin(a) * r2} stroke="#D4AF37" strokeWidth="0.8" />
        );
      })}
    </svg>
  );
}

export default function CouponView({ shop, coupon, customerName }: { shop: Shop; coupon: CouponCardData | null; customerName: string }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!coupon) {
    return (
      <main className={`flex min-h-[100dvh] w-full items-center justify-center p-6 ${PAGE_BG}`}>
        <div className="rounded-[1.6rem] bg-gradient-to-br from-[#F8E7B9] via-[#D4AF37] to-[#8A6A1E] p-[1.5px] shadow-2xl">
          <div className="relative max-w-sm rounded-[1.55rem] bg-[#5A010B] px-8 py-10 text-center">
            <Corners />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt={`${shop.name} logo`} className="mx-auto mb-5 h-20 w-20 rounded-full object-cover ring-1 ring-[#D4AF37] ring-offset-4 ring-offset-[#5A010B]" />
            <h1 className={`font-serif text-2xl font-bold ${FOIL}`}>Privilege not found</h1>
            <Ornament className="mx-auto my-4 w-32" />
            <p className="text-sm leading-relaxed text-[#F3E6C4]/85">Please check the link, or ask {shop.name} to send it again.</p>
          </div>
        </div>
      </main>
    );
  }

  const valid = coupon.status === "valid";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadPdf(shop, coupon, customerName);
    } catch {
      setError("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const details = [
    { k: "Valid Till", v: coupon.expiry ? fmtDate(coupon.expiry) : "No expiry" },
    { k: "Minimum Bill", v: coupon.minOrder > 0 ? `₹${inr(coupon.minOrder)}` : "None" },
    { k: "Redeem At", v: "Billing counter" },
  ];

  return (
    // One screen, no scrolling: landscape card on desktop, portrait card on phones.
    <main className={`relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden p-3 sm:p-6 ${PAGE_BG}`}>
      {/* soft gold glow behind the card */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4AF37]/10 blur-[120px]" />

      {/* Foil edge */}
      <div className="relative w-full max-w-[380px] rounded-[1.6rem] bg-gradient-to-br from-[#F8E7B9] via-[#D4AF37] to-[#8A6A1E] p-[1.5px] shadow-[0_40px_100px_-30px_rgba(212,175,55,0.45)] md:max-w-[880px]">
        <div className="relative flex flex-col overflow-hidden rounded-[1.5rem] bg-[#5A010B] md:flex-row">
          {/* fine diagonal sheen + inner gold hairline frame */}
          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(212,175,55,0.06)_0px,rgba(212,175,55,0.06)_1px,transparent_1px,transparent_9px)]" />
          <div className="pointer-events-none absolute inset-[6px] rounded-[1.2rem] border border-[#D4AF37]/45" />
          <Corners />

          {/* ── Stub ── */}
          <div className="relative flex shrink-0 flex-col items-center justify-center bg-[#430008]/80 px-6 pb-7 pt-8 text-center md:w-[34%] md:py-10">
            <p className="text-[9px] font-semibold uppercase tracking-[0.5em] text-[#D4AF37]">Privilege Card</p>
            <div className="relative mt-5 md:mt-6">
              <Sunburst />
              <div className="absolute -inset-2 rounded-full border border-[#D4AF37]/60" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon.png"
                alt={`${shop.name} logo`}
                className="relative h-[clamp(4rem,12dvh,6rem)] w-[clamp(4rem,12dvh,6rem)] rounded-full object-cover ring-2 ring-[#D4AF37] md:h-28 md:w-28"
              />
            </div>
            <h1 className="mt-5 font-serif text-xl font-bold leading-tight tracking-wide text-[#F5D77A] md:mt-6 md:text-2xl">{shop.name}</h1>
            <Ornament className="mt-3 w-36" />
            {customerName ? (
              <p className="mt-3 font-serif text-sm italic text-[#F3E6C4]">
                Reserved for <span className="not-italic font-semibold text-[#F8E7B9]">{customerName}</span>
              </p>
            ) : (
              <p className="mt-3 font-serif text-sm italic text-[#F3E6C4]">With our compliments</p>
            )}
          </div>

          {/* ── Perforation: horizontal on phones, vertical on desktop ── */}
          <div className="relative h-6 shrink-0 md:h-auto md:w-6">
            <span className="absolute -left-3 top-0 z-10 h-6 w-6 rounded-full bg-[#2A0006] shadow-[inset_0_0_0_1.5px_rgba(212,175,55,0.9)] md:-top-3 md:left-0" />
            <span className="absolute -right-3 top-0 z-10 h-6 w-6 rounded-full bg-[#2A0006] shadow-[inset_0_0_0_1.5px_rgba(212,175,55,0.9)] md:-bottom-3 md:left-0 md:right-auto md:top-auto" />
            <span className="absolute left-5 right-5 top-1/2 border-t border-dashed border-[#D4AF37]/80 md:bottom-5 md:left-1/2 md:right-auto md:top-5 md:border-l md:border-t-0" />
          </div>

          {/* ── Offer ── */}
          <div className="relative flex min-w-0 flex-1 flex-col px-6 pb-6 pt-5 text-center md:px-9 md:py-9 md:text-left">
            <p className="text-[9px] font-semibold uppercase tracking-[0.5em] text-[#D4AF37]">
              {coupon.personal ? "A Personal Privilege" : "An Exclusive Privilege"}
            </p>

            <div className="mt-2 flex items-end justify-center gap-3 md:justify-start">
              <span className={`inline-block px-1 pt-[0.12em] font-serif text-[clamp(3.6rem,12dvh,5.5rem)] font-bold leading-[1.05] ${FOIL}`}>
                {coupon.percentage}%
              </span>
              <span className="pb-2 font-serif text-xl font-semibold uppercase tracking-[0.35em] text-white md:text-2xl">Off</span>
            </div>
            <p className="mt-2 font-serif text-[15px] italic text-[#F3E6C4]">
              {coupon.minOrder > 0 ? `on your purchase of ₹${inr(coupon.minOrder)} and above` : "on your next purchase with us"}
            </p>

            {/* Code */}
            <button
              type="button"
              onClick={copy}
              className="group relative mt-5 flex w-full items-center justify-between gap-3 rounded-xl border border-[#D4AF37] bg-gradient-to-r from-[#2E0006] via-[#3F0008] to-[#2E0006] px-4 py-3 text-left shadow-[inset_0_0_0_3px_#2E0006,inset_0_0_0_4px_rgba(212,175,55,0.45)] transition-colors hover:brightness-110"
            >
              <span className="min-w-0">
                <span className="block text-[8.5px] font-semibold uppercase tracking-[0.4em] text-[#D4AF37]">Privilege Code</span>
                <span className="mt-0.5 block truncate font-mono text-[22px] font-bold tracking-[0.28em] text-[#F5D77A]" data-testid="coupon-code">{coupon.code}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F5D77A] transition-colors group-hover:bg-[#D4AF37] group-hover:text-[#3F0008]">
                {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}
              </span>
            </button>

            {/* Details */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#D4AF37]/40 rounded-xl border border-[#D4AF37]/40 bg-[#430008]/50 py-2.5">
              {details.map((d) => (
                <div key={d.k} className="px-2 text-center">
                  <p className="text-[8px] font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">{d.k}</p>
                  <p className="mt-1 text-[12px] font-semibold text-white">{d.v}</p>
                </div>
              ))}
            </div>

            {!valid && (
              <p className="mt-3 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-center text-xs font-semibold text-[#F8E7B9]">
                {STATUS_TEXT[coupon.status as Exclude<CouponCardData["status"], "valid">]}
              </p>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-[#DCC9A0]">
              Present this code at the billing counter.{" "}
              {coupon.personal ? "Valid only for the mobile number it was sent to." : "Cannot be combined with other offers."}
            </p>

            <button
              type="button"
              onClick={download}
              disabled={busy || !valid}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#F8E7B9]/60 bg-gradient-to-r from-[#B8862B] via-[#F5D77A] to-[#B8862B] py-3 text-[11px] font-bold uppercase tracking-[0.3em] text-[#3F0008] shadow-[0_10px_30px_-10px_rgba(212,175,55,0.6)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50 md:mt-auto"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              {busy ? "Preparing…" : "Download Privilege"}
            </button>
            {error && <p className="mt-1.5 text-center text-xs font-semibold text-[#FFD2D2]">{error}</p>}

            {/* Contact */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[#D4AF37]/35 pt-3 text-[10.5px] text-[#F3E6C4] md:justify-start">
              {shop.address && (
                <span className="flex items-center gap-1.5"><MapPin size={11} className="shrink-0 text-[#D4AF37]" /> {shop.address}</span>
              )}
              {shop.phone && (
                <span className="flex items-center gap-1.5"><Phone size={11} className="shrink-0 text-[#D4AF37]" /> {shop.phone}</span>
              )}
              {shop.instagram && (
                <span className="flex items-center gap-1.5"><AtSign size={11} className="shrink-0 text-[#D4AF37]" /> {shop.instagram}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
