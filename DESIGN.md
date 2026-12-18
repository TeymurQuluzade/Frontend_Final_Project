# ShopEase — Visual Design Specification

> **Status:** Canonical design reference for the ShopEase storefront and dashboards.
> **Stack:** React 19 · TypeScript · Tailwind CSS v4 · Ant Design v6 · Framer Motion · Lucide icons.
> **Scope:** Applies to every view — marketing, catalog, product, cart, auth, profile, shop, and admin — from `390px` to `1440px`.

---

## 1. Brand Direction & Aesthetic

**Modern Editorial Commerce.** ShopEase reads like a premium print catalogue rendered on a warm digital canvas: airy light surfaces, confident deep-warm-charcoal anchors, and restrained terracotta→amber accents. Layouts should feel *curated and composed*, never like a template dump of identical gray cards.

### Guiding principles

| Principle | Meaning in practice |
| --- | --- |
| **Crisp light canvas** | `#faf8f5` page base, `#f3efe8` elevated cards, generous whitespace between sections (`py-12`–`py-24`, `gap-6`–`gap-10`). |
| **Warm anchors** | Hero and footer use deep `#1c1917` charcoal fields with luminous gradient accents, giving the page a strong top/bottom frame. |
| **Tactile micro-interactions** | Every interactive element responds — hover lift, shadow growth, `whileTap` scale. No dead, static states. |
| **High-contrast typography** | Ink is `#1c1917` on light surfaces; never low-contrast gray-on-gray body copy. |
| **Editorial hierarchy** | One dominant display headline per view, deliberate secondary metadata, tabular alignment for all numbers. |

### Anti-patterns (never ship these)

- ❌ Flat, unstyled card grids — every `grid` needs elevation, border, rounding, and a hover state.
- ❌ Low-contrast gray-on-gray text (e.g. warm-muted body copy on soft stone).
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
| **Body copy** | `text-sm`–`text-base`, `font-normal`, `leading-6`/`leading-7` | Secondary ink (`#6b6056`) for supporting copy. |
| **Metadata / captions** | `text-xs`–`text-sm` | `#a8a29a`/`#6b6056`; never used for primary reading text. |
| **Eyebrow / label** | `text-xs`, `font-semibold`, `uppercase`, `tracking-widest` | Often in terracotta/amber accent. |

### Numeric typesetting

Apply **`tabular-nums`** to every number that aligns or changes — prices, discounts, cart totals, KPI metrics, ratings, order totals, and countdowns.

```tsx
<span className="text-2xl font-bold tabular-nums text-[#1c1917]">$1,299.00</span>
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
| `--canvas` | `#faf8f5` (warm alabaster) | Global page background. |
| `--surface` | `#f3efe8` (soft stone) | Elevated cards, panels, sheets. |
| `--surface-muted` | `#efeae1` (warm stone) | Inset fields, secondary panels, skeleton fills. |
| `--obsidian` | `#1c1917` (deep charcoal) | Hero and footer anchors. |
| `--glass` | `rgba(250,248,245,0.82)` + `blur` | Sticky headers (`.glass-nav`, `.glass-card`). |

Sticky header treatment: **`bg-[#faf8f5]/85 backdrop-blur-md`** with a hairline bottom border and soft shadow on scroll.

```tsx
<header className="sticky top-0 z-50 glass-nav border-b border-[#e7e2da]/70">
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
| `--ink` | `#1c1917` (deep charcoal) | Primary headings and body text. |
| `--ink-secondary` | `#6b6056` (warm charcoal) | Supporting copy, descriptions. |
| `--ink-muted` | `#a8a29a` (warm stone) | Captions, placeholders, disabled meta. |
| `--ink-inverse` | `#faf8f5` / `#efeae1` | Text on obsidian/hero/footer surfaces. |

### Brand & semantic accents

| Token | Value | Usage |
| --- | --- | --- |
| `--brand` | `#c2410c` (terracotta) | Primary interactive accent, links, focus, primary buttons. |
| `--brand-2` | `#b45309` (amber) | Gradient partner for highlight text/buttons. |
| `--success` | `#10b981` (emerald-500) | Verified, delivered, discount/savings states. |
| `--warning` | `#f59e0b` (amber-500) | Ratings/stars, low-stock badges. |
| `--danger` | `#ef4444` (red-500) | Destructive actions, out-of-stock, errors. |
| `--border` | `#e7e2da` (warm alabaster edge) | 1px hairline borders and dividers. |

### Signature gradient

```css
.text-gradient {
  background: linear-gradient(100deg, #c2410c 0%, #b45309 45%, #f43f5e 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

Use the terracotta→amber→rose gradient sparingly: brand marks, one hero accent, the scroll-progress bar, and primary CTA hover states — never on body text or large paragraphs.

### Borders & elevation

- **1px `#e7e2da` borders** on cards and inputs; hover brightens to a warm terracotta/amber tint.
- **`rounded-2xl`** card geometry (pills and small chips use `rounded-full`; hero panels may use `rounded-3xl`).
- **Layered hover shadows:** `shadow-sm` at rest → `hover:shadow-xl` on lift, optionally tinted with terracotta (`shadow-[#c2410c]/20`).
- **Tactile hover lift:** `hover:-translate-y-1` combined with shadow growth via the `.hover-glow`/.hover-glow-sm utilities.

```tsx
<article className="rounded-2xl border border-[#e7e2da] bg-[#f3efe8] shadow-sm hover-glow hover:shadow-xl transition">
  {/* … */}
</article>
```

### Contrast floor

All ink/background pairings must meet **WCAG AA** (≥ 4.5:1 body, ≥ 3:1 large text). Warm muted ink (`#a8a29a`) is reserved for de-emphasized meta only, and only on `#f3efe8`/`#faf8f5` — never for actionable or essential copy.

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
<div className="relative inline-flex gap-1 rounded-full bg-[#f3efe8] p-1">
  {filters.map((f) => (
    <button key={f.id} className="relative rounded-full px-4 py-1.5 text-sm font-medium">
      {active === f.id && (
        <motion.span
          layoutId="filter-pill"
          className="absolute inset-0 rounded-full bg-[#f3efe8] shadow"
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
| Complex forms, modals, tables, date pickers, drawers, notifications | **Ant Design v6** — styled via `ConfigProvider` (`borderRadius: 12`, `colorPrimary: '#c2410c'`). |
| Decorative hero accents, bento grids, marquees, animated beams, spotlight/aurora blocks | **shadcn registries** — `@shadcn`, `@magicui`, `@aceternity` (configured in `components.json`). Query the shadcn MCP before adding a decorative block. |
| Base primitives (Button, Card, Input, Dialog) | shadcn `new-york` style in `src/components/ui`, composed with `cn()` from `@/lib/utils`. |

Ant Design theme baseline:

```tsx
<ConfigProvider
  theme={{
    token: {
      colorPrimary: '#c2410c',
      colorInfo: '#c2410c',
      borderRadius: 12,
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      colorBgLayout: '#faf8f5',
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

- **Keyboard focus:** every interactive element shows a visible focus ring — `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2`.
- **Contrast:** AA minimum for all text and UI boundaries; verify semantic accents (emerald/amber/red) on both `#f3efe8` and `#faf8f5`.
- **Semantics:** one `<h1>` per view, ordered headings, landmarks (`header`/`main`/`footer`/`nav`), labeled icon-only buttons (`aria-label`).
- **Motion safety:** honor `prefers-reduced-motion`; never gate content or functionality behind animation.
- **Touch targets:** ≥ 44×44px; maintain `whileTap` feedback only as enhancement, not the sole affordance.
- **States:** expose hover, focus, active, disabled, loading, empty, and error states for every data-bound component.

---

## 6. Quick Reference — Tailwind Recipes

```tsx
// Page shell
<div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#faf8f5]">
  <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
    {/* … */}
  </main>
</div>

// Elevated card
<article className="rounded-2xl border border-[#e7e2da] bg-[#f3efe8] p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl">
  <h3 className="text-lg font-semibold tracking-tight text-[#1c1917]">{title}</h3>
  <p className="mt-1 text-sm text-[#6b6056]">{description}</p>
  <span className="mt-3 inline-block text-2xl font-bold tabular-nums text-[#1c1917]">{price}</span>
</article>

// Primary CTA
<button className="inline-flex items-center gap-2 rounded-xl bg-[#c2410c] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#c2410c]/25 transition hover:bg-orange-600 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2 active:scale-[0.96]">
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
- [ ] Cards use `rounded-2xl`, 1px `#e7e2da` borders, and layered hover elevation.
- [ ] Every interactive element has hover/focus/active feedback; page transitions and staggered reveals are present.
- [ ] `prefers-reduced-motion` is respected.
- [ ] Layouts hold at **390px**, **768px**, and **1440px** with no horizontal scroll.
- [ ] Focus rings are visible and all text meets AA contrast.
