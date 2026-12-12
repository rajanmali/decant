# Design — Decant

## Direction

Warm and editorial, like a printed card from a good shop: cream paper, dark ink, a serif for headings, plenty of space. Light theme first. Phone first.

This is a direction, not a copy of any shop's material.

## The scent wheel

An original ring of 14 families, using the family names in the Scento dataset. Clockwise, in four groups:

| Group | Families, in ring order |
|---|---|
| Fresh | Sunlit Citrus, Salt & Mineral, Green Leaf, Orchard Fruit |
| Floral | Petal Garden, White Bloom, Powder Veil, Skin Musk |
| Warm | Velvet Sweet, Spice Route, Amber & Resin |
| Deep | Oud Court, Smoke & Leather, Wood & Root |

The order is our first proposal. Adjust it if it reads wrong. Colours are chosen in the wheel issue (#17), checked for contrast and colour blindness.

### Placing a perfume

- Start at the middle of its main family's segment.
- If it has a second family, move a third of the way towards it along the shorter arc. If the two are exactly opposite, stay on the main family.
- The user can override the position.
- Labels that would collide are stacked outward with a leader line, like handwriting around a printed wheel.

### Accessibility

The wheel is never the only way to read the data: the same perfumes appear as a list grouped by family. Colour is never the only cue.

## Notes pyramid

Three tiers, top to base, each listing its notes as text. Where the data has no pyramid, show a flat list of notes.
