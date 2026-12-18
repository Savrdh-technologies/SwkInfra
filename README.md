# SWK Infra & Logistics

Animated Next.js App Router concept. Public homepage at `/` and operations console at `/admin`.

## Start
```sh
npm ci
npm run dev
```
Open http://localhost:3000, or http://localhost:3000/admin for the Super Admin interface.

```sh
npm run build
npm start
```

## Preview scope
- Responsive public website, animated dashboard, dark sidebar, illustrative route map with simulated markers, animated comparison chart.
- Add/edit trip and fleet records, search/filter, CSV export, record previews for other modules.
- Website enquiry appears in the admin's Website Enquiries section in the same browser, via localStorage.
- All records are synthetic; the reference map and photos are illustrative, not actual SWK assets or GPS data. No server, authentication, authorization, payment, GPS provider, accounting, or database integration. Never enter sensitive or real personal data into the public prototype. The demo is not production-ready.
- Freight and expense cards summarize the local demo records, not accounting statements. No transaction dates are included in the demo records.
- Public site uses anchored sections; module navigation in admin is local state.

Next steps: authenticated role-based API, validated database schema, tenant authorization, real public lead submission with consent, audited financial ledger, GPS provider integration and verified business branding.
