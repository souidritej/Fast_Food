# Matbakh — manual test plan

Run these in a browser against the real Supabase project. Use two accounts: one **owner**
(Propriétaire) and one **seller** (Serveur). Run each step in French first, then switch to
English and العربية and check that the layout flips right-to-left. Run them again with dark mode on.

**Before you start**

- `.env` holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `.env.example`).
- `supabase/schema.sql` has been run.
- The views `v_revenue_day`, `v_revenue_week`, `v_revenue_month`, `v_sales_by_hour`,
  `v_seller_sales` and `v_sales_by_payment` exist. So do the column `profiles.active` and
  the `create-seller` edge function. Without them, the panels that use them show
  "Impossible de charger les données." and a **Réessayer** button.

Automated checks (run from `C:\…`, with an upper-case drive letter: Vitest fails on Windows
when the path starts with `c:\`):

```sh
npm run typecheck && npm run lint && npm test && npm run build
```

---

## 1. No mock data

| # | Step | Expected |
|---|------|----------|
| 1.1 | Log in as owner on an empty database (no products, no orders). | Every panel shows "Aucune vente pour le moment" or "Aucun produit pour le moment". No made-up amount, name or percentage anywhere. |
| 1.2 | Look at the sidebar, top bar and footer. | No restaurant name, no branch selector, no "Version démo" block, no bell or help button. The footer year is the current year. |

## 2. Every number comes from Supabase

| # | Step | Expected |
|---|------|----------|
| 2.1 | As seller, sell 2 × a product at 12,500 TND, paid in cash. | Toast "Vente enregistrée · 25,000 TND". |
| 2.2 | As owner, open Tableau de bord and press the refresh button. | Today's revenue is 25,000 TND, with 1 order, an average ticket of 25,000 TND, and a profit equal to price minus cost. The sale also appears in the hour chart and in the best products. |
| 2.3 | Open Analyse des ventes with "Aujourd’hui", "Cette semaine", "Ce mois-ci" and a custom range. | The figures change with the period. The sale appears under the serveur's name and under "Espèces". |
| 2.4 | Pick a custom range with no sales. | Empty states, no zeros dressed up as data. |

## 3. Security

| # | Step | Expected |
|---|------|----------|
| 3.1 | Search the repo for `service_role`. | No key. Only the variable name `SUPABASE_SERVICE_ROLE_KEY`, read at runtime by `supabase/functions/create-seller` (Supabase injects it). Nothing under `src/`. |
| 3.2 | Run `git status` after creating `.env`. | `.env` is not listed (ignored); `.env.example` is. |
| 3.3 | In the browser's network tab, inspect the `apikey` header. | It is the public anon / publishable key. |

## 4. Error handling

| # | Step | Expected |
|---|------|----------|
| 4.1 | Turn the network off (DevTools → Offline) and open each page. | Each panel shows a French message: "Connexion impossible. Vérifiez votre réseau puis réessayez." The screen is never blank. **Réessayer** works once the network is back. |
| 4.2 | Offline, press **Payer** at the Caisse. | Toast "La vente n’a pas été enregistrée. Le panier est conservé, réessayez." The cart is still there. |
| 4.3 | Offline, add or edit a product, or switch one on/off. | French error in the dialog or as a toast; nothing changes in the list. |
| 4.4 | Add a serveur with an e-mail that already exists. | "Cette adresse e-mail est déjà utilisée." |
| 4.5 | Add a serveur with a 7-character password. | The form refuses: 8 characters minimum. |
| 4.6 | Log in with a wrong password. | "E-mail ou mot de passe incorrect." |
| 4.7 | Double-click **Payer** quickly. | Exactly one order is created. While saving, **Payer**, the product tiles, +/− and the payment select are disabled. |
| 4.8 | Flip a product or serveur switch twice quickly. | The switch is disabled until the first save finishes. |

## 5. Money

| # | Step | Expected |
|---|------|----------|
| 5.1 | Look at any amount on any page. | Always 3 decimals followed by TND, e.g. `12,500 TND`. Only chart axis ticks are shortened (`1.2k`); their tooltips show the full amount. |
| 5.2 | Add a product priced `6.125`, then try `6.1255` and `0`. | `6.125` is saved; the other two are refused with "Saisissez un prix positif avec 3 décimales au plus." |
| 5.3 | Sell 3 × 0,100 + 1 × 0,200 TND. | The cart total is 0,500 TND, the toast says 0,500 TND, and the line in "Mes ventes du jour" is 0,500 TND. In Supabase, the `order_items` rows of that order add up to 0,500. |

## 6. Roles

| # | Step | Expected |
|---|------|----------|
| 6.1 | As seller, type `/dashboard`, `/`, `/sales`, `/products`, `/team` and `/staff` in the address bar. | Each one lands on Caisse (`/pos`). |
| 6.2 | As seller, look at the sidebar. | Only "Caisse". |
| 6.3 | As owner, open `/`, `/sales`, `/products`, `/staff`, `/team` and `/pos`. | Each opens (`/dashboard` → `/`, `/team` → `/staff`). The sidebar shows the 4 owner pages. |
| 6.4 | Log out and open any page. | Redirected to `/login`. |

## 7. Products and team

| # | Step | Expected |
|---|------|----------|
| 7.1 | Owner: add a product (name, category, price), then edit all three. | The list updates after each save. |
| 7.2 | Switch a product off. | It disappears from the seller's Caisse grid. |
| 7.3 | Owner: "Ajouter un serveur" with name, e-mail and password. | "Serveur ajouté"; the person appears in Équipe with role Serveur. There is no role choice in the form. |

---

## Results verified by code (5 December 2026)

| Check | Result |
|-------|--------|
| `npm run typecheck` | Pass, no errors. |
| `npm run lint` | Pass, 0 errors, 0 warnings. |
| `npm test` | Pass: 6 files, 17 tests. |
| `npm run build` | Pass. One warning remains, from the Lovable-managed nitro config: "inlineDynamicImports option is ignored". |
| 1 — mock data | No mock names, arrays, `periodMultiplier`, demo blocks, placeholder images or fake-loading `setTimeout` in `src`, `public` or the tests. |
| 3 — security | No service-role reference; the key in `.env` is a publishable key; `.env` is ignored; `.env.example` added. |
| 5.3 — till total = saved order | `src/test/cart.test.ts`: the saved `order_items` add up to the till total, to the millime. |
| 6.1 / 6.3 — roles | `src/test/role-navigation.test.ts`: sellers can only open `/pos`; owners can open everything; `/dashboard` → `/` and `/team` → `/staff`. |

Steps 2, 4, 7 and the rest of 5 need a live Supabase project and a browser; they were not run.
