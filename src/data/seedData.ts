import type { CategoryId, DemoType, VaultItem } from '../schemas/vaultSchema'

export const CATEGORIES = [
  {
    id: 'typography',
    index: '01',
    label: 'Typography',
    subtitle: 'Expressive display faces, crisp UI sans, and live specimen testing.',
    image:
      'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?auto=format&fit=crop&w=1000&q=80',
    fallback: 'linear-gradient(135deg, #141416 0%, #0D9488 100%)',
  },
  {
    id: 'components',
    index: '02',
    label: 'Components',
    subtitle: 'Tactile UI patterns, interactive micro-demos, and clean markup.',
    image:
      'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=1000&q=80',
    fallback: 'linear-gradient(135deg, #FF5A36 0%, #F59E0B 100%)',
  },
  {
    id: 'skills',
    index: '03',
    label: 'Skills',
    subtitle: 'AI web development skills & exportable .md prompts.',
    image:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
    fallback: 'linear-gradient(135deg, #0D9488 0%, #141416 100%)',
  },
  {
    id: 'palettes',
    index: '04',
    label: 'Palettes',
    subtitle: 'Curated color harmonies with one-click HEX and RGB copying.',
    image:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1000&q=80',
    fallback: 'linear-gradient(135deg, #FF5A36 0%, #2563EB 100%)',
  },
] as const

export const DEMO_LABELS: Record<DemoType, string> = {
  switch: 'Tactile switch',
  command: 'Command trigger',
  toast: 'Glass toast',
  skeleton: 'Skeleton loader',
  custom: 'Custom snippet',
}

export const INITIAL_PALETTE_COLORS = ['#FAF9F6', '#F1EFEA', '#FF5A36', '#141416']

export const DEFAULT_TAGS: Record<CategoryId, string[]> = {
  typography: ['Display', 'Editorial', 'UI Sans', 'Mono'],
  components: ['Controls', 'Navigation', 'Feedback', 'Loading'],
  skills: [
    'Design Systems',
    'CSS',
    'Tailwind',
    'Motion',
    'Accessibility',
    'HTML',
    'Layout',
    'Typography',
    'Components',
    'UX',
  ],
  palettes: ['Warm', 'Minimal', 'Editorial', 'Dark'],
}

export const SKILL_STARTER_TEMPLATE = `---
name: New UI Web Dev Skill
description: Concise summary of when and how the AI assistant should apply this skill.
stack: HTML, CSS, Tailwind v4
---

# Purpose
Define the exact UI/UX engineering goal this skill enforces.

## Core Rules
- Keep interfaces minimal, accessible, and responsive.
- Prefer semantic HTML and CSS custom properties over brittle overrides.

## Anti-Patterns
- Avoid raw hardcoded colors outside semantic theme variables.
- Avoid layout shifts during asynchronous state changes.

## Reference Pattern
\`\`\`css
:root {
  --surface: #ffffff;
  --ink: #141416;
}
\`\`\``

export const SAMPLE_ITEMS: VaultItem[] = [
  // ===================== TYPOGRAPHY (4) =====================
  {
    id: 'typo-syne',
    category: 'typography',
    title: 'Syne',
    googleFont: 'Syne',
    weights: '700, 800',
    pairing: 'Pairs sharply with Plus Jakarta Sans for clean UI body copy.',
    description:
      'Wide-proportioned geometric display typeface with unmistakable art-direction presence.',
    tags: ['Display', 'Editorial'],
    favorite: true,
    createdAt: 1733500170000,
  },
  {
    id: 'typo-instrument',
    category: 'typography',
    title: 'Instrument Serif',
    googleFont: 'Instrument Serif',
    weights: '400, 400 Italic',
    pairing: 'Balances beautifully with minimal grotesks and warm gallery surfaces.',
    description:
      'Condensed, high-contrast serif that brings quiet editorial elegance to hero statements.',
    tags: ['Editorial'],
    favorite: true,
    createdAt: 1733500160000,
  },
  {
    id: 'typo-jakarta',
    category: 'typography',
    title: 'Plus Jakarta Sans',
    googleFont: 'Plus Jakarta Sans',
    weights: '400, 500, 600, 700',
    pairing: 'Works effortlessly beneath Syne headings and alongside JetBrains Mono.',
    description:
      'Modern geometric sans-serif with refined optical balance and friendly clarity for product UI.',
    tags: ['UI Sans'],
    favorite: true,
    createdAt: 1733500150000,
  },
  {
    id: 'typo-jetbrains',
    category: 'typography',
    title: 'JetBrains Mono',
    googleFont: 'JetBrains Mono',
    weights: '400, 500, 700',
    pairing: 'Ideal for filenames, HEX codes, badges, and markdown code viewers.',
    description:
      'Crisp monospace with generous x-height engineered for effortless scanning at small sizes.',
    tags: ['Mono'],
    favorite: false,
    createdAt: 1733500140000,
  },

  // ===================== COMPONENTS (4) =====================
  {
    id: 'comp-switch',
    category: 'components',
    title: 'Tactile Pill Switch',
    demoType: 'switch',
    description:
      'Springy binary toggle with crisp coral active state and generous touch target.',
    snippet: `<button role="switch" aria-checked="true" class="w-12 h-7 rounded-full p-1 bg-[#FF5A36] transition-colors">
  <span class="block w-5 h-5 rounded-full bg-white translate-x-5 transition-transform shadow-sm"></span>
</button>`,
    tags: ['Controls'],
    favorite: true,
    createdAt: 1733500130000,
  },
  {
    id: 'comp-command',
    category: 'components',
    title: 'Command Palette Trigger',
    demoType: 'command',
    description:
      'Keyboard-first navigation trigger with subtle hairline contrast and ⌘K hint.',
    snippet: `<button class="inline-flex items-center justify-between gap-6 px-3.5 py-2 rounded-xl bg-white border border-black/10 text-xs text-neutral-500 hover:border-black/30 transition-colors">
  <span>Jump to anything...</span>
  <kbd class="px-1.5 py-0.5 rounded bg-neutral-100 font-mono text-[10px] text-neutral-700">⌘K</kbd>
</button>`,
    tags: ['Navigation'],
    favorite: true,
    createdAt: 1733500120000,
  },
  {
    id: 'comp-toast',
    category: 'components',
    title: 'Glass Toast Button',
    demoType: 'toast',
    description:
      'Action button paired with a non-intrusive floating status pill confirmation.',
    snippet: `<button class="px-4 py-2 rounded-full bg-[#141416] text-white text-xs font-medium hover:opacity-85 transition-opacity">
  Trigger Toast
</button>`,
    tags: ['Feedback'],
    favorite: false,
    createdAt: 1733500110000,
  },
  {
    id: 'comp-skeleton',
    category: 'components',
    title: 'Shimmer Loading Toggle',
    demoType: 'skeleton',
    description:
      'Zero-layout-shift skeleton placeholder with subtle directional shimmer sweep.',
    snippet: `<div class="space-y-2.5 w-full max-w-[220px]">
  <div class="h-3 w-3/4 rounded-full bg-black/10 shimmer-bar"></div>
  <div class="h-2.5 w-full rounded-full bg-black/10 shimmer-bar"></div>
</div>`,
    tags: ['Loading', 'Feedback'],
    favorite: false,
    createdAt: 1733500100000,
  },

  // ===================== SKILLS (5 REAL AI WEB DEV .MD SKILLS) =====================
  {
    id: 'skill-design-tokens',
    category: 'skills',
    title: 'Design System & Token Architect',
    filename: 'design-system-tokens.md',
    description:
      'Enforces Tailwind v4 @theme semantic tokens, dual light/dark CSS variable polarity, and strict 8pt spacing rhythm.',
    tags: ['Design Systems', 'CSS', 'Tailwind'],
    favorite: true,
    createdAt: 1733500090000,
    code: `---
name: Design System & Token Architect
description: Enforces semantic Tailwind v4 @theme tokens, light/dark CSS variables, and 8pt spacing rhythm.
stack: Tailwind CSS v4, CSS Custom Properties, HTML
---

# Purpose
Ensure every interface uses a scalable, theme-aware semantic token layer instead of hardcoded colors or arbitrary spacing.

## Core Rules
- Define all color primitives in \`:root\` and \`[data-theme="dark"]\` using CSS custom properties.
- Map semantic tokens inside Tailwind v4 \`@theme\` (e.g., \`--color-bg-primary\`, \`--color-ink\`, \`--color-hairline\`).
- Follow an 8pt spacing rhythm (\`8px\`, \`16px\`, \`24px\`, \`32px\`, \`48px\`) with \`4px\` reserved for tight micro-alignment.
- Maintain a minimum 4.5:1 contrast ratio for body text and 3:1 for large headings and UI borders.

## Anti-Patterns
- Never scatter raw hex values like \`#141416\` or \`#f4f4f6\` directly inside component classes.
- Never duplicate dark-mode utility prefixes (\`dark:bg-...\`) when semantic CSS variables handle polarity automatically.
- Never mix more than two accent colors on a single viewport.

## Reference Pattern
\`\`\`css
@theme {
  --color-bg-primary: var(--bg-primary);
  --color-bg-surface: var(--bg-surface);
  --color-ink: var(--text-primary);
  --color-hairline: var(--border-hairline);
}

:root, [data-theme="light"] {
  --bg-primary: #faf9f6;
  --bg-surface: #ffffff;
  --text-primary: #141416;
  --border-hairline: rgba(20, 20, 22, 0.09);
}

[data-theme="dark"] {
  --bg-primary: #09090b;
  --bg-surface: #121216;
  --text-primary: #f4f4f6;
  --border-hairline: rgba(255, 255, 255, 0.09);
}
\`\`\``,
  },
  {
    id: 'skill-editorial-motion',
    category: 'skills',
    title: 'Editorial Motion & Micro-Interactions',
    filename: 'editorial-motion.md',
    description:
      'Guides GPU-accelerated entrance choreography, exponential out easing, blur-to-sharp reveals, and reduced-motion safety.',
    tags: ['Motion', 'CSS'],
    favorite: true,
    createdAt: 1733500080000,
    code: `---
name: Editorial Motion & Micro-Interactions
description: Choreographs GPU-only CSS motion with exponential out easing and reduced-motion compliance.
stack: CSS Animations, Tailwind v4 @theme
---

# Purpose
Deliver calm, tactile, studio-grade motion that reinforces spatial hierarchy without distracting from content.

## Core Rules
- Animate only GPU-composited properties: \`transform\`, \`opacity\`, and \`filter\`.
- Use exponential-out easing \`cubic-bezier(0.16, 1, 0.3, 1)\` for entrances and modal reveals.
- Choreograph hero elements with deliberate stagger delays (\`0.45s\`, \`0.65s\`, \`0.8s\`, \`1.0s\`).
- Pair full-bleed hero imagery with a progressive blur-to-sharp \`heroFocus\` reveal (\`blur(24px) scale(1.08)\` -> \`blur(0) scale(1)\`).
- Always include a global \`@media (prefers-reduced-motion: reduce)\` reset.

## Anti-Patterns
- Never animate layout-thrashing properties (\`width\`, \`height\`, \`top\`, \`left\`, \`margin\`).
- Never use linear easing for UI transitions or spring bounces on serious editorial copy.
- Never block user interaction while an entrance animation is still finishing.

## Reference Pattern
\`\`\`css
@keyframes heroFocus {
  0% {
    opacity: 0;
    filter: blur(24px) brightness(0.7);
    transform: scale(1.08);
  }
  100% {
    opacity: 1;
    filter: blur(0px) brightness(1);
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
\`\`\``,
  },
  {
    id: 'skill-wcag-ux',
    category: 'skills',
    title: 'WCAG 2.2 Accessibility & Keyboard UX',
    filename: 'wcag-keyboard-ux.md',
    description:
      'Audits semantic landmarks, keyboard navigation, focus-visible rings, 44x44px touch targets, and ARIA live regions.',
    tags: ['Accessibility', 'HTML'],
    favorite: true,
    createdAt: 1733500070000,
    code: `---
name: WCAG 2.2 Accessibility & Keyboard UX
description: Enforces WCAG 2.2 AA semantics, keyboard focus management, touch targets, and ARIA announcements.
stack: Semantic HTML5, ARIA, CSS
---

# Purpose
Guarantee that every interactive flow is effortless to operate via keyboard, screen reader, and touch devices.

## Core Rules
- Structure every view with semantic landmarks: \`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<footer>\`.
- Use native \`<button type="button">\` for actions and \`<a href>\` for navigation; never attach click handlers to bare \`<div>\` elements without roles and keyboard support.
- Ensure all modals set \`role="dialog"\`, \`aria-modal="true"\`, close on \`Escape\`, and trap or restore focus cleanly.
- Enforce minimum \`40px–44px\` touch targets on icon-only buttons and mobile controls.
- Announce asynchronous status updates (toasts, copies, exports) using \`role="status"\` or \`aria-live="polite"\`.

## Anti-Patterns
- Never remove \`outline\` without providing an unmistakable \`:focus-visible\` ring.
- Never rely on color alone to communicate active filters, errors, or validation states.
- Never use \`alert()\` or \`confirm()\` dialogs; render accessible inline or modal confirmations.

## Reference Pattern
\`\`\`html
<button
  type="button"
  aria-label="Export skill as Markdown"
  class="min-w-[40px] min-h-[40px] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
>
  Export .md
</button>
\`\`\``,
  },
  {
    id: 'skill-fluid-layout',
    category: 'skills',
    title: 'Fluid Grid & Typography Craft',
    filename: 'fluid-layout-type.md',
    description:
      'Applies clamp() fluid type scales, Container Queries, asymmetric editorial grids, and optimal 60ch–72ch measure.',
    tags: ['Layout', 'Typography'],
    favorite: false,
    createdAt: 1733500060000,
    code: `---
name: Fluid Grid & Typography Craft
description: Builds resilient responsive layouts using clamp() typography, CSS Grid, and optimal reading measure.
stack: CSS Grid, Fluid Typography, Container Queries
---

# Purpose
Craft editorial layouts that scale seamlessly from 360px mobile viewports to 1440px+ studio monitors without horizontal overflow.

## Core Rules
- Use \`clamp()\` for display headlines so typography scales smoothly between breakpoints without jarring jumps.
- Constrain long-form prose to \`60ch–72ch\` (\`max-w-prose\`) and apply \`text-wrap: balance\` to multi-line headings.
- Prefer CSS Grid with \`minmax(0, 1fr)\` and fluid percentage/max-width containers over fixed pixel widths.
- Use \`overflow-x-hidden\` on \`<body>\` and horizontal scroll strips (\`overflow-x-auto\`) for mobile tag bars.

## Anti-Patterns
- Never hardcode fixed pixel widths on cards or modals that break on narrow screens.
- Never stack more than 3–4 metadata badges on a single card row; let whitespace do the work.

## Reference Pattern
\`\`\`css
.hero-headline {
  font-size: clamp(2.75rem, 6vw + 1rem, 5.25rem);
  line-height: 0.94;
  letter-spacing: -0.03em;
  text-wrap: balance;
}
\`\`\``,
  },
  {
    id: 'skill-ui-states',
    category: 'skills',
    title: 'Interactive UI State Matrix',
    filename: 'interactive-ui-states.md',
    description:
      'Requires complete state coverage—default, hover, focus, active, disabled, loading, empty, and error recovery.',
    tags: ['Components', 'UX'],
    favorite: false,
    createdAt: 1733500050000,
    code: `---
name: Interactive UI State Matrix
description: Ensures every UI component and data view implements all 8 essential interaction and data states.
stack: UX Architecture, Vanilla JS, Tailwind CSS
---

# Purpose
Eliminate dead ends and jarring flashes by designing every component across its full lifecycle of interaction and data states.

## Core Rules
- **Interaction States**: Explicitly style \`default\`, \`hover\`, \`focus-visible\`, \`active\`, and \`disabled\` on every button and input.
- **Loading States**: Render structural shimmer skeletons matching the final card geometry to prevent Cumulative Layout Shift (CLS).
- **Empty States**: Never leave a blank grid; explain why it is empty and offer a single clear recovery action (e.g., "Reset Filters").
- **Optimistic Feedback**: Confirm saves, copies, and file exports immediately with a subtle bottom-right toast pill.

## Anti-Patterns
- Never show a generic spinner that collapses container height.
- Never silently fail clipboard or file export actions without user feedback.

## Reference Pattern
\`\`\`js
function showToast(message) {
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  toast.textContent = message;
  // Mount, animate in, auto-dismiss after 2200ms
}
\`\`\``,
  },

  // ===================== PALETTES (4 — STRICTLY PALETTES ONLY) =====================
  {
    id: 'pal-gallery-coral',
    category: 'palettes',
    title: 'Gallery Paper & Coral',
    colors: ['#FAF9F6', '#F1EFEA', '#FF5A36', '#0D9488', '#141416'],
    description:
      'Warm architectural paper paired with electric coral, studio teal, and crisp ink.',
    tags: ['Warm', 'Minimal'],
    favorite: true,
    createdAt: 1733500040000,
  },
  {
    id: 'pal-nordic-slate',
    category: 'palettes',
    title: 'Nordic Slate',
    colors: ['#F8FAFC', '#E2E8F0', '#64748B', '#334155', '#0F172A'],
    description:
      'Cool Scandinavian neutrals for calm, high-clarity editorial dashboards.',
    tags: ['Minimal'],
    favorite: false,
    createdAt: 1733500030000,
  },
  {
    id: 'pal-matcha-editorial',
    category: 'palettes',
    title: 'Matcha Editorial',
    colors: ['#F6F5F0', '#DCE3D5', '#6B8E78', '#2E473B', '#18211C'],
    description:
      'Botanical sage and warm stone for quiet, contemplative reading experiences.',
    tags: ['Editorial', 'Warm'],
    favorite: true,
    createdAt: 1733500020000,
  },
  {
    id: 'pal-midnight-electric',
    category: 'palettes',
    title: 'Midnight Electric',
    colors: ['#09090B', '#19191F', '#FF6B4A', '#38BDF8', '#F4F4F6'],
    description:
      'Deep obsidian surfaces energized by luminous coral and sky highlights.',
    tags: ['Dark', 'Editorial'],
    favorite: false,
    createdAt: 1733500010000,
  },
]
