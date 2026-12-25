# BIM KETHA frontend

React 19, TypeScript, and Vite power the Ceylon Reserve storefront and its English-language admin workspace. The integration branch is `feature/garden-night-calls`. It includes the preceding feature branches. Use this branch to run both pages together. See the [acceptance guide](docs/FRONTEND-ACCEPTANCE.md) for workflow checks, branch order and known gaps.

## Run locally

Use Git, npm and Node.js 24 or Node.js 22.13+ on the 22.x line. From the project root run the following commands.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the [shop](http://localhost:5173/) and [admin](http://localhost:5173/admin.html) in the same browser profile. If Vite chooses a different port, use the URLs printed by Vite. `npm run preview` serves the compiled `dist/` directory. Serve the entire build at the domain root on one origin. The shop, admin and offline catalog use `index.html`, `admin.html` and `offline.html` respectively.

On Ubuntu, `bash scripts/sync-local.sh` targets the BIMKETHA frontend directory in Documents. Pass another directory as the first argument to override it. The script clones into an empty directory or fast-forwards a clean checkout with a matching origin. It leaves other branches in place. It stops on uncommitted files, unexpected origins, diverged integration commits or an active Git operation. It runs a clean npm dependency install, tests and a build. It does not push or deploy.

## Customer appearance and nature sounds

Use the sun or moon in the shop header to choose **Auto**, **Light** or **Dark** without signing in. Auto follows the device clock from 06:00 through 17:59 for light mode and from 18:00 through 05:59 for dark mode. A new visitor starts in Auto. Existing manual choices are retained. Choose Auto again to resume the schedule. The account preferences and gift dialog use the same setting. Seasonal campaigns still use the Sri Lanka calendar.

In daylight a kingfisher dives, two parakeets pass and a sunbird visits a flower. These visits recur over 34 seconds while the swallows and butterflies keep flying. At night, fireflies and a moon moth join the bats. The perched owl moves its bill with the close calls in the 37-second cricket and cicada loop. The shop keeps the wildlife layer separate from pointer input and pauses motion for reduced-motion preferences. The website editor can turn motion or sound off. Its theme selector changes the isolated preview, leaving customer choices intact.

Original day and night ambience loops are bundled in `public/media/`. Browsers can require a tap, click or keyboard activation before playback. The sound button is at the bottom of the opening scene and in the header after scrolling. Mute persists in this browser, and background pages pause playback. Browser playback tests need an audio output device or a virtual output on a headless machine.

## Feature folders

Start with `src/main.tsx` for route selection. Each feature owns its components, state and browser handlers. If a change spans the shop and editor, keep both sides with the feature.

| Folder under `src/features/` | Responsibility |
| --- | --- |
| `storefront`, `home`, `catalog`, `explore`, `ambience` | Shop shell, hero motion, story, filters, product detail, catalog editing and navigation |
| `account`, `customers` | Local sign-in, guest restrictions, profile, simulated verification, addresses and admin customer views |
| `cart`, `orders`, `delivery`, `gifting` | Bag, stock validation, order status, delivery options and multi-recipient gifts |
| `promotions`, `rewards`, `seasons` | Campaigns, popups, flash prices, games, Colombo calendar and seasonal effects |
| `recipes`, `community`, `subscriptions`, `assistant` | Recipe book and editor, moderation, refills and local shopping suggestions |
| `passport`, `partners`, `mobile` | Batch QR, applications, agent and franchise tools, wholesale quotes and installable web experience |
| `admin`, `website-editor`, `records` | Admin navigation and common controls, preview, release history, workspace registers |
| `inventory`, `pos`, `packaging`, `finance` | Lot allocation, shift sales, customer display, packaging batches, journals and financial statements |
| `automation`, `analytics`, `trade` | Reviewed rules, local forecasting, quote approval, posters, driver assignments and collection records |
| `warehouse`, `people`, `governance`, `engagement` | Procurement, quality control, attendance, payroll review, audit, learning and customer support |

React renders the main customer and admin views, the website inspector, and the offline catalog. Vite bundles the application from strict TypeScript and TSX modules. Some shop and editor features use typed markup builders and direct DOM updates for animations and controls. The storefront uses scoped event listeners for the remaining template actions. `src/shared/` owns storage, media, template conversion and the runtime bridge. The classic script loader has been removed. The Node scripts for fixtures and offline packaging stay outside the application source.

Edit the service worker in `src/features/mobile/bk-sw.ts`. TypeScript generates `public/bk-sw.js` before development and production builds. The Vite configuration copies the public media, manifest, QR license and generated worker. Older generated scripts under `public/runtime/` are excluded from distributions. Add any new top-level public asset to the copy list.

### Admin workspace coverage

The [workspace index](docs/WORKSPACE-RULES.md) links all 310 entries to their rules. It lists decision inputs, evidence and which entries can use local data or apply a transaction. The 11 policy files live under `src/features/records/policies/`. Policies provide a result or hold reason as fields change. The same checks run when saving and advancing a record. Linked values are checked for changes at review and posting. Operators can assign one follow-up per revision.

Use `UX-13-005` to try a hold. Enter a reference, an amount of 50, an invoice total of 100 and receipts of 60. Save and reopen the record. Changing the amount to 60 gives an open receivable of 40 and enables review. For a payment allocation, select a local approved invoice with an available balance first. Use a second demo operator for approval.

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

The assistant uses local rules. Refills are prepared on a visit, with no background charge. Payments, shipping and batch provenance are demonstrations. The workspace rules use demonstration values pending business review. All 310 modules share register components. Of these, 36 offer source lookups and 20 support an explicit action in another local tool. Other decisions are recorded for follow-up. A completion record alone never moves funds or stock. This repository has no backend, production identity provider, central database or deployment configuration.

## Checks

`npm test` runs Node tests and React tests using jsdom covering the TypeScript source layout, all 310 workspace decisions, direct posting actions, bundled assets, QR generation, account flows, localized views, stock reservations, sales, packaging, gifts, moderation, refills, seasonal boundaries, recipe validation and release conflicts. `npm run build` performs strict TypeScript checking and produces all three HTML pages with their offline assets.

After the production build, install the browser engines once using `npx playwright install --with-deps chromium firefox webkit` on a supported test machine. Then run `npm run e2e` to start a temporary preview server on port 4281 and test the three configured layouts. Tests create their own fictional data. For reduced disk usage, `npm run e2e -- --trace=off` skips debug traces.

For responsive checks during development, open [the viewport tool](http://localhost:5173/scripts/viewports.html). Use Phone, Tablet and Desktop to inspect the shop, admin pages and recipe editor. This tool stays outside the production build.
