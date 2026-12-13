# Design — Decant

## Direction

Warm and editorial, like a printed card from a good shop: cream paper, dark ink, a serif for headings, plenty of space. Light theme first. Phone first.

This is a direction, not a copy of any shop's material.

## The scent wheel

Our own ring design, using the 14 family names of Michael Edwards' Fragrance Wheel, in the same order. Show the credit "Family names follow Michael Edwards' Fragrance Wheel. Decant is not affiliated." Do not use his artwork, logo or text, and do not copy his classification of any perfume.

Clockwise, in four groups:

| Group | Families, in ring order |
|---|---|
| Floral | Floral, Soft Floral, Floral Amber |
| Ambery | Soft Amber, Amber, Woody Amber |
| Woody | Woods, Mossy Woods, Dry Woods |
| Fresh | Aromatic, Citrus, Water, Green, Fruity |

Each family has its own soft shade, filling its segment as a flat block with no blending (`web/src/lib/wheel.ts`). Some neighbouring shades are alike, so family names are always written as well.

### Mapping from the dataset

The Scento dataset has its own families, so the import translates them. This mapping is our approximation; a user can override any placement.

| Scento family | Wheel family |
|---|---|
| Petal Garden, White Bloom | Floral |
| Powder Veil, Skin Musk | Soft Floral |
| Spice Route | Floral Amber |
| Velvet Sweet | Soft Amber |
| Amber & Resin | Amber |
| Oud Court | Woody Amber |
| Wood & Root | Woods |
| Smoke & Leather | Dry Woods |
| Sunlit Citrus | Citrus |
| Salt & Mineral | Water |
| Green Leaf | Green |
| Orchard Fruit | Fruity |

No dataset family maps to **Mossy Woods** or **Aromatic**, so notes decide: a Wood & Root perfume with oakmoss or treemoss is Mossy Woods, and a Green Leaf perfume with a herb (lavender, sage, clary sage, rosemary, thyme, basil, artemisia) is Aromatic. The code is `api/app/wheel.py`. Spice Route to Floral Amber is the weakest match.

### Placing a perfume

- Start at the middle of its main family's segment.
- If it has a second family, move a third of the way towards it along the shorter arc. If the two are exactly opposite, stay on the main family.
- The user can override the position.
- Labels that would collide are stacked outward with a leader line, like handwriting around a printed wheel.

### Accessibility

The wheel is never the only way to read the data: the same perfumes appear as a list grouped by family. Colour is never the only cue.

## Notes pyramid

Three tiers, top to base, each listing its notes as text. Where the data has no pyramid, show a flat list of notes.
