# BIM KETHA frontend

React 19, TypeScript, and Vite power the Ceylon Reserve storefront and its English-language admin workspace. The integration branch is `feature/frontend-release`. It includes the preceding feature branches. Use this branch to run both pages together. See the [acceptance guide](docs/FRONTEND-ACCEPTANCE.md) for workflow checks, branch order and known gaps.

## Run locally

Use Git, npm and Node.js 24 or Node.js 22.13+ on the 22.x line. From the project root run the following commands.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the [shop](http://localhost:5173/) and [admin](http://localhost:5173/admin.html) in the same browser profile. If Vite chooses a different port, use the URLs printed by Vite. `npm run preview` serves the compiled `dist/` directory. The two HTML entry points and the files under `dist/runtime/` must be served together from the same origin at the domain root.

On Ubuntu, `bash scripts/sync-local.sh` targets the BIMKETHA frontend directory in Documents. Pass another directory as the first argument to override it. The script clones into an empty directory or fast-forwards a clean checkout with a matching origin. It leaves other branches in place. It stops on uncommitted files, unexpected origins, diverged integration commits or an active Git operation. It runs a clean npm dependency install, tests and a build. It does not push or deploy.

## Feature folders

Start with `src/main.tsx` for route selection. Each feature owns its components, state and browser handlers. If a change spans the shop and editor, keep both sides with the feature.

| Folder under `src/features/` | Responsibility |
| --- | --- |
| `storefront`, `home`, `catalog`, `explore` | Shop shell, hero motion, story, filters, product detail, catalog editing and navigation |
| `account`, `customers` | Local sign-in, guest restrictions, profile, simulated verification, addresses and admin customer views |
| `cart`, `orders`, `delivery`, `gifting` | Bag, stock validation, order status, delivery options and multi-recipient gifts |
| `promotions`, `rewards`, `seasons` | Campaigns, popups, flash prices, games, Colombo calendar and seasonal effects |
| `recipes`, `community`, `subscriptions`, `assistant` | Recipe book and editor, moderation, refills and local shopping suggestions |
| `passport`, `partners`, `mobile` | Batch QR, applications, agent and franchise tools, wholesale quotes and installable web experience |
| `admin`, `website-editor`, `records` | Admin navigation and common controls, preview, release history, workspace registers |
| `inventory`, `pos`, `packaging`, `finance` | Lot allocation, shift sales, customer display, packaging batches, journals and financial statements |
| `automation`, `analytics`, `trade` | Reviewed rules, local forecasting, quote approval, posters, driver assignments and collection records |
| `warehouse`, `people`, `governance`, `engagement` | Procurement, quality control, attendance, payroll review, audit, learning and customer support |

`src/shared/` contains the browser storage primitives, IndexedDB media adapter and runtime bridge. The existing storefront animations and editor retain JavaScript handlers alongside the React components. `scripts/features.mjs` expands their local feature references into three classic scripts during development and build. Maintain the files under `src/features/`. Generated `public/runtime/` files stay outside Git. Put new React components and typed logic in the relevant feature and import them normally. A new classic script needs exactly one entry or include. The assembly test checks coverage.

## Exercise the workflows

1. In the shop, switch between English, Sinhala and Tamil, or change light and dark mode. Add a product, open the bag, and choose **Checkout**. Select **Use demo account** and use sample details. No money moves.
2. In **Admin → Orders**, review the order. A manual transfer waits for review. Rejection releases its stock. A confirmed order can be dispatched and then marked delivered.
3. Open **Inventory** and choose **Flash sale** on a row. Select the products, discounts and dates. Save via **Publish changes**. The active storefront shows the best applicable price. A scheduled promotion is visible only during its active period.
4. Under **Recipe book**, create or edit a recipe, choose linked products, and preview the result. **Publish changes** updates this browser. In **History**, a previous version can be loaded as a draft. The latest 15 published versions are retained.
5. In **Point of sale**, open a shift, create a sample bill and record simulated cash. Check **Reports** and **Inventory**. Each demo SKU starts with 40 units. Packaging and adjustments add journal entries.

6. In **Workspaces**, search for a module ID, assign its record and add a due date. Follow **Open related tools** to perform the underlying task. Return to the record and enter the requested evidence to close it.
7. In **Automation**, preview a stock rule with a threshold of 50. Submit, switch the demo operator and approve. Return to the assigned operator to start and resolve the generated tasks.
8. In **Trade quotes**, confirm buyer consent, prepare a quote, and approve with a different operator. Creating an invoice sends it to **Finance → Journal review**. A finance reviewer must approve before it posts.
9. In **Delivery routes**, assign a confirmed delivery, enter a tracking reference and progress the stop through dispatch and proof. The order desk uses the same status.
10. For offline POS, run `npm run build` and `npm run preview`. In **Point of sale → Offline access & devices**, install the files on localhost or HTTPS. See the [offline handover](docs/FRONTEND-ACCEPTANCE.md#offline-handover) before moving a queue between demo profiles.

## Frontend limits

Use fictional information only. The browser stores profiles, orders, campaigns and revisions locally. Uploaded media uses IndexedDB. A different device, browser profile or port has a separate dataset. Clearing site storage removes the local data.

Google, Facebook, email verification, password recovery and two-factor prompts are simulations. The demo code is 246810. Device records and sign-in history are local simulations. Account closure disables the demo profile and retains its history. The admin page has no server-side access control. Do not use real credentials or put this build in front of real customers.

The assistant uses local rules. Refills are prepared on a visit, with no background charge. Payments, shipping and batch provenance are demonstrations. The workspace directory includes 310 definitions with shared forms, review steps, status changes, search, planning tools and CSV export. Those entries do not implement all the business rules of a production ERP. This repository has no backend, production identity provider, central database or deployment configuration.

## Checks

`npm test` runs Node tests and React tests using jsdom covering the feature manifest, bundled assets, QR generation, account flows, localized views, stock reservations, sales, packaging, gifts, moderation, refills, seasonal boundaries, recipe validation and release conflicts. `npm run build` performs strict TypeScript checking and produces both HTML pages. The JavaScript interactions also need browser smoke tests after changes to the storefront or editor.

After the production build, install the browser engines once using `npx playwright install --with-deps chromium firefox webkit` on a supported test machine. Then run `npm run e2e` to start a temporary preview server on port 4281 and test the three configured layouts. Tests create their own fictional data. For reduced disk usage, `npm run e2e -- --trace=off` skips debug traces.

For responsive checks during development, open [the viewport tool](http://localhost:5173/scripts/viewports.html). Use Phone, Tablet and Desktop to inspect the shop, admin pages and recipe editor. This tool stays outside the production build.
