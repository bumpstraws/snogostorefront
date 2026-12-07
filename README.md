# SNOGO Hydrogen storefront

Minimal React Router 7 / Hydrogen 2026-10 storefront for the SNOGO partner store. It is built for Shopify Oxygen and reads the live catalog, pricing, images, availability, cart, and checkout state from Shopify.

## Storefront scope

- Branded home page with live best-selling products and core collections.
- Product, collection, search, cart, and checkout paths from the official Hydrogen template.
- Shopify Customer Account sign-in, order history, and company location selection for approved B2B buyers.
- Buyer-context catalog prices and cart identity for a verified company location.
- Public Getting Started, FAQ, contact, and policy links.
- Responsive navigation, accessible dialogs, analytics, and Shopify privacy consent.

Shopify remains authoritative for product publication, customer eligibility, assigned catalogs, pricing, discounts, order rules, availability, and checkout. This MVP does not reproduce CartGuard, theme app embeds, staff workflows, or promotions in the frontend. Assigned B2B prices and checkout rules require an approved buyer account for end-to-end verification.

See [the Partner integration audit](docs/partner-integration-audit.md) for the confirmed Shopify app/catalog state and remaining checkout verification.

## Local development

Requires Node.js 22.12+ or Node.js 24.

```bash
npm ci
Copy-Item .env.example .env
npm run dev
```

Without real-store credentials, the app intentionally uses `mock.shop`. Never commit `.env` or paste credentials into source files.

To test against the linked Shopify store, use Shopify's Hydrogen environment tooling to populate `.env`, then run `npm run dev:https` for Customer Account OAuth. The required variable names are documented in [.env.example](./.env.example); real values belong only in local/Oxygen secret storage.

## Routes

- `/` — branded home
- `/collections` and `/collections/:handle` — collections, filtering, sorting, pagination
- `/products/:handle` — product and variant selection
- `/search` — full and predictive search
- `/cart` — cart and checkout entry
- `/account` — Customer Account OAuth and order history

## Quality checks

```bash
npm run typecheck
npm run build
```

## Oxygen deployment

The existing GitHub workflow at `.github/workflows/oxygen-deployment-1000185838.yml` deploys every pushed branch:

- `main` maps to the Production Oxygen environment.
- Other branches create Preview deployments.
- The workflow uses the repository secret `OXYGEN_DEPLOYMENT_TOKEN_1000185838`; its value must never appear in the repository.

The workflow installs from the lockfile, builds `dist/client` and `dist/server`, and deploys those artifacts with Shopify CLI.

## Design references

The accepted image concepts and implementation specification are kept in `docs/design/`. They define layout and visual direction only. Live Shopify data replaces concept product renders and any unverified promotional copy.

## License

MIT — see [LICENSE](./LICENSE).
