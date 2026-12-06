# AGENTS.md — ShopEase Engineering & Visual Quality Contract

> **Persistent contract for all contributors and AI agents working in this repository.**
> Read this file before touching code. It defines non-negotiable architecture, design, QA, and build rules for the ShopEase monorepo. When in doubt, preserve existing behavior and match `DESIGN.md`.

---

## 1. Project Layout & Stack Context

ShopEase is a monorepo with two applications at the repository root:

### `backend/` — API & data layer

- **Runtime:** Node.js + Express 5 (`server.js`), CommonJS.
- **ORM / DB:** Prisma 6 + PostgreSQL (`prisma/schema.prisma`; models: `User`, `Category`, `Product`, `Order`, `Review`, `ContactMessage`).
- **Auth:** JWT issued in an **httpOnly `auth` cookie** (`utils/authCookie.js`); `middleware/auth.js` reads the cookie first and falls back to a `Bearer` header. A CSRF guard protects cookie-authenticated state changes.
- **Roles:** exactly `user`, `shop`, `admin` (default `user`; `adminOnly` / `shopOrAdmin` middleware in `middleware/auth.js`).
- **Routes:** `auth`, `cart`, `categories`, `contact`, `orders`, `products`, `profile`, `reviews`, `users`.
- **Per-user cart:** stored as JSON on the `User` record (`cart Json @default("[]")`) and synced through `routes/cart.js`.
- **Dynamic categories:** first-class `Category` model and `routes/categories.js`; never hard-code the category list in the UI.
- **Scripts:** `npm run dev` (nodemon), `npm start`, `npm run seed`.

### `frontend/` — Storefront & dashboards

- **Core:** React 19 + TypeScript, **Vite 8**.
- **Styling:** **Tailwind CSS v4** (CSS-first via `@import "tailwindcss"` + `@theme` in `src/index.css`) and **Ant Design v6** (themed in `src/main.tsx` via `ConfigProvider`, `colorPrimary: '#4f46e5'`, `borderRadius: 12`).
- **State / data:** Redux Toolkit + RTK Query (`src/store/api/apiSlice.ts`), Redux slices for auth and cart.
- **Motion / icons:** Framer Motion (`PageTransition`, `AnimatePresence`) and Lucide React.
- **shadcn:** `components.json` (new-york, Tailwind v4, `@/` aliases) with registries `@magicui` and `@aceternity`.
- **Scripts:** `npm run dev`, **`npm run build` (`tsc -b && vite build`)**, `npm run lint` (oxlint), `npm run preview`.

### Hard invariants — never break these when updating UI

- **Preserve backend contracts:** do not rename routes, payload fields, or response shapes without updating both sides in lockstep. Treat the API surface as a public contract.
- **Preserve role permissions:** `user` = shop/browse/cart/orders/profile; `shop` = manage own products/orders; `admin` = full access (users, roles, categories, all orders, replies). Mirror the backend guards in the frontend (`ProtectedRoute`, `AdminRoute`, `ShopRoute`) — never expose UI actions a role cannot perform.
- **Preserve httpOnly cookie auth:** never move the auth token into `localStorage` or expose it to JS. Send requests with `credentials: 'include'` (already configured in RTK Query) and respect the CSRF guard.
- **Preserve per-user cart sync:** cart mutations go through the cart API / `CartSync`; do not introduce a divergent local-only cart that desyncs on login or reload.
- **Preserve dynamic categories:** fetch categories from the API; never hard-code or seed a static list in components.

---

## 2. Mandatory Frontend Design Workflow

Before writing or reshaping **any** UI, complete these steps:

1. **Load the `frontend-design` skill** to get the current design guidance.
2. **Read `DESIGN.md`** in the repository root. Every page must match ShopEase's **"Modern Editorial Commerce"** system:

   | Token | Value / Rule |
   | --- | --- |
   | Font | **`'Plus Jakarta Sans'`** everywhere |
   | Canvas | **`#f8fafc`** (slate-50); white elevated cards |
   | Ink | **`#0f172a`** primary, `#475569` secondary, `#94a3b8` muted |
   | Primary accent | **`#4f46e5`** (indigo-600); violet `#7c3aed` gradient partner |
   | Numbers | **`tabular-nums`** on all prices, discounts, cart totals, KPIs |
   | Sticky header | **`.glass-nav`** (`bg-white/90 backdrop-blur-md`) |
   | Container | **`max-w-7xl`** centered with `px-4 sm:px-6 lg:px-8` |
   | Cards | **`rounded-2xl`**, 1px `slate-200` border, layered hover elevation |
   | Motion | Tactile hover/`whileTap={{ scale: 0.96 }}`, staggered reveals, shared `layoutId`; honor `prefers-reduced-motion` |

3. **Search the component registries before building complex motion primitives from scratch.** For decorative hero sections, bento grids, text highlights (text-generate/spotlight), marquees, animated beams, or interactive visual blocks, use the **`shadcn` MCP server** to query **`@shadcn`**, **`@magicui`**, and **`@aceternity`** first. Compose with `cn()` from `@/lib/utils`.
4. **Never ship** flat unstyled card grids, low-contrast gray-on-gray text, or static un-animated interactive states (see `DESIGN.md` anti-patterns).

---

## 3. Mandatory Visual QA with Playwright MCP

After **any** UI or styling change, verify visually before concluding:

1. Ensure the frontend dev server is running (`npm run dev` → **`http://localhost:5173`**; start it if needed).
2. Use the **`playwright` MCP server** to open the app and exercise the affected routes.
3. Capture screenshots at both viewports:
   - **Desktop: `1440x900`**
   - **Mobile: `390x844`**
4. Verify and fix before reporting done:
   - **Zero horizontal overflow** at both widths (`document.documentElement.scrollWidth <= clientWidth`).
   - **Zero console errors** (capture `console` and `pageerror` events; no failed requests caused by the change).
   - **Spacing, alignment, and contrast** match `DESIGN.md`; hover/focus/active and reduced-motion states behave.
   - Long lists/tables/images do not break the grid; text truncates instead of overflowing.

> Do not claim a UI change is complete without the screenshots and checks above. If the dev server or MCP is unavailable, state that explicitly instead of skipping the step.

---

## 4. Build & Type Safety Check

- After **frontend** edits, run from `frontend/`:

  ```bash
  npm run build   # tsc -b && vite build
  ```

- The build must complete with **zero TypeScript errors**. Fix all errors introduced by your change. Do not suppress them with `any`, `@ts-ignore`, or by loosening `tsconfig` (which enforces `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`).
- When dependencies change, keep `package.json` and `package-lock.json` in sync (use `npm install`, not hand-editing versions).
- For backend changes, at minimum boot the server and verify the touched routes; run `npx prisma generate` / `npx prisma migrate` only when the schema changes, and never commit secrets.

---

## 5. Change Checklist (definition of done)

- [ ] Loaded `frontend-design` skill and read `DESIGN.md` before UI work.
- [ ] Queried `@shadcn` / `@magicui` / `@aceternity` via shadcn MCP for decorative/motion blocks.
- [ ] Backend contracts, role permissions, httpOnly cookie auth, per-user cart sync, and dynamic categories preserved.
- [ ] Visual QA captured via Playwright MCP at `1440x900` and `390x844`; zero console errors, zero horizontal overflow.
- [ ] `npm run build` passes with zero TypeScript errors.
- [ ] No secrets committed; no unrelated files modified.
