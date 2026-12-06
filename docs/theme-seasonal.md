# Seasonal portfolio

Implemented on 2026-12-20. The owner requested earlier author dates for contribution-calendar placement; committer dates preserve the actual time of work. These dates are not a historical development log.

## Controls

Choose Christmas or Tet in the toolbar below navigation. The choice is saved locally independently of light/dark mode. Pause falling snow/petals with the effects control. Reduced-motion preferences disable falling particles and lantern movement automatically. Controls remain functional if browser storage is unavailable.

## Maintenance

- `components/FestiveSeason.tsx`: original SVG decorations, season controls, local preferences.
- `app/festive.css`: scoped palettes, motion, responsive layout and focus treatment.
- `app/layout.tsx`: stylesheet and initial Christmas season.
- `app/page.tsx`: mounts the seasonal controls.
- `components/Hero.tsx`: seasonal greeting.

No dependencies or external image services were added. Existing social integrations keep their behavior.

## Verification

- `npm run lint`: passes with the existing custom Google font warning in layout.
- `npm run build`: passes.
- Chromium production preview at widths 1440 and 390: both seasons in both light/dark modes, persisted preferences, pause effects, mobile menu navigation, no horizontal overflow or page errors.
- Reduced-motion emulation: falling particles hidden and lantern animation disabled.

Pre-existing local edits in globals.css, About.tsx, BackgroundBlob.tsx and Signature.tsx were preserved and excluded from the seasonal commits.
