# Nina Repetto · Portfolio

Personal portfolio showing frontend, design-system and AI-product work that made it to production.

Built with React, TypeScript, Vite, Tailwind CSS and Motion. Interactive demos are original recreations with sample data — not production code from any employer.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and production build
npm run lint
```

## Content

All copy (projects, experience, skills) lives in `src/data/content.ts`.

## Images

Optimized images in `public/images/` are generated from originals in `assets-src/` (not committed):

```bash
npm run images
```

Cat cutouts are made with macOS Vision subject lifting:

```bash
swift scripts/cutout.swift assets-src/mili-1.jpg assets-src/cutouts/mili-1.png
```
