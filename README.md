# Sree Mahalakshmi Trendz — POS & Billing

PWA point-of-sale for **Sree Mahalakshmi Trendz**.

Billing (GST / non-GST), advance orders, credit sales, WhatsApp receipts, inventory and stock ledger, expenses, coupons and birthdays.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in this shop's own Supabase project URL and anon key, plus admin and staff passcodes.
3. Run `supabase_NEW_PROJECT_SETUP.sql` once in that project's Supabase SQL Editor.
4. `npm run dev`

Theme: maroon (#5A010B) and gold. Shop details (address, phone, email, UPI) are editable in Store Settings.

## Database updates (existing database)

New features ship as small, additive SQL files in `supabase_migrations/`. They never delete or change bills, invoice numbers, amounts, customers, products or passcodes.

1. Take a backup first (Supabase Dashboard → Database → Backups).
2. Open Supabase → SQL Editor, paste the file and Run.
3. Each file has a matching `_ROLLBACK.sql` to undo it.

| File | Adds |
|---|---|
| `2026-12-06_measurements.sql` | Measurements tables (if missing), indexes, access rules; replaces a leftover old shop name |
