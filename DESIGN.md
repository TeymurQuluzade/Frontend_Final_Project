# ShopEase — Visual Design Specification

> **Status:** Canonical design reference for the ShopEase storefront and dashboards.
> **Stack:** React 19 · TypeScript · Tailwind CSS v4 · Ant Design v6 · Framer Motion · Lucide icons.
> **Scope:** Applies to every view — marketing, catalog, product, cart, auth, profile, shop, and admin — from `390px` to `1440px`.

---

## 1. Brand Direction & Aesthetic

**Modern Editorial Commerce.** ShopEase reads like a premium print catalogue rendered on a crisp digital canvas: airy light surfaces, confident deep-obsidian anchors, and restrained indigo→violet accents. Layouts should feel *curated and composed*, never like a template dump of identical gray cards.

### Guiding principles

| Principle | Meaning in practice |
| --- | --- |
| **Crisp light canvas** | `#f8fafc` page base, `#ffffff` elevated cards, generous whitespace between sections (`py-12`–`py-24`, `gap-6`–`gap-10`). |
| **Obsidian anchors** | Hero and footer use deep `slate-950`/obsidian-indigo fields with luminous gradient accents, giving the page a strong top/bottom frame. |
| **Tactile micro-interactions** | Every interactive element responds — hover lift, shadow growth, `whileTap` scale. No dead, static states. |
| **High-contrast typography** | Ink is `slate-900` on light surfaces; never low-contrast gray-on-gray body copy. |
| **Editorial hierarchy** | One dominant display headline per view, deliberate secondary metadata, tabular alignment for all numbers. |

### Anti-patterns (never ship these)

- ❌ Flat, unstyled card grids — every `grid` needs elevation, border, rounding, and a hover state.
- ❌ Low-contrast gray-on-gray text (e.g. `slate-400` body copy on `slate-100`).
- ❌ Static, un-animated interactive states — buttons, cards, tabs, and filters must have feedback.
- ❌ Generic "AI dashboard" look: uniform boxes with no focal hierarchy, no brand color, no rhythm.
- ❌ Full-width text walls — cap reading measure and use composition (bento, split hero, editorial columns).

---

## 2. Typography

### Primary font family

**`'Plus Jakarta Sans'`** everywhere — headings, body copy, Ant Design components, and Lucide-adjacent labels.

```css
/* src/index.css */
@theme {
  --font-sans: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system,
    'Segoe UI', Roboto, sans-serif;
}
```

Ant Design inherits the same family through `ConfigProvider`:

```tsx
// src/main.tsx
theme={{
  token: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    // …other tokens
  },
}}
```

### Hierarchy rules

| Role | Size / weight | Notes |
| --- | --- | --- |
| **Display / hero** | `text-4xl`–`text-6xl`, `font-extrabold`, `tracking-tight` (`-0.02em`) | Tight display tracking, high-contrast ink or white-on-obsidian. |
| **Section heading** | `text-2xl`–`text-3xl`, `font-bold`, `tracking-tight` | Always paired with a muted subhead / eyebrow meta line. |
| **Card title** | `text-base`–`text-lg`, `font-semibold` | May clamp to 2 lines (`line-clamp-2`). |
| **Body copy** | `text-sm`–`text-base`, `font-normal`, `leading-6`/`leading-7` | Secondary ink (`slate-600`) for supporting copy. |
| **Metadata / captions** | `text-xs`–`text-sm` | `slate-400`/`slate-500`; never used for primary reading text. |
| **Eyebrow / label** | `text-xs`, `font-semibold`, `uppercase`, `tracking-widest` | Often in indigo/violet accent. |

### Numeric typesetting

Apply **`tabular-nums`** to every number that aligns or changes — prices, discounts, cart totals, KPI metrics, ratings, order totals, and countdowns.

```tsx
<span className="text-2xl font-bold tabular-nums text-slate-900">$1,299.00</span>
<span className="text-xs font-medium tabular-nums text-emerald-600">−25%</span>
```

### Display tracking

```tsx
// Hero headline
<h1 className="text-4xl font-extrabold tracking-[-0.02em] text-white sm:text-5xl lg:text-6xl">
  Everything you love, delivered beautifully.
</h1>
```

---

## 3. Color Tokens & Surfaces

Define tokens semantically so components stay consistent. Prefer Tailwind utilities mapped to the palette below.

### Canvas & surfaces

| Token | Value | Usage |
| --- | --- | --- |
| `--canvas` | `#f8fafc` (slate-50) | Global page background (`bg-slate-50`). |
| `--surface` | `#ffffff` | Elevated cards, panels, sheets (`bg-white`). |
| `--surface-muted` | `#f1f5f9` (slate-100) | Inset fields, secondary panels, skeleton fills. |
| `--obsidian` | `#020617`/`#0b0724` (slate-950 → obsidian-indigo) | Hero and footer anchors. |
| `--glass` | `rgba(255,255,255,0.90)` + `blur` | Sticky headers (`.glass-nav`, `.glass-card`). |

Sticky header treatment: **`bg-white/90 backdrop-blur-md`** with a hairline bottom border and soft shadow on scroll.

```tsx
<header className="sticky top-0 z-50 glass-nav border-b border-slate-200/70">
  {/* … */}
</header>
```

```css
/* src/index.css — existing utility */
.glass-nav {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(18px) saturate(170%);
  -webkit-backdrop-filter: blur(18px) saturate(170%);
}
```

### Ink hierarchy

| Token | Value | Usage |
| --- | --- | --- |
| `--ink` | `#0f172a` (slate-900) | Primary headings and body text. |
| `--ink-secondary` | `#475569` (slate-600) | Supporting copy, descriptions. |
| `--ink-muted` | `#94a3b8` (slate-400) | Captions, placeholders, disabled meta. |
| `--ink-inverse` | `#f8fafc` / `#e2e8f0` | Text on obsidian/hero/footer surfaces. |

### Brand & semantic accents

| Token | Value | Usage |
| --- | --- | --- |
| `--brand` | `#4f46e5` (indigo-600) | Primary interactive accent, links, focus, primary buttons. |
| `--brand-2` | `#7c3aed` (violet-600) | Gradient partner for highlight text/buttons. |
| `--success` | `#10b981` (emerald-500) | Verified, delivered, discount/savings states. |
| `--warning` | `#f59e0b` (amber-500) | Ratings/stars, low-stock badges. |
| `--danger` | `#ef4444` (red-500) | Destructive actions, out-of-stock, errors. |
| `--border` | `#e2e8f0` (slate-200) | 1px hairline borders and dividers. |

### Signature gradient

```css
.text-gradient {
  background: linear-gradient(100deg, #6366f1 0%, #8b5cf6 45%, #d946ef 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

Use the indigo→violet→fuchsia gradient sparingly: brand marks, one hero accent, the scroll-progress bar, and primary CTA hover states — never on body text or large paragraphs.

### Borders & elevation

- **1px `#e2e8f0` borders** on cards and inputs; hover brightens to `slate-300`/indigo tint.
- **`rounded-2xl`** card geometry (pills and small chips use `rounded-full`; hero panels may use `rounded-3xl`).
- **Layered hover shadows:** `shadow-sm` at rest → `hover:shadow-xl` on lift, optionally tinted with indigo (`shadow-indigo-500/20`).
- **Tactile hover lift:** `hover:-translate-y-1` combined with shadow growth via the `.hover-glow`/.hover-glow-sm utilities.

```tsx
<article className="rounded-2xl border border-slate-200 bg-white shadow-sm hover-glow hover:shadow-xl transition">
  {/* … */}
</article>
```

### Contrast floor

All ink/background pairings must meet **WCAG AA** (≥ 4.5:1 body, ≥ 3:1 large text). `slate-400` is reserved for de-emphasized meta only, and only on `white`/`slate-50` — never for actionable or essential copy.

---

## 4. Motion & Component Choreography

Motion is part of the brand — subtle, physical, and fast. Duration budget: **~150–300ms** micro, **~280–400ms** page/section transitions.

### Page & scroll motion

- Wrap routed views in **`PageTransition`**, which renders a gradient scroll-progress bar (`scaleX` spring) and fades/slides page content.
- Respect **`prefers-reduced-motion`** at the CSS level; disable transform-based animation and smooth scrolling when requested.

```css
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Shared-element & reveal patterns

- **Shared `layoutId` pills** for active nav tabs, category filters, and toggle segments so the highlight glides between states.
- **Staggered card reveals** on grid entry using `staggerChildren` + `fadeUp`.
- **`whileTap={{ scale: 0.96 }}`** on buttons, chips, and card CTAs for tactile press feedback.

```tsx
{/* Staggered grid */}
<motion.ul
  initial="hidden"
  whileInView="show"
  viewport={{ once: true, margin: '-80px' }}
  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
  className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
>
  {items.map((item) => (
    <motion.li
      key={item.id}
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
      }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.96 }}
    >
      <ProductCard {...item} />
    </motion.li>
  ))}
</motion.ul>
```

```tsx
{/* Shared-layout active pill */}
<div className="relative inline-flex gap-1 rounded-full bg-slate-100 p-1">
  {filters.map((f) => (
    <button key={f.id} className="relative rounded-full px-4 py-1.5 text-sm font-medium">
      {active === f.id && (
        <motion.span
          layoutId="filter-pill"
          className="absolute inset-0 rounded-full bg-white shadow"
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
      <span className="relative z-10">{f.label}</span>
    </button>
  ))}
</div>
```

### Component sourcing

| Need | Source |
| --- | --- |
| Complex forms, modals, tables, date pickers, drawers, notifications | **Ant Design v6** — styled via `ConfigProvider` (`borderRadius: 12`, `colorPrimary: '#4f46e5'`). |
| Decorative hero accents, bento grids, marquees, animated beams, spotlight/aurora blocks | **shadcn registries** — `@shadcn`, `@magicui`, `@aceternity` (configured in `components.json`). Query the shadcn MCP before adding a decorative block. |
| Base primitives (Button, Card, Input, Dialog) | shadcn `new-york` style in `src/components/ui`, composed with `cn()` from `@/lib/utils`. |

Ant Design theme baseline:

```tsx
<ConfigProvider
  theme={{
    token: {
      colorPrimary: '#4f46e5',
      colorInfo: '#4f46e5',
      borderRadius: 12,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      colorBgLayout: '#f8fafc',
      wireframe: false,
    },
  }}
>
  <App />
</ConfigProvider>
```

**Selection rule:** reach for Ant Design when the component carries *behavioral complexity* (validation, virtualization, keyboard grids); reach for shadcn/Magic UI/Aceternity when the component is *editorial or expressive* (hero accents, bento layouts, marquee, animated showcases). Never mix two libraries for the same primitive.

---

## 5. Responsive & Accessibility Floor

### Responsive contract

Every view must adapt cleanly across the range below with **zero horizontal overflow**.

| Breakpoint | Width | Layout expectations |
| --- | --- | --- |
| `base` | **390px** | Single column, full-width cards, `px-4`, stacked hero, sticky bottom CTAs allowed. |
| `sm` | 640px | Two-up grids begin; hero copy scales up; filters become horizontal. |
| `md`/`lg` | 768–1024px | Sidebars appear (cart summary, filters); 3-up product grids; nav condenses. |
| `xl` | **1440px** | Max content width `max-w-7xl` (`1280px`) centered with generous gutters; 4-up grids. |

Rules:
- Container: `mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8`.
- Guard overflow with `overflow-x-clip` on the app shell and test at 390px/768px/1440px.
- Images use `aspect-*` + `object-cover`; text uses `min-w-0` + `truncate`/`line-clamp-*` inside flex rows.
- Tables switch to card/stacked layouts below `md`.

### Accessibility requirements

- **Keyboard focus:** every interactive element shows a visible focus ring — `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2`.
- **Contrast:** AA minimum for all text and UI boundaries; verify semantic accents (emerald/amber/red) on both `white` and `slate-50`.
- **Semantics:** one `<h1>` per view, ordered headings, landmarks (`header`/`main`/`footer`/`nav`), labeled icon-only buttons (`aria-label`).
- **Motion safety:** honor `prefers-reduced-motion`; never gate content or functionality behind animation.
- **Touch targets:** ≥ 44×44px; maintain `whileTap` feedback only as enhancement, not the sole affordance.
- **States:** expose hover, focus, active, disabled, loading, empty, and error states for every data-bound component.

---

## 6. Quick Reference — Tailwind Recipes

```tsx
// Page shell
<div className="relative flex min-h-screen flex-col overflow-x-clip bg-slate-50">
  <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
    {/* … */}
  </main>
</div>

// Elevated card
<article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl">
  <h3 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h3>
  <p className="mt-1 text-sm text-slate-600">{description}</p>
  <span className="mt-3 inline-block text-2xl font-bold tabular-nums text-slate-900">{price}</span>
</article>

// Primary CTA
<button className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.96]">
  Add to cart
</button>

// Status badges
<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">Delivered</span>
<span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">Only 3 left</span>
<span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">Out of stock</span>
```

---

## 7. Definition of Done (visual review)

- [ ] Typography uses `'Plus Jakarta Sans'`, tight display tracking, and `tabular-nums` on all numbers.
- [ ] Surfaces follow canvas/surface/ink tokens; no gray-on-gray body copy.
- [ ] Cards use `rounded-2xl`, 1px `slate-200` borders, and layered hover elevation.
- [ ] Every interactive element has hover/focus/active feedback; page transitions and staggered reveals are present.
- [ ] `prefers-reduced-motion` is respected.
- [ ] Layouts hold at **390px**, **768px**, and **1440px** with no horizontal scroll.
- [ ] Focus rings are visible and all text meets AA contrast.
