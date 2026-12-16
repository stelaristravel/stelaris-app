# Rovai — Prototype Build Kit (ADDSTRATEGIC)

Everything needed to build the **Rovai app prototype** (front end only).
The landing page is already built in its own project; this kit doesn't touch it.
Version 1.1 · December 8, 2026 · Owner: Santiago Arias.

## Where things live

| You need… | Go to |
|---|---|
| Brand rules (concept, colors, type, logo, layout, voice, motion) | `brand/BRAND.md` |
| Brand **values** (colors, fonts, radii, motion as Tailwind v4 tokens) | `brand/tokens.css` |
| Logo files (olive + white, temporary until the vector arrives) | `brand/logo/` |
| Paz’s original 11 screens (structure reference only) | `brand/references/` |
| Prototype: scenarios, screens, every button, states | `prototype/PROTOTYPE_SPEC.md` |
| The execution prompt | `prompts/RUN_PROTOTYPE.md` |

## How to start

1. Put this `rovai/` folder on your computer. If the landing project already lives in `rovai/landing/`, just add the `brand/`, `prototype/` and `prompts/` folders next to it.
2. Open Claude Code **in `rovai/`** (the root).
3. Paste the text of `prompts/RUN_PROTOTYPE.md`.
4. Claude reads `brand/BRAND.md` → `brand/tokens.css` → `prototype/PROTOTYPE_SPEC.md` → `brand/references/`, sends a 10-line summary, and then builds in phases, stopping for your OK after each one.

You never paste the .md files into the chat: the RUN prompt tells Claude what to read and in what order.

## Stack
- **Framework:** Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Node 22+.
- **Libraries:** lucide-react · motion (swipe and sheets only) · sonner (toasts).
- **Fonts:** Fraunces · Instrument Sans · JetBrains Mono, via `next/font/google`.
- **Brand sync:** `prototype/scripts/sync-brand.mjs` copies `brand/tokens.css` and the logos before `dev`/`build`. `brand/` stays the master.

## Skills
| Skill | Use | Install |
|---|---|---|
| Impeccable | Design context, shape, critique, audit, harden, polish | `curl -fsSL https://impeccable.style/prompts/agent-setup.md` (follow the steps) or `/plugin` → Impeccable |
| UI UX Pro Max | UX guidelines, patterns | `npx uipro-cli init --ai claude` |
| Taste Skill | Composition + browser checks at desktop/phone widths | `npx skills add Leonxlnx/taste-skill` |
| Emil Kowalski skills | Motion, gestures, mobile feel, stress tests | `npx skills@latest add emilkowalski/skills` |

If they were already installed at the root for the landing, the prompt only checks them.
**Rule:** BRAND.md and PROTOTYPE_SPEC.md always win over skill defaults.

## Pending from Paz
See BRAND.md §13 and PROTOTYPE_SPEC.md §11. Before the next review, the key items are:
- the navigation simplification;
- the trip status vocabulary;
- the vector logo;
- the London demo data.
