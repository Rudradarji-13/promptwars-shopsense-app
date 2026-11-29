# ShopSense Feature and Technical Inventory

## 1. Overview
ShopSense is an inventory triage and hyperlocal promotional assistant designed for independent neighborhood retail shops (such as grocery, kirana, bakeries, and pharmacies). It automatically identifies stock health risks and generates margin-safe promotional announcements and reorder suggestions without manual spreadsheet calculations.

## 2. Functional Features

### Inventory Management
- **Manual Add**: Create items with validation on name, category, quantity, unit, cost price, selling price, expiry date, average daily sales, and reorder level (`server/routes/inventory.js`, `client/src/components/ItemModal.jsx`).
- **Edit & Update**: Modify existing inventory items by ID with server-side Zod validation (`server/routes/inventory.js`, `client/src/components/ItemModal.jsx`).
- **Delete**: Remove single items or clear the entire inventory (`server/routes/inventory.js`, `client/src/components/InventoryTable.jsx`).
- **Search**: Case-insensitive instant filtering across item name and category (`client/src/components/InventoryTable.jsx`).
- **Filter**: Filter inventory list by triage status category (`ALL`, `EXPIRED`, `EXPIRING_SOON`, `STOCKOUT_RISK`, `DEAD_STOCK`, `HEALTHY`) (`client/src/components/InventoryTable.jsx`).
- **Sort**: Multi-column ascending and descending sorting by name, category, quantity, selling price, cost price, expiry date, sales velocity, or triage status (`client/src/components/InventoryTable.jsx`).

### CSV Bulk Upload
- **Accepted Columns and Aliases**: Header matching is case-insensitive and ignores spaces and underscores (`server/utils/csvParser.js`):
  - `name`: `name`, `item`, `itemname`, `product`
  - `qty`: `qty`, `quantity`, `stock`
  - `price`: `price`, `sellingprice`, `mrp`
  - `expiry`: `expirydate`, `expiry`, `expirationdate`, `expdate`
  - `sales`: `avgdailysales`, `avgdaily_sales`, `dailysales`, `sales`
  - `cost`: `costprice`, `cost`, `wholesale`, `cost_price`
  - `category`: `category`, `cat`, `type`
  - `unit`: `unit`, `uom`
  - `reorder`: `reorderlevel`, `reorder`, `minstock`, `reorder_level`
  - `leadtime`: `leadtimedays`, `leadtime`
- **File Constraints**: Maximum file size is 1 MiB (`CONFIG.MAX_CSV_FILE_SIZE` in `server/config.js`); maximum row limit is 5,000 data rows (`CONFIG.MAX_CSV_ROWS` in `server/config.js`, checked in `server/routes/inventory.js`).
- **Line-Ending and BOM Handling**: Strips UTF-8 BOM (`\uFEFF`) and handles `\r\n` (CRLF), `\r` (CR), and `\n` (LF) (`server/utils/csvParser.js`). Supports quoted values containing commas (`server/utils/csvParser.js`).
- **Per-Row Error Reporting**: Detailed structured diagnostic objects returning row index, offending column, truncated and escaped value, and human-readable reason (`server/utils/csvParser.js`, `client/src/components/CsvUpload.jsx`). Partial uploads import valid items while detailing skipped rows.
- **Sample CSV**: Endpoint `GET /api/inventory/csv/sample` provides a downloadable CSV template with pre-filled valid Kirana examples (`server/routes/inventory.js`, `server/utils/csvParser.js`).

### Automatic Stock Triage
Implemented in `server/services/triageService.js` with precedence-based deterministic logic:
1. **EXPIRED**: Past expiration date (`daysToExpiry < 0`).
2. **EXPIRING_SOON**: Expiration date falls within 0 to `CONFIG.EXPIRY_WARNING_DAYS` (default 7 days).
3. **STOCKOUT_RISK**: Stock is positive and either `quantity <= reorderLevel` or `daysCover < leadTimeDays` (default lead time: 7 days).
4. **DEAD_STOCK**: Quantity $> 0$ and either `avgDailySales == 0` or `daysCover > CONFIG.DEAD_STOCK_DAYS_THRESHOLD` (default 60 days).
5. **HEALTHY**: Items meeting none of the risk conditions.

### Dashboard Summary Cards
Implemented in `client/src/components/Dashboard.jsx` and `server/services/triageService.js`:
- **Money at Risk**: Sum of wholesale acquisition cost value locked in at-risk stock: $\sum (\text{costPrice} \times \text{quantity})$ for items in `EXPIRED`, `EXPIRING_SOON`, and `DEAD_STOCK`.
- **Expiring Soon**: Count of items expiring within 7 days.
- **Expired**: Count of items past expiration date.
- **Dead Stock**: Count of slow/non-moving items with $> 60$ days cover or zero velocity.
- **Stockout Risk**: Count of items below reorder threshold or lead time cover.
- **Healthy**: Count of well-stocked, active items.

### Reorder Suggestions
Implemented in `client/src/components/ReorderSuggestions.jsx`:
- Identifies items tagged with `STOCKOUT_RISK`.
- Suggestion formula: $\max(\text{reorderLevel} \times 2 - \text{quantity}, \text{reorderLevel})$.
- Provides an inline stock adjustment shortcut to update quantities directly.

### Discount Calculation
Implemented in `server/utils/discountCalculator.js`:
- **Floor at Cost**: Discounted price is strictly capped at cost price ($\text{SellingPrice} \times (1 - \text{Discount}) \ge \text{CostPrice}$). If selling price $\le$ cost price, discount is 0%.
- **Stockout Risk Rule**: If an item is classified as `STOCKOUT_RISK` and will sell out before its expiry date (`daysCover <= daysToExpiry`), suggested discount is 0%.
- **Expiry Priority**: Items in `EXPIRED` or `EXPIRING_SOON` always receive clearance discounts regardless of stockout level.
- **Default Cost Ratio**: If cost price is missing or zero, cost is assumed to be 75% of selling price (`CONFIG.DEFAULT_COST_RATIO`), preserving a 25% gross margin floor.
- **Graduated Steps**: 100% of available margin for expired items or $\le 1$ day to expiry; 75% margin for 2-3 days; 50% margin for 4-7 days or dead stock; 25% margin for $> 7$ days expiring soon. Rounded to nearest 5%.

### Promo Generation
Implemented in `server/services/promoService.js`, `server/services/templateService.js`, `server/utils/promoFormatter.js`, and `client/src/components/PromoModal.jsx`:
- **Channels**: Generates WhatsApp broadcast messages and printable in-store shelf talkers.
- **Languages**: Supports English, Hindi, and Hinglish.
- **Code-Built Item Lines**: Model does not format items; lines are strictly compiled in software:
  - Discounted item: `• Name: X% OFF, ₹sale (was ₹orig)`
  - Full-price item (0% discount): `• Name: ₹price`
- **Strict Role Separation**: Gemini generates only a 1-line opening hook and 1-line closing call to action.
- **Actions**: One-click copy to clipboard, dynamic `https://wa.me/?text=` URL encoding for instant WhatsApp sharing, and regeneration toggle.

### Template Fallback
Implemented in `server/services/templateService.js`:
- Deterministic dictionary of localized openings, closings, shelf headers, and footers across English, Hindi, and Hinglish.
- Activates automatically if `GEMINI_API_KEY` is not provided, if the API call times out, or if the model response fails schema validation.

### Demo Data and Empty State
- **Demo Seeding**: `POST /api/inventory/demo` loads 18 realistic Indian Kirana products covering all 5 triage states (`server/data/demoData.js`, `server/routes/inventory.js`).
- **Empty State**: Displays an onboarding screen with buttons to load demo data, upload a CSV, or download sample CSV (`client/src/components/EmptyState.jsx`).

## 3. AI Integration
- **Model**: Google Gemini 1.5 Flash (`gemini-1.5-flash`), configured via `@google/generative-ai` SDK (`server/config.js`, `server/services/aiService.js`).
- **Prompt Isolation**: Item names are sanitized, wrapped in `<<<ITEM_DATA>>>` delimiters, and declared strictly as untrusted data (`server/services/aiService.js`).
- **Output Constraints**: Prompt instructs model to return strictly a JSON object `{"opening": "...", "closing": "..."}` with no product names, prices, or discounts.
- **Response Parsing**: `parseAIResponse` strips code blocks, validates JSON syntax, and confirms required string keys (`server/services/aiService.js`).
- **Batching**: Supports up to 10 items per batch request (`CONFIG.MAX_ITEMS_PER_AI_BATCH`).
- **Caching**: In-memory SHA-256 cache keyed on `date + language + itemAttributes`, bypassable via `regenerate: true` (`server/services/aiService.js`).
- **Timeout and Fallback**: Returns `null` on network errors, invalid JSON, or missing API key, triggering immediate template fallback (`server/services/promoService.js`).

## 4. Technology Stack

| Scope | Package / Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| Runtime | Node.js | >= 18.0.0 (tested on v22.17.0) | JavaScript runtime environment |
| Root | concurrently | ^9.1.0 | Run client and server concurrently in development |
| Root | eslint | ^8.56.0 | Static code analysis and linting |
| Root | prettier | ^3.2.0 | Code formatting |
| Server | express | ^4.18.2 | HTTP web server and REST API framework |
| Server | @google/generative-ai | ^0.21.0 | Official Gemini API SDK |
| Server | zod | ^3.22.0 | Schema validation for API payloads |
| Server | helmet | ^7.1.0 | HTTP security headers |
| Server | cors | ^2.8.5 | Cross-Origin Resource Sharing control |
| Server | compression | ^1.7.4 | Gzip/deflate response compression |
| Server | express-rate-limit | ^7.1.0 | Request rate limiting for AI routes |
| Server | dotenv | ^16.4.0 | Environment variable management |
| Server | uuid | ^9.0.0 | UUID generation for inventory records |
| Server (Dev) | vitest | ^1.2.0 | Unit and integration test runner |
| Server (Dev) | supertest | ^6.3.0 | HTTP endpoint test assertions |
| Client | react | ^18.2.0 | UI component library |
| Client | react-dom | ^18.2.0 | DOM rendering for React |
| Client (Dev) | vite | ^5.0.0 | Frontend build tool and dev server |
| Client (Dev) | @vitejs/plugin-react | ^4.2.0 | Fast Refresh and JSX support |
| Client (Dev) | tailwindcss | ^3.4.0 | Utility-first CSS styling framework |
| Client (Dev) | postcss & autoprefixer | ^8.4.0 / ^10.4.0 | CSS processing and vendor prefixing |
| Client (Dev) | @testing-library/react | ^14.1.0 | React DOM testing utilities |
| Client (Dev) | @testing-library/jest-dom | ^6.2.0 | DOM matchers for assertions |
| Client (Dev) | jsdom | ^23.2.0 | Headless browser environment for client tests |

## 5. Architecture

### Folder Structure
- `client/`: Single-page React application.
  - `src/components/`: Modular UI views (Dashboard, InventoryTable, ItemModal, CsvUpload, PromoModal, ReorderSuggestions, Badge, EmptyState).
  - `src/hooks/`: React hooks for inventory state and API synchronization (`useInventory.js`).
  - `src/utils/`: Client-side formatters (`formatters.js`) and API fetch client (`api.js`).
  - `src/constants.js`: UI categories, languages, and triage badge visual configs.
- `server/`: Express backend.
  - `data/`: Local storage (`inventory.json`) and demo fixtures (`demoData.js`).
  - `middleware/`: Error handling (`errorHandler.js`) and AI rate limiting (`rateLimiter.js`).
  - `node-tests/`: Native `node:test` test suite without third-party dependencies.
  - `__tests__/`: Vitest test suite with Supertest integration tests.
  - `routes/`: Express routers (`inventory.js`, `promo.js`).
  - `services/`: Business logic (`triageService.js`, `discountService.js`, `promoService.js`, `templateService.js`, `aiService.js`, `storageService.js`).
  - `utils/`: Helpers for parsing (`csvParser.js`), formatting (`promoFormatter.js`), sanitizing (`sanitizer.js`), and schema validation (`validators.js`).

### Request Flow
1. User interacts with UI component in browser.
2. Hook `useInventory.js` executes fetch via `client/src/utils/api.js` using relative path `/api/...`.
3. Express server processes request through Helmet, CORS, Compression, and JSON body parsing middleware.
4. Route handler validates payload against Zod schema (`server/utils/validators.js`).
5. Business service executes deterministic calculation (triage, discount, or CSV parsing).
6. Result is persisted to `server/data/inventory.json` via atomic file operations (`server/services/storageService.js`).
7. JSON response returned to client; React updates state and rerenders UI.

### Production Serving & Persistence
- When built or in `NODE_ENV=production`, Express serves static assets from `client/dist`.
- Any non-`/api` GET route serves `client/dist/index.html` for client-side routing.
- Data is stored on disk in JSON format (`server/data/inventory.json`) using an in-memory fallback if file system access fails.

### API Endpoints

| Method | Path | Purpose | Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check | None |
| `GET` | `/api/inventory` | Retrieve items with triage status and metrics | None |
| `POST` | `/api/inventory` | Create new inventory item | Zod `itemSchema` |
| `PUT` | `/api/inventory/:id` | Update inventory item | Zod `itemSchema` |
| `DELETE` | `/api/inventory/:id` | Delete item by ID | URL parameter string |
| `DELETE` | `/api/inventory` | Clear entire inventory | None |
| `POST` | `/api/inventory/demo` | Reset and load 18 seed items | None |
| `GET` | `/api/inventory/csv/sample` | Download sample CSV file | None |
| `POST` | `/api/inventory/csv` | Bulk upload CSV file | Type, size (<1MB), max rows (5000), column aliases, row validator |
| `POST` | `/api/promo/generate` | Generate promo copy (AI / template fallback) | Rate limit (20/min), Zod `promoRequestSchema` (max 10 items) |

## 6. Security Measures
- **Input Validation**: Strict Zod schemas validating field presence, non-negative numbers, type constraints, and string lengths (`server/utils/validators.js`).
- **HTTP Security Headers**: `helmet()` sets standard secure headers (`server/server.js`).
- **CORS Rules**: In development, restricted to configured client origin; in production, allows same-origin requests and optional `CLIENT_ORIGIN` (`server/server.js`).
- **Rate Limiting**: `express-rate-limit` enforces 20 requests per minute per IP on `/api/promo` routes (`server/middleware/rateLimiter.js`).
- **Body & Upload Limits**: Express JSON parser body limit set to `2mb`; CSV upload size capped at `1 MiB` (`CONFIG.MAX_CSV_FILE_SIZE`).
- **CSV Sanitization**: CSV formula injection prefixes (`=`, `+`, `-`, `@`) are stripped from string fields (`server/utils/sanitizer.js`).
- **HTML Stripping**: HTML tags and script elements stripped via regex sanitization (`server/utils/sanitizer.js`).
- **Output Escaping**: React escapes all rendered string variables by default.
- **Prompt Injection Defense**: Untrusted item names wrapped in `<<<ITEM_DATA>>>` delimiters, explicitly instructed to treat contents as data, stripped of control characters (`\n`, `\r`, `\t`, `\0`), and capped at 60 characters (`server/utils/promoFormatter.js`, `server/services/aiService.js`).
- **Secrets Management**: Sensitive keys stored in `.env`, omitted in client code, and excluded via `.gitignore`.
- **Known Dependency Advisories**: Zod array advisory (GHSA-mrhx-c7xc-m3w5) mitigated via request body size limit (`2mb`), file size limit (`1 MiB`), CSV row count limit (`5000`), and array item cap (`.max(10)`).

## 7. Performance and Efficiency
- **Memoization**: Client-side sorting and filtering memoized via React `useMemo` (`client/src/components/InventoryTable.jsx`).
- **AI Response Caching**: In-memory SHA-256 hash caching of AI promo responses keyed on items, language, and date (`server/services/aiService.js`).
- **Compression**: HTTP response compression via `compression` middleware (`server/server.js`).
- **Batch Processing**: Up to 10 items grouped into a single Gemini prompt or template compilation (`server/services/promoService.js`).
- **Asynchronous File I/O**: Inventory reads and writes use non-blocking `node:fs/promises` (`server/services/storageService.js`).

## 8. Testing

### Test Suites and Verification
- **Linter**: ESLint (`npm run lint`) passes with **0 errors, 0 warnings**.
- **Node Native Suite** (`npm run test:node`): Uses `node:test` and `node:assert/strict`. **61 tests pass** across 12 suites (0 failures).
- **Vitest Across Workspaces** (`npm test`): Uses `vitest` and `supertest`. **95 tests pass** across 10 test files (83 server tests, 12 client tests). Total test suite count: 156 tests passing.

### Test Coverage Files
- `server/node-tests/triage.test.js`: Pure triage categories, precedence logic, zero velocity, expiry today.
- `server/node-tests/discount.test.js`: Floor-at-cost, stockout risk 0% discount, expired discounts, boundary conditions.
- `server/node-tests/formatter.test.js`: Indian Rupee (`₹`) formatting for integer and decimal values.
- `server/node-tests/sanitizer.test.js`: 60-character capping, control character removal, deterministic item line building.
- `server/node-tests/csvParser.test.js`: CRLF/CR/LF endings, BOM stripping, header aliases, exact error messages.
- `server/node-tests/validators.test.js`: Item schema and promo request schema validation.
- `server/node-tests/templates.test.js`: Template bookends for English, Hindi, and Hinglish.
- `server/node-tests/api.test.js`: Ephemeral port server startup, HTTP endpoint verification using native `fetch`.
- `server/__tests__/triageService.test.js`: Vitest coverage of triage rules and money-at-risk aggregation.
- `server/__tests__/discountCalculator.test.js`: Vitest coverage of discount bounds and margins.
- `server/__tests__/csvParser.test.js`: Vitest coverage of CSV importing and row validations.
- `server/__tests__/promptSafety.test.js`: Vitest coverage of prompt safety, name sanitization, and line formatting.
- `server/__tests__/templateService.test.js`: Vitest coverage of template fallback outputs.
- `server/__tests__/validators.test.js`: Vitest coverage of Zod schemas.
- `server/__tests__/api.test.js`: Supertest API integration tests covering CRUD, CSV, and promo routes.
- `client/src/__tests__/formatters.test.js`: Currency and date formatting in Indian locale.
- `client/src/__tests__/Badge.test.jsx`: Badge rendering and icon verification.
- `client/src/__tests__/Dashboard.test.jsx`: Dashboard metrics and card rendering.

### Test Commands
- Full test suite: `npm test`
- Node native test suite: `npm run test:node`
- Code linter: `npm run lint`

## 9. Accessibility
- **Semantic Structure & Landmarks**: HTML markup includes `<header>`, `<main id="main-content">`, `<nav>`, `<section>`, `<aside>`, and `<table>`.
- **Skip Link**: Includes off-screen skip link (`.skip-link`) visible on focus to bypass navigation (`client/src/App.jsx`).
- **Focus Management**: Modals feature focus trapping and close on `Escape` key press (`client/src/components/PromoModal.jsx`, `client/src/components/ItemModal.jsx`, `client/src/components/CsvUpload.jsx`).
- **Visible Focus Rings**: Interactive buttons, links, and form fields use visible `focus:ring-2` outlines.
- **Dual Visual Indicators**: Status badges combine distinct color backgrounds with text labels and specific unicode icons (`⛔`, `⚠️`, `🔻`, `📦`, `✅`), avoiding reliance on color alone (`client/src/components/Badge.jsx`).
- **Color Contrast**: Complies with WCAG AA standard contrast ratios across typography and badges.
- **Touch Targets**: Minimum interactive touch area of 44x44px on mobile buttons and inputs.
- **Reduced Motion**: Respects `prefers-reduced-motion` settings in Tailwind CSS.
- **Live Regions**: Toast alerts and error banners use `aria-live="polite"` for screen reader announcements (`client/src/components/Toast.jsx`).

## 10. Deployment
- **Platform**: Configured for Render as a unified Web Service.
- **Build Command**: `npm install && npm run build` (compiles Vite client bundle to `client/dist`).
- **Start Command**: `npm start` (executes `node server/server.js`).
- **Health Check Path**: `/api/health`.
- **Environment Variables**:
  - `NODE_ENV`: `production`
  - `PORT`: Automatically assigned by Render (server binds to `0.0.0.0`)
  - `GEMINI_API_KEY`: Optional; triggers template fallback when absent
  - `CLIENT_ORIGIN`: Optional extra allowed origin
  - `EXPIRY_WARNING_DAYS`: Default 7
- **Production Server Behavior**: Express serves static assets from `client/dist` and falls back to `index.html` for client-side routing on all non-`/api` routes.

## 11. Problem Statement Mapping

| Problem in Brief | Feature That Addresses It | Implemented In |
| :--- | :--- | :--- |
| Dead stock tying up working capital | Automated `DEAD_STOCK` classification for items with $>60$ days cover or zero sales velocity, paired with clearance discount calculation | `server/services/triageService.js`, `server/utils/discountCalculator.js` |
| Missed expiry dates and perishable losses | `EXPIRING_SOON` and `EXPIRED` triage warnings, money at risk summary metric, and graduated clearance discount calculation | `server/services/triageService.js`, `server/utils/discountCalculator.js` |
| Stockouts of fast-moving staples | `STOCKOUT_RISK` detection when stock is below lead time or reorder point, with automated reorder quantity suggestions | `server/services/triageService.js`, `client/src/components/ReorderSuggestions.jsx` |
| Fragmented manual paper or spreadsheet inventory tracking | Web-based CRUD inventory interface with search, multi-column sort, status filtering, and bulk CSV import with alias matching | `client/src/components/InventoryTable.jsx`, `server/routes/inventory.js`, `server/utils/csvParser.js` |
| Lack of copywriting time/skills for WhatsApp or store promos | AI-assisted and template-backed promotional copy generator in English, Hindi, and Hinglish with one-click copy and WhatsApp sharing | `server/services/promoService.js`, `server/services/aiService.js`, `server/services/templateService.js`, `client/src/components/PromoModal.jsx` |
| Risk of selling below wholesale cost during manual discounts | Deterministic floor-at-cost margin calculator that prevents discounts from pricing items below cost price | `server/utils/discountCalculator.js` |

## 12. Known Gaps and Future Improvements
- **Persistent Database**: Currently uses local file-based JSON storage (`inventory.json`), which resets if container instances are destroyed without persistent disks.
- **Authentication**: Single-tenant application without multi-user accounts, passwords, or shop profiles.
- **Barcode Scanning**: Inventory input requires manual typing or CSV upload; optical barcode scanning is not implemented.
- **Direct Receipt/Label Printing**: Shelf signs must be copied or printed from the browser window; ESC/POS thermal printer integration is not implemented.
- **Supplier Ordering Integration**: Reorder quantities are suggested on screen but cannot be automatically transmitted to suppliers via EDI or WhatsApp drafts.
