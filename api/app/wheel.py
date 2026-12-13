"""The 14 families of the scent wheel, and how dataset families translate to them."""

from collections.abc import Iterable
from typing import Literal, get_args

# In ring order, clockwise.
Family = Literal[
    "Floral", "Soft Floral", "Floral Amber",
    "Soft Amber", "Amber", "Woody Amber",
    "Woods", "Mossy Woods", "Dry Woods",
    "Aromatic", "Citrus", "Water", "Green", "Fruity",
]  # fmt: skip
FAMILIES: tuple[Family, ...] = get_args(Family)
SEGMENT_DEGREES = 360 / len(FAMILIES)

FROM_DATASET = {
    "Petal Garden": "Floral",
    "White Bloom": "Floral",
    "Powder Veil": "Soft Floral",
    "Skin Musk": "Soft Floral",
    "Spice Route": "Floral Amber",
    "Velvet Sweet": "Soft Amber",
    "Amber & Resin": "Amber",
    "Oud Court": "Woody Amber",
    "Wood & Root": "Woods",
    "Smoke & Leather": "Dry Woods",
    "Sunlit Citrus": "Citrus",
    "Salt & Mineral": "Water",
    "Green Leaf": "Green",
    "Orchard Fruit": "Fruity",
}

# No dataset family means "Mossy Woods" or "Aromatic", so notes decide.
MOSSES = {"oakmoss", "treemoss"}
HERBS = {"lavender", "sage", "clary sage", "rosemary", "thyme", "basil", "artemisia"}


def wheel_family(dataset_family: str, notes: Iterable[str]) -> str:
    """The main wheel family. An unknown dataset family raises KeyError on purpose."""
    names = {note.lower() for note in notes}
    if dataset_family == "Wood & Root" and names & MOSSES:
        return "Mossy Woods"
    if dataset_family == "Green Leaf" and names & HERBS:
        return "Aromatic"
    return FROM_DATASET[dataset_family]


def wheel_secondary_family(dataset_secondary: str, primary: str) -> str | None:
    """The second family, or None when there is none or it adds nothing."""
    if not dataset_secondary:
        return None
    family = FROM_DATASET[dataset_secondary]
    return None if family == primary else family


def family_at(angle: float) -> Family:
    """The family whose segment holds this angle. A boundary belongs to the one after it."""
    return FAMILIES[int(angle // SEGMENT_DEGREES) % len(FAMILIES)]


def wheel_angle(family: str, secondary: str | None) -> float:
    """Where a perfume sits on the ring, in degrees clockwise from the start of Floral.

    It starts at the middle of its family's segment, and moves a third of the way towards
    its second family along the shorter arc.
    """
    start = FAMILIES.index(family)
    steps = 0
    if secondary is not None:
        half = len(FAMILIES) // 2
        # How many segments away, from -7 (anticlockwise) to 6 (clockwise).
        steps = (FAMILIES.index(secondary) - start + half) % len(FAMILIES) - half
        if abs(steps) == half:  # exactly opposite: neither way is shorter
            steps = 0
    return round((start + 0.5 + steps / 3) * SEGMENT_DEGREES % 360, 2)
