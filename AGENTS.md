# Anti-AI Website Design & Code Rules

## Core Directive
Do not produce generic "AI slop" UI, copy, or scaffolding. Every component, layout, and piece of copy must look intentionally crafted for this specific product.

## Visual & Layout Prohibitions
- **No default SaaS dark-mode clichés:** Do not default to dark slate/zinc (`#09090b` / `#0f172a`) with indigo-to-violet gradients, glowing radial blobs, or repetitive 3-column/6-card bento grids unless explicitly specified by the project's design system.
- **No left-border accent bars as a crutch:** Do not slap `border-l-4` colored stripes onto plain cards just to add visual interest.
- **No emojis as UI icons:** Never use raw emojis (`🚀`, `✨`, `💡`, `🎯`) in buttons, headings, or feature cards. Use real icon components or clean custom SVGs with consistent stroke weight.
- **No unstyled glassmorphism spam:** Avoid stacking `backdrop-blur` + semi-transparent borders everywhere without clear hierarchy.
- **Responsive integrity:** Never use hardcoded desktop-only dimensions or absolute positioning that clips, overlaps, or causes horizontal overflow on mobile viewports.

## Copywriting & Content Rules
- **Ban cliché AI phrasing:** Never write *"Supercharge," "Unleash," "Elevate," "Next-gen," "Game-changer,"* or *"Not just X, but Y"* filler.
- **Limit em dashes:** Do not overuse `—` to stitch choppy clauses together. Write direct, natural sentences.
- **Vary card cadence & length:** Do not force every card in a grid to have the exact same word count or `"Verb + noun + benefit"` formula.
- **No fake personas or hallucinated logos:** Never invent placeholder testimonial names (like *Sarah Jenkins*, *Marcus Vance*, *Elena Rostova*) or fake company badges (*Acme Corp*, *TechFlow*, *Nexus AI*). Use real project data or explicit placeholders/TODOs.

## Interactive & Code Quality Rules
- **No fake controls:** Never ship non-working search inputs, pricing toggles that don't update prices, or static `<div>` bars pretending to be charts. Wire real state or clearly mark unimplemented features.
- **No dead links:** Avoid `href="#"` placeholders in primary navigation or broken subpage routes; point to real routes or handle states cleanly.
- **Semantic HTML & clean DOM:** Use `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, and `<footer>` instead of deep `div > div > div` nesting. Remove leftover LLM artifacts (`data-start`, `data-end`, generic `ai-*` classes).
- **No hallucinated image URLs:** Never guess Unsplash photo IDs or external URLs. Use verified local assets, real data, or explicit image slots.
- **Proper metadata:** Set an accurate `<title>` and favicon instead of leaving framework defaults (`"Create Next App"`, `"Vite + React"`).

## Existing Code Audit & Remediation Workflow
When asked to audit or clean up existing code against this file:
1. Scan all UI components, pages, data files, and HTML/metadata files for violations above.
2. List every red flag found by **file path**, **line/component**, and **rule violated**.
3. Refactor the code to fix the violations while preserving real functionality.
4. Summarize what changed and flag any items (such as real copy, brand logos, or real photography) that require human input.








