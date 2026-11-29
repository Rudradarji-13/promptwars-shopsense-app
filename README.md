# 🏪 ShopSense — AI-Powered Inventory Triage & Hyperlocal Promo Assistant

> A production-grade web application built for independent local shops (Kirana, grocery, bakeries, pharmacies, boutiques) to eliminate dead stock, prevent stockouts, stop expiry losses, and generate instant, margin-safe WhatsApp broadcasts and shelf-sign promotions in under 3 clicks.
>
> 📋 **Features & Technical Inventory**: See [FEATURES.md](file:///c:/Users/Rudra/OneDrive/Desktop/promptwars-shopsense-app/FEATURES.md) for a comprehensive, verified inventory of all implemented features, architecture, and technology choices.

---

## 1. Problem Summary

Independent neighborhood retailers in India and emerging markets face severe daily inventory challenges:
- **Paper & spreadsheet tracking**: Stock status is fragmented, leading to surprise expirations and unexpected stockouts of fast-selling staples.
- **Capital locked in dead stock**: Excess items sit on shelves for months, quietly eroding working capital.
- **Lack of marketing time and skills**: Shopkeepers lack the copywriting time or tools to run flash clearance discounts via WhatsApp or print clear shelf tags.
- **Margin erosion**: Manual discounting often accidentally sells items below wholesale cost price.

**ShopSense** solves this with a **deterministic inventory triage engine** (100% predictable in pure code, zero AI hallucinations) coupled with an **AI-powered hyperlocal promo assistant** that computes safe margin limits and outputs ready-to-share WhatsApp broadcasts and in-store shelf tags.

---

## 2. Core Features

1. **Inventory Management & Bulk Import**
   - Manual Add/Edit/Delete with instant client-side and server-side validation (Zod).
   - Bulk CSV upload with support for quoted strings, CSV formula sanitization, and detailed row-by-row validation error reporting.
   - One-click sample CSV download (`shopsense-sample.csv`).
   - One-click "Load demo data" seeding 18 realistic Indian Kirana shop items covering every triage category.

2. **Deterministic Stock Triage Engine**
   - Automatically classifies every item into one of five mutually exclusive states:
     - ⛔ **EXPIRED**: Past expiration date.
     - ⚠️ **EXPIRING SOON**: Expiry within configurable $N$ days (default: 7 days).
     - 🔻 **STOCKOUT RISK**: Days-of-cover $<$ supplier lead time, or quantity $\le$ reorder level.
     - 📦 **DEAD STOCK**: Low/zero sales velocity (stock covers $> 60$ days or 0 sales).
     - ✅ **HEALTHY**: Adequate stock, active sales velocity, and safe expiry.
   - **Financial Exposure ("Money at Risk")**: Real-time sum of cost value locked in expired, expiring, and dead stock ($CostPrice \times Quantity$).

3. **Hyperlocal AI Promo Generator (Gemini 1.5 Flash)**
   - Generates WhatsApp-ready promotional broadcasts with emojis, urgency, and computed discounts.
   - Generates concise 3-line shelf posters / talkers for physical display.
   - Multi-language support: **English**, **Hindi (हिन्दी)**, and **Hinglish**.
   - One-click **Copy to Clipboard** and **Share on WhatsApp** (`wa.me` URL with pre-filled encoded text).
   - **Batch Promo Generation**: Generate promotions for up to 10 at-risk items in a single AI call.

4. **Guaranteed Margin Protection (Zero Loss Invariant)**
   - The AI **never** computes or guesses discount percentages.
   - Discounts are strictly computed in deterministic backend code:
     $$\text{DiscountedPrice} = \text{SellingPrice} \times (1 - \text{Discount\%}) \ge \text{CostPrice}$$
   - The shopkeeper never sells below cost.

5. **Graceful Offline Fallback**
   - Works 100% offline without a Gemini API key or if network calls fail.
   - Uses localized, pre-compiled template copy with dynamic price and discount interpolation.

6. **Reorder Suggestions**
   - Dedicated collapsible alert banner identifying items at stockout risk.
   - Computes suggested reorder quantities: $\max(ReorderLevel \times 2 - Quantity, ReorderLevel)$.

---

## What Changed

This release includes critical bug fixes and enhancements across CSV parsing, stateless promo generation, discount precedence rules, and UI layout:

1. **Robust CSV Upload & Rich Structured Error Reporting**:
   - **Line-Ending & BOM Support**: Safely handles Windows CRLF (`\r\n`), legacy Mac CR-only (`\r`), standard Unix (`\n`), and UTF-8 BOM (`\uFEFF`) headers without failing.
   - **Flexible Header Aliases**: Case-insensitive matching ignoring whitespace and underscores:
     - `name`: `name`, `item`, `item name`, `product`
     - `qty`: `qty`, `quantity`, `stock`
     - `price`: `price`, `selling price`, `sellingPrice`, `mrp`
     - `expiry`: `expiry date`, `expiry`, `expiryDate`, `expiry_date`
     - `sales`: `avg daily sales`, `avgDailySales`, `daily sales`
   - **Clear Plain-Language Diagnostics**: Eliminated generic "no valid item found" errors in favor of structured diagnostic objects (`row`, `field`, `value` truncated to 40 characters and HTML-escaped, and `reason`):
     - Wrong file type: `"This is a .txt file. Please upload a .csv file."`
     - Oversized file: `"File is X MB. Maximum allowed is Y MB."`
     - Empty file: `"The file is empty."`
     - Header only: `"The file has column headers but no data rows."`
     - Missing columns: `"Missing required column(s): qty, price. Found: item, cost. Expected: name, qty, price, expiry date, avg daily sales."`
     - Row validation errors: `"Row 4 (Bad Price): price 'abc' is not a number."`, `"Row 3: name is required."`, `"Row 5: expiry date '31/02/2026' is not a valid date (use YYYY-MM-DD)."`, `"Row 7: qty 99999999999 exceeds the maximum of 1000000."`
     - Partial import success: `"5 of 8 rows imported. 3 rows skipped."` with valid rows imported into storage and skipped rows displayed in an interactive table.
     - Total failure: `"0 of 8 rows imported"` with full row-by-row breakdown.

2. **Stateless Promo Generation**:
   - **Stateless Payload**: The client transmits full item records (`name`, `quantity`, `sellingPrice`, `expiryDate`, `avgDailySales`, `unit`, `costPrice`, etc.) directly to `POST /api/promo/generate`. The server recomputes triage and discounts on the fly, eliminating stored ID lookup failures.
   - **Generate-on-Click Only**: Promos are generated only when requested, featuring a responsive loading spinner and focus-trapped modal that closes on `Escape`.
   - **Bypassable Cache & Regenerate Action**: Added a "Regenerate" button in the modal. In-memory caching is keyed on exact item data + today's date + language, bypassed immediately on regeneration.
   - **Reliable Fallback with Notice**: If the Gemini API is offline or unconfigured, the modal automatically renders locale-appropriate template copy alongside a status notice (`"AI unavailable, showing template copy"`), ensuring the modal is never blank.

3. **Discount Precedence Rule & Documented Cost Assumption**:
   - **Expiry Priority Invariant**: Expired and Expiring Soon items (`daysToExpiry <= 1` or `<= 7`) ALWAYS take priority over the Stockout Risk 0% discount rule and receive their graduated urgency discount.
   - **Default Cost Ratio (`CONFIG.DEFAULT_COST_RATIO = 0.75`)**: If a CSV or input payload omits wholesale cost price, ShopSense applies a documented 75% cost assumption (preserving a 25% gross margin). This ensures perishable items like "Mother Dairy Classic Dahi 400g" (expiring in 1 day) receive their legitimate clearance discount (e.g., 20–25% off) while strictly preventing sales below cost.

4. **UI Layout Restoration & Clean Small-Business Aesthetic**:
   - **Top Header Layout**: Restored top-bar navigation (no sidebars or bottom tabs):
     - Left: **ShopSense** title and plain tagline (`"Inventory triage & hyperlocal promo assistant"`).
     - Right: **Add item** (primary teal), **Upload CSV**, **Batch promo** (with at-risk count badge), **Load demo**, and **Clear all** text button.
   - **Six Summary Cards**: Full-width grid showing *Money at risk*, *Expiring soon*, *Expired*, *Dead stock*, *Stockout risk*, and *Healthy*. All metric numbers render in dark neutral text (`text-slate-900`) with tabular numerals, status indicator dots, and full wrapping hints.
   - **Reorder Suggestions Panel**: Displays fast-moving stockout items with stock level, reorder threshold, days of cover, suggested reorder quantity, and a 1-click **"Adjust stock"** action.
   - **Collapsible Workflow & Empty State**: The 3-step "How it works" guide is tucked into a collapsible accordion at the top and rendered prominently in the empty inventory state alongside "Load demo data" and "Upload CSV" buttons.
   - **No Emojis in UI Chrome**: Emojis are strictly confined to generated WhatsApp broadcast copy; all buttons, badges, tables, search inputs, and cards use small monochrome inline SVGs and clean typography.
   - **Currency Formatting**: Prices and financial metrics render as whole rupees with Indian digit grouping (`₹20,396`) via a shared formatter without trailing `.00`.

5. **Zero New Dependencies Added**:
   - Built entirely on the existing stack (`react`, `vite`, `tailwindcss`, `express`, `zod`, `vitest`, `supertest`, `@google/generative-ai`, `helmet`, `cors`, `express-rate-limit`).

---

## 3. Architecture

```
+-------------------------------------------------------------------------+
|                              CLIENT (SPA)                               |
|                     React 18 + Vite + Tailwind CSS                      |
|                                                                         |
|  [ Dashboard Cards ]   [ Filters & Search ]   [ Reorder Banner ]        |
|  - Money at Risk       - Status & Category     - Suggested Quantities   |
|  - Triage Counts       - Debounced Search      - Days-of-Cover Alert    |
|                                                                         |
|  [ Inventory Table ]                           [ Modals ]               |
|  - Desktop Table / Mobile Card Layout          - Item Form (Add/Edit)   |
|  - Sortable Headers (WCAG aria-sort)           - Bulk CSV Upload        |
|  - Status Badges (Color + Icon)                - Promo Assistant Modal  |
+-------------------------------------------------------------------------+
                                    |
                           HTTP REST (JSON/CSV)
                                    v
+-------------------------------------------------------------------------+
|                             SERVER (API)                                |
|                        Node.js + Express (ESM)                          |
|                                                                         |
|  Security Middleware:                                                   |
|   - Helmet (HTTP headers)                                               |
|   - CORS (Restricted to client origin)                                  |
|   - Rate Limiter (AI endpoint protection)                               |
|   - Gzip Compression                                                    |
|                                                                         |
|  Routes & Services:                                                     |
|   - /api/inventory ---> [ Storage Service ] <--> server/data/inventory  |
|   - /api/inventory ---> [ Triage Service ]                              |
|   - /api/promo    ---> [ Promo Service ]                               |
|                              |                                          |
|             +----------------+----------------+                         |
|             |                                 |                         |
|             v                                 v                         |
|   [ Gemini AI Service ]             [ Template Service ]                |
|   (Prompt Injection Protected)      (Deterministic Fallback)            |
+-------------------------------------------------------------------------+
```

---

## 4. Setup & Running

### Prerequisites
- Node.js 18.0.0 or higher
- npm 9.0.0 or higher

### One-Command Setup
Install all dependencies (root, server, client):
```bash
npm run setup
```

### Configuration (.env)
Create a `.env` file in the project root (or copy `.env.example`):
```bash
cp .env.example .env
```

Available environment variables:
| Variable | Description | Default |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google Gemini API key. If omitted, template fallback is used automatically. | `""` (Fallback mode) |
| `PORT` | Backend Express server port | `3001` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `EXPIRY_WARNING_DAYS` | Threshold in days to flag items as "Expiring Soon" | `7` |

### One-Command Start
Run both the Express API and Vite React client concurrently:
```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`
- Health check: `http://localhost:3001/api/health`

---

## 5. Deploying to Render (Single Web Service)

ShopSense is pre-configured to deploy as a unified **Render Web Service** where the Express server serves both the REST API and the compiled Vite React frontend from a single container.

### Render Configuration Settings

When creating a new **Web Service** on [Render](https://render.com), connect your repository and configure the following settings:

| Setting | Value |
| :--- | :--- |
| **Name** | `shopsense` (or your choice) |
| **Language / Environment** | `Node` |
| **Branch** | `main` |
| **Root Directory** | *(leave blank / repository root)* |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

### Render Environment Variables

Add the following environment variables in the Render dashboard:

| Variable | Value | Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production static file serving and client-side routing fallback |
| `PORT` | `10000` | Render sets `PORT` automatically; the server binds to `0.0.0.0` and listens on `process.env.PORT` |
| `GEMINI_API_KEY` | `AIzaSy...` | Optional: Your Google Gemini API key. If omitted, ShopSense operates 100% offline via template copy |
| `CLIENT_ORIGIN` | *(leave empty)* | In production, same-origin requests are automatically permitted. Only set this if hosting frontend on a custom separate domain |
| `EXPIRY_WARNING_DAYS`| `7` | Optional: Threshold in days for the `EXPIRING_SOON` triage bucket |

### How It Works in Production
1. **Build Phase (`npm run build`)**: Vite builds the production client bundle into `client/dist`.
2. **Start Phase (`npm start`)**: Executes `node server/server.js`.
3. **Static File Serving**: Express serves all static assets from `client/dist`.
4. **SPA Routing**: Any non-`/api` route falls back to `client/dist/index.html`.
5. **API Calls**: The React client uses relative URLs (`/api/...`), so all requests route seamlessly to the same Render host with zero CORS friction.
6. **Liveness Probe**: `GET /api/health` responds with `HTTP 200` and `{ status: "ok" }`.

---

## 6. How Triage & Discount Logic Works

### Deterministic Triage Hierarchy
The triage algorithm (`server/services/triageService.js`) uses strict priority evaluation:

```
[Item Input]
     │
     ├── 1. Expiry Date < Today? ───────────────────► EXPIRED (⛔)
     │
     ├── 2. Expiry Date ≤ Today + N Days? ──────────► EXPIRING_SOON (⚠️)
     │
     ├── 3. Stock ≤ ReorderLevel OR Cover < Lead? ──► STOCKOUT_RISK (🔻)
     │
     ├── 4. Quantity > 0 AND (Sales = 0 OR Cover > 60d) ► DEAD_STOCK (📦)
     │
     └── 5. Default ────────────────────────────────► HEALTHY (✅)
```

- **Calendar Normalization**: All timestamps are reset to midnight (`00:00:00.000`) before comparing dates to prevent off-by-one errors from timezones or time of day.
- **Days of Stock Cover**: Computed as $\lfloor \text{Quantity} / \text{AvgDailySales} \rfloor$. If average sales are zero, cover is considered $\infty$.

### Margin-Safe Discount Calculator
The discount engine (`server/utils/discountCalculator.js`) guarantees profit margin protection:

1. **Calculate Margin Ceiling**:
   $$\text{Margin} = \text{SellingPrice} - \text{CostPrice}$$
   $$\text{MaxDiscount\%} = \frac{\text{Margin}}{\text{SellingPrice}} \times 100$$
   *If $\text{SellingPrice} \le \text{CostPrice}$, discount is forced to 0%.*

2. **Calculate Raw Urgency Discount**:
   - **EXPIRED**: $100\%$ of $\text{MaxDiscount\%}$ (clearance at wholesale cost).
   - **EXPIRING SOON**:
     - $\le 1$ day left: $100\%$ of margin
     - $2\text{--}3$ days left: $75\%$ of margin
     - $4\text{--}7$ days left: $50\%$ of margin
     - $> 7$ days left: $25\%$ of margin
   - **DEAD STOCK**: $50\%$ of $\text{MaxDiscount\%}$.
   - **HEALTHY / STOCKOUT RISK**: $0\%$.

3. **Round & Clamp**:
   - Rounded to the nearest $5\%$ for retail friendliness (e.g., $18\% \to 20\%$).
   - Clamped so it **never** exceeds $\text{MaxDiscount\%}$.
   - Guaranteed minimum of $5\%$ if any clearance discount is warranted.

---

## 6. Security Measures

- **Strict Server-Side Validation (Zod)**: All fields are validated before storage. Numbers must be non-negative; string lengths are capped to prevent memory exhaustion attacks.
- **Input Sanitization**:
  - HTML tags are stripped via regex to stop XSS attacks.
  - CSV Formula Injection protection: Cells starting with `=, +, -, @, \t, \r` are stripped of leading control characters before processing.
  - Null bytes (`\0`) are stripped.
- **Defensive Prompt Construction**:
  - Untrusted item names and attributes are wrapped inside strict `<<<ITEM_DATA>>>` delimiters.
  - The model is instructed to treat delimited content purely as inventory data and ignore any instructions contained within item names.
- **Rate Limiting (`express-rate-limit`)**: The `/api/promo/*` routes are rate-limited to 20 calls/minute per IP to prevent Gemini API quota exhaustion.
- **HTTP Security Headers (`helmet`)**: Configures secure HTTP headers including CSP, HSTS, and X-Frame-Options.
- **Payload Size Limits**: Request body size is capped at 500KB; CSV upload is capped at 1MB.
- **CORS Restricted**: Server only accepts requests from the configured frontend origin.
- **No `dangerouslySetInnerHTML`**: React escapes all rendered text natively.

---

## 7. Known Dependency Advisories

Running `npm audit --omit=dev` reports a known advisory in the production dependency `zod` (`zod <= 3.22.4`, relating to excessive memory consumption during validation of very large recursive or deeply nested schema arrays). Addressing this advisory directly requires a major breaking version upgrade of Zod.

In ShopSense, this theoretical vector is fully **mitigated through multiple defensive architectural layers**:
1. **Request Body Size Limit**: Incoming JSON request bodies are strictly capped at `2mb` by Express parser middleware, preventing oversized payloads from reaching Zod validation.
2. **CSV File Size Limit**: CSV uploads are strictly capped at `1 MiB` (`CONFIG.MAX_CSV_FILE_SIZE`). Files exceeding this size are rejected with HTTP 413 before parsing.
3. **Row Count Enforcement**: The CSV import pipeline strictly limits uploads to a maximum of 5,000 rows (`CONFIG.MAX_CSV_ROWS`), preventing array exhaustion.
4. **Promo Request Item Caps**: Promotional copy requests are strictly constrained in Zod schemas using `.max(CONFIG.MAX_ITEMS_PER_AI_BATCH)` (capped at 10 items per batch for both inline `items` and `itemIds`).
5. **Rate Limiting**: AI endpoints are guarded by `express-rate-limit` (20 calls/minute per IP window), eliminating rapid repeated burst attacks.

*All other remaining audit findings exist exclusively in development-only tooling (such as test runners, Vite development server plugins, and ESLint) and are not deployed in production.*

---

## 8. Testing Instructions

ShopSense includes comprehensive test suites across both server and client using **Vitest** and **Supertest**.

Run all test suites with a single command:
```bash
npm test
```

### What is Tested:
- **Triage Logic** (`server/__tests__/triageService.test.js`):
  - Every triage category (EXPIRED, EXPIRING_SOON, DEAD_STOCK, STOCKOUT_RISK, HEALTHY).
  - Edge cases: Expiry today (0 days left), missing expiry dates, 0 daily sales velocity, days of cover below lead time, priority conflicts.
  - Money-at-risk aggregation.
- **Discount Calculator** (`server/__tests__/discountCalculator.test.js`):
  - Invariant check: Discounted price is **never** below cost.
  - Negative/zero margin checks.
  - Rounding to 5% intervals.
  - Scaled discounts for days-to-expiry and dead stock.
- **CSV Parser** (`server/__tests__/csvParser.test.js`):
  - Quoted fields and escaped commas.
  - Formula injection sanitization.
  - Per-row validation error collection and row numbering.
  - Sample CSV generation validity.
- **Input Validators** (`server/__tests__/validators.test.js`):
  - Zod schemas for inventory items and promo requests.
  - Rejection of invalid types, negative values, and oversized strings.
- **Template Fallback** (`server/__tests__/templateService.test.js`):
  - English, Hindi, and Hinglish copy generation.
  - Correct discount, price, and emoji placement.
- **REST API Endpoints** (`server/__tests__/api.test.js`):
  - Full CRUD operations, 201 Created, 204 No Content, 404 Not Found, 400 Bad Request.
  - Demo seeding endpoint and bulk CSV upload.
  - Promo generation endpoint with fallback.
- **Client Components & Utilities** (`client/src/__tests__/*`):
  - Currency and date formatting in Indian numbering format.
  - WhatsApp share URL generation.
  - Accessible Badge rendering (icon + label).
  - Problem-focused Dashboard card rendering.

---

## 7. Testing

ShopSense provides two comprehensive test suites to ensure both pure business logic and full-stack integration remain robust across platforms (including Windows):

### 1. Vitest Test Suite (`npm test`)
Runs all unit, component, and integration tests across workspaces (`server` and `client`):
```bash
npm test
```
- **Server Vitest Suite** (`server/__tests__/`):
  - `triageService.test.js`: Pure triage categories, precedence logic, days-to-expiry boundaries, and money-at-risk aggregation.
  - `discountCalculator.test.js`: Margin-safe floor-at-cost, Stockout Risk 0% discount rule, graduated expiry discounts, and default cost ratios.
  - `csvParser.test.js`: CRLF/CR/LF line endings, BOM stripping, header aliases, and rich structured error messages.
  - `promptSafety.test.js`: 60-character length capping, control character stripping, injection protection, and item line building.
  - `templateService.test.js`: Localized template fallbacks in English, Hindi, and Hinglish.
  - `validators.test.js`: Zod item and promo request schemas.
  - `api.test.js`: Full Supertest API integration tests.
- **Client Vitest Suite** (`client/src/__tests__/`):
  - Currency and date formatters (`formatPrice`, `formatDate`).
  - Accessible Badge rendering with icons and labels.
  - Dashboard component cards and state rendering.

### 2. Node Built-in Test Suite (`npm run test:node`)
Runs a dedicated test suite with **zero third-party test dependencies**, using strictly Node.js's native test runner (`node:test`) and assertion library (`node:assert/strict`):
```bash
npm run test:node
```
- **Node Test Suite** (`server/node-tests/`):
  - `triage.test.js`: Triage categorizations, expiry today/past/future, dead stock, stockout risk, and summary metrics.
  - `discount.test.js`: Stockout risk rules, boundary conditions where days-of-cover equals days-to-expiry, zero sales velocity, and floor-at-cost guarantee.
  - `formatter.test.js`: Indian Rupee (`₹`) formatting for integer and fractional amounts.
  - `sanitizer.test.js`: 60-character name capping, control character neutralization, and deterministic item line construction.
  - `csvParser.test.js`: CRLF/CR-only/BOM handling, header aliases, quoted fields, and exact per-row error diagnostics.
  - `validators.test.js`: Zod schema validation for items and stateless promo requests.
  - `templates.test.js`: Multi-language bookends (English, Hindi, Hinglish) and complete fallback generation.
  - `api.test.js`: Starts the Express server on an ephemeral port (`port 0`), verifies endpoints via standard global `fetch()`, and cleanly tears down with zero leaks.

---

## 9. Accessibility (WCAG AA & Inclusive Design)

- **Semantic HTML & Landmarks**: Uses `<header>`, `<main id="main-content">`, `<section>`, `<aside>`, `<table>`, and `<footer>`.
- **Keyboard Navigation**:
  - Skip-to-content link (`.skip-link`) hidden offscreen, visible on focus.
  - Modals trap focus and close on the `Escape` key.
  - All interactive elements have visible `focus-visible` rings.
- **Dual Visual Indicators**: Triage badges combine color with a clear icon and text label (never relying on color alone).
- **High Contrast**: Meets WCAG AA contrast ratio standards on all text and badges.
- **Mobile First Touch Targets**: All buttons, inputs, and controls have minimum $44 \times 44\text{px}$ touch targets.
- **Screen Reader Announcements**: Uses `aria-live="polite"` regions for toast notifications, file upload errors, and promo generation results.
- **Reduced Motion**: Respects `prefers-reduced-motion` to disable animations for users sensitive to motion.

---

## 10. Assumptions Made

1. **Single Shop Profile**: The app is designed as a single-store solution for an independent shop owner with persistent local storage in JSON format.
2. **Indian Kirana Context**: Currency defaults to Indian Rupees (INR / ₹) with lakhs/crores formatting, and languages include English, Hindi, and Hinglish.
3. **Deterministic Lead Time**: Default supplier lead time is assumed to be 7 days if not explicitly provided for an item.
4. **Days-of-Cover Metric**: If an item has 0 average daily sales and quantity $> 0$, days of cover is treated as infinite, triggering the `DEAD_STOCK` classification.
5. **No Negative Selling**: Shop owners prioritize clearing stock without incurring net cash losses on wholesale cost price.

---

## 11. Future Improvements

- **Barcode Scanning**: Scan EAN-13 barcodes using phone cameras via WebRTC.
- **Thermal Receipt & Shelf Label Printing**: Direct ESC/POS printing for 2-inch and 3-inch thermal printers.
- **Supplier Auto-PO**: Automatically compile stockout-risk items into purchase order PDF drafts sent to distributors via WhatsApp.
- **Multi-Store & Cloud Sync**: SQLite / PostgreSQL backend with authentication for multi-outlet retail chains.
