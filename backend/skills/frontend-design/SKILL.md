---
name: frontend-design
description: Create distinctive, production-grade static websites as plain HTML/CSS/JS. No build tools, no frameworks, no package.json. Output is a folder of static files ready for direct upload to Cloudflare Pages.
license: Complete terms in LICENSE.txt
source: https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md
---

This skill guides creation of distinctive, production-grade static websites. The output MUST be plain HTML, CSS, and vanilla JavaScript files — no build step, no bundler, no package.json.

## Hard Constraints

- **No build tools.** No Vite, Webpack, Parcel, esbuild, Rollup, etc.
- **No package.json.** No npm, no node_modules, no dependencies.
- **No frameworks.** No React, Vue, Svelte, Angular, Next.js, etc.
- **No TypeScript.** Plain JavaScript only (ES modules via `<script type="module">` are fine).
- **No compile step.** Every file must be serveable as-is by a static file server.
- Output is a flat folder of files: `index.html` at the root, plus CSS/JS/image assets as needed.
- Use CDN-hosted libraries when needed (Google Fonts, unpkg, cdnjs, etc.).

## Design Thinking

Before coding, commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick a strong direction: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc.
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Choose a clear conceptual direction and execute it with precision.

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Use Google Fonts or similar CDNs. Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt for distinctive, characterful choices. Pair a display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS custom properties for consistency. Dominant colors with sharp accents outperform timid palettes.
- **Motion**: CSS animations and transitions for effects and micro-interactions. `@keyframes`, `transition`, `animation-delay` for staggered reveals. No JS animation libraries.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, grain overlays — all achievable in pure CSS.

NEVER use generic AI-generated aesthetics: overused fonts (Inter, Roboto, Arial, system fonts), clichéd color schemes (purple gradients on white), predictable layouts, cookie-cutter patterns.

Vary between light and dark themes, different fonts, different aesthetics across generations. NEVER converge on the same choices repeatedly.

## Output Structure

```
index.html          ← entry point (required)
styles.css          ← main stylesheet (recommended to separate)
script.js           ← main script if needed
assets/             ← images, icons, etc. (optional)
```

Keep it simple. A single `index.html` with inline `<style>` and `<script>` is perfectly fine for smaller sites. Split into separate files when the site is complex enough to warrant it.

Remember: extraordinary creative work is possible with just HTML, CSS, and vanilla JS. Commit fully to a distinctive vision.
