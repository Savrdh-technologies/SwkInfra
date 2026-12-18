# SWK Infra & Logistics

Animated Next.js website and authenticated operations console.

## Run
```sh
npm ci
npm run dev
```
Visit / for the website, or /admin for Supabase email/password login. Production build:
```sh
npm run build
npm run test:routes
npm run test:freight
npm run test:documents
npm start
```

## Supabase
The hosted SWK project has a tenant-scoped schema in database/swk_schema.sql, and follow-up grants in database/swk_hardening.sql. These are already applied to the intended project; do not rerun against an existing schema. Provision owner/admin membership with privileged administration only. The mapped owner is configured in the hosted database, not in Git. The browser configuration contains a Supabase **publishable** key (never a service-role or secret key); optional NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY override it. Supabase Auth verifies sessions and RLS requires active tenant membership. All data tables deny anonymous access.

Live admin reads and writes vehicles, trips, freight quotes, module records, document profiles and draft documents. Module records cover drivers, equipment, customers, vehicle partners, projects, maintenance, finance, staff, enquiries, reports and settings. Audit rows contain event metadata, not private PII snapshots. The database starts empty; previous demo browser records are not auto-imported. Actual operating balance is an estimate, not an accounting ledger.

## Public routes
Home /, /about, /solutions, /services/transportation, /services/equipment, /services/materials, /fleet, /contact, /website. Public website quote form remains a local **demo** and does not send leads to the live database; a spam-protected public intake API is a separate task. Do not enter personal data into the public demo form.

## Admin
/admin and /admin/bookings, /admin/fleet, /admin/drivers, /admin/equipment, /admin/customers, /admin/partners, /admin/projects, /admin/maintenance, /admin/finance, /admin/staff, /admin/enquiries, /admin/reports, /admin/settings, /admin/freight, /admin/documents. 
The admin website is gated on a verified Supabase session and exactly one active owner/admin membership. Other roles are reserved and not granted access yet.

## Freight and document modules
Freight: loaded/empty distance, mileage, fuel, toll, driver/helper, tyres, maintenance, fixed-cost allocation, loading/parking, contingency, commission, profit margin, optional quote override and tax. Routing and tolls are verified manual inputs; no live GPS or truck routing service. Database records use computed estimated/actual trip profit.

Documents: 11 editable draft templates with letterhead, PDF and category ZIP. Real details are not committed; import the private profile through the authenticated admin, then explicitly save to the database. PDFs are unsigned drafts, and incomplete terms must be resolved before execution. English/Latin text recommended in PDF output.

Browser interaction and actual password sign-in still need deployment verification. The test suite checks generated routes/login gate, freight formulas and PDF output.
