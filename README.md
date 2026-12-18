# SWK Infra & Logistics

Animated Next.js App Router website and operations console.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000 for the website or http://localhost:3000/admin for the admin preview.

```sh
npm run build
npm run test:routes
npm start
```

## Public routes
- / — Home
- /about — Company overview
- /solutions — Services overview
- /services/transportation — Road transportation
- /services/equipment — Heavy equipment & JCB
- /services/materials — Construction materials
- /fleet — Vehicle and equipment options
- /contact — Quote enquiry
- /website — Home alias

## Admin
Dashboard at /admin, with direct module paths /admin/bookings, /admin/fleet, /admin/drivers, /admin/equipment, /admin/customers, /admin/partners, /admin/projects, /admin/maintenance, /admin/finance, /admin/staff, /admin/enquiries, /admin/reports and /admin/settings.

- Responsive navigation, individual pages, status summaries, local add/edit/delete (with a guard on vehicles assigned to trips), search, filters and CSV exports.
- Text reveal, scroll-triggered entrances, progress indicator, page transitions, hover treatments, image zoom, animated maps and charts, plus reduced-motion support.
- Website demo enquiry appears in the admin's Website Enquiries page in the same browser, through localStorage.
- `npm run test:routes` verifies all 24 generated HTML routes and headings after a production build.

## Scope and limitations

All records are synthetic. Photography and the simulated map are illustrative. No backend, authentication, role enforcement, server-submitted leads, payment, GPS provider, audited accounting or database integration is included. Never enter real personal or confidential information. Demo calculations are not accounting statements. Staff role and settings entries are local preview records, not actual authorization or security controls.

Next steps: authenticated role-based API, database schema and authorization, real lead submission with consent, audited financial ledger, GPS integration and verified company branding.

## Freight costing

/admin/freight provides loaded/empty distance, mileage, fuel, toll, driver/helper, tyres, maintenance, fixed-cost allocation, loading/parking, contingency, commission, profit margin, optional freight override and entered tax. Route link is general driving only; distance and toll require confirmed manual inputs. No live truck-routing, fuel or toll provider is connected. Saved quotes and trip conversion use browser-local data. Customer quote print/copy excludes internal costs. Trips can store a separate actual total cost for profit variance. Run npm run test:freight for formula and validation checks.
