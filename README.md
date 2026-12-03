# GSA Certificate Studio

A 100% browser-based bulk certificate generator built for the **Google Student Ambassador Program**. Supports both **Product Trials** (Participant `P` & Winner `W` templates) and **Product Understanding** certificates.

All uploaded templates, transparent PNG signatures, participant names, and generated PDFs stay **entirely in your browser** — nothing is uploaded to any server.

## Features

- **Product Trials**: Upload monthly Participant (`P`) & Winner (`W`) PDF/PNG/JPG templates, enter the date, paste names (`Kumar, W`, `Suresh, P`, or CSV), and export individual PDFs bundled in a ZIP (with optional `Winners/` and `Participants/` folders).
- **Product Understanding**: Upload the monthly template, enter Participated In, College/Venue, Initiative Name, Date, and single or bulk participant names, and export individual PDFs in a ZIP.
- **Interactive Alignment & Resize**: Drag fields on the live preview with magnetic snap guides (center, peer baselines, and Date ↔ Signature mirror symmetry), resize via corner handles or exact `px` inputs, and nudge with arrow keys.
- **Signature Crop on Upload**: Upload a transparent PNG signature with automatic transparency trimming and interactive cropping.
- **Monthly Template Persistence**: Uploaded templates, layouts, and monthly sets are saved locally in IndexedDB.

## Local Development

```bash
npm install
npm run dev
```

## Production Build / Vercel Deploy

```bash
npm run build
```

Push this repository to GitHub and import it in [Vercel](https://vercel.com/) — Vite build settings and headers are preconfigured in `vercel.json`.
