# Design — Decant

## Direction

**Glass and ink.** A decant is a small glass vial, and the app is a perfumer's cabinet: a pale cool page, fountain-pen blue for text and buttons, and amber only for liquid. Light theme first. Phone first. This is a direction, not a copy of any shop's material.

| Token | Value     | Use                                                                    |
| ----- | --------- | ---------------------------------------------------------------------- |
| Glass | `#e9efee` | Page                                                                   |
| Vial  | `#fbfcfb` | Inputs and anything lifted off the page                                |
| Ink   | `#1d2b57` | Text, buttons, the active tab                                          |
| Mist  | `#566175` | Secondary text, input borders                                          |
| Line  | `#bcc8ca` | Dividers                                                               |
| Amber | `#e3a12b` | Small accents of liquid: the page marker, the format vial. Never text. |

- **Type.** Bricolage Grotesque (self-hosted, `web/src/app/fonts/`) for headings and the interface. A system serif (`font-reading`) for a perfume's description, which reads like a label.
- **Shapes mean something.** The primary action is a pill, secondary buttons and tags are smaller-radius rounded rectangles, fields are softly rounded, and the notes are a vial. Not everything is a pill (guideline 3). There are no card grids: lists sit open on the page between hairlines.
- **Navigation.** Two places: Search, and your account menu, which holds Collection, Wear log, Wheel, Profile, Settings and Sign out. On a phone the top bar is the logo only and the bottom bar is Search and your name, whose menu opens upwards. On a wide screen both sit in the header. The current page is marked with `aria-current`, not only colour.
- **The perfume page.** The perfume's wheel colour tints its header, the family badge, the description's rule and the facts. Where it stands for you is one line under the name; logging and collecting open in a sheet from a floating pill, so the page opens on the perfume.
- **The ring.** The 14 family shades as a plain ring are the brand mark, and open the home page, cropped by the screen's edge. It draws in once. It carries no data.
- **Notes vial.** A perfume's top, heart and base notes are three layers of one liquid in the perfume's wheel colour, lightest on top. The notes stay plain text under headings.
- **Format.** In your collection, owned perfumes show a vial in the size of a bottle, decant or sample, next to the word.
- **Motion.** Only in answer to a press, plus the ring drawing in once. Everything is off under `prefers-reduced-motion`.

## Design guidelines

Apply these to every UI change. They sit on top of the direction above.

### 1. Corner radius and shapes

1. Use different corner radii for components of different sizes.
2. Set an inner radius from the outer radius and the spacing: inner = outer − gap.
3. Do not make all buttons and tags pill-shaped.
4. Keep the radius the same for components of the same type.

### 2. Spacing and white space

5. Use these pixel spacings first: 4, 8, 12, 16, 24, 32, 48.
6. Spacing inside a group is smaller than spacing between groups.
7. Text never sits flush against a card edge.
8. Avoid large areas of pointless white space.

### 3. Alignment and layout

9. Strictly align headings, body text, icons and buttons.
10. Standardise icon size, stroke weight and the gap between icon and text.
11. Use indentation to show menu levels.
12. Do not turn all content into cards of the same size.

### 4. Typography and hierarchy

13. Every section has one clear focal point.
14. Do not bold everything at once.
15. Secondary text is quieter but still clearly readable (keep contrast at 4.5:1 or better).
16. Highlight key numbers and align numbers consistently (tabular figures, same edge).

### 5. Colour and decoration

17. No default blue-purple gradients or glow effects.
18. Do not give every icon a coloured background.
19. Reduce nested cards and redundant borders.
20. Keep shadows soft and natural; no heavy shadows.
21. Never rely on colour alone to tell states apart.

### 6. Product identity

22. Avoid cookie-cutter homepage templates.
23. Choose the style from the product's purpose.
24. Use real content; do not invent data or features.
25. Keep brand, typography and interaction style consistent.

### Before you deliver a UI change

Open the app in a real browser and take screenshots at **desktop (1440px), tablet (768px) and phone (390px)**. Check each against corner radius, spacing, alignment, focal point, decoration, information density, colour, multi-screen fit and product identity. Fix what you find, then take new screenshots and look again. Reading the code is not a check.

## The scent wheel

Our own ring design, using the 14 family names of Michael Edwards' Fragrance Wheel, in the same order. Show the credit "Family names follow Michael Edwards' Fragrance Wheel. Decant is not affiliated." Do not use his artwork, logo or text, and do not copy his classification of any perfume.

Clockwise, in four groups:

| Group  | Families, in ring order                |
| ------ | -------------------------------------- |
| Floral | Floral, Soft Floral, Floral Amber      |
| Ambery | Soft Amber, Amber, Woody Amber         |
| Woody  | Woods, Mossy Woods, Dry Woods          |
| Fresh  | Aromatic, Citrus, Water, Green, Fruity |

Each family has its own soft shade, filling its segment as a flat block with no blending (`web/src/lib/wheel.ts`). Some neighbouring shades are alike, so family names are always written as well.

### Mapping from the dataset

The Scento dataset has its own families, so the import translates them. This mapping is our approximation; a user can override any placement.

| Scento family             | Wheel family |
| ------------------------- | ------------ |
| Petal Garden, White Bloom | Floral       |
| Powder Veil, Skin Musk    | Soft Floral  |
| Spice Route               | Floral Amber |
| Velvet Sweet              | Soft Amber   |
| Amber & Resin             | Amber        |
| Oud Court                 | Woody Amber  |
| Wood & Root               | Woods        |
| Smoke & Leather           | Dry Woods    |
| Sunlit Citrus             | Citrus       |
| Salt & Mineral            | Water        |
| Green Leaf                | Green        |
| Orchard Fruit             | Fruity       |

No dataset family maps to **Mossy Woods** or **Aromatic**, so notes decide: a Wood & Root perfume with oakmoss or treemoss is Mossy Woods, and a Green Leaf perfume with a herb (lavender, sage, clary sage, rosemary, thyme, basil, artemisia) is Aromatic. The code is `api/app/wheel.py`. Spice Route to Floral Amber is the weakest match.

### Placing a perfume

- Start at the middle of its main family's segment.
- If it has a second family, move a third of the way towards it along the shorter arc. If the two are exactly opposite, stay on the main family.
- The user can override the position: on the one wheel, tap or drag the ring (or use the slider and arrow buttons) and only the placed perfume moves. The other labels stay where they are.
- Labels that would collide are stacked outward with a leader line, like handwriting around a printed wheel.

### Accessibility

The wheel is never the only way to read the data: the same perfumes appear as a list grouped by family. Colour is never the only cue.

## Notes pyramid

Three tiers, top to base, each listing its notes as text. Where the data has no pyramid, show a flat list of notes.
