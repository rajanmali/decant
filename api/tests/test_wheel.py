import pytest

from app.wheel import FAMILIES, FROM_DATASET, wheel_family, wheel_secondary_family


def test_every_dataset_family_lands_on_the_wheel() -> None:
    assert len(FAMILIES) == 14
    assert set(FROM_DATASET.values()) <= set(FAMILIES)


@pytest.mark.parametrize(
    ("family", "notes", "expected"),
    [
        ("Wood & Root", ["Cedar"], "Woods"),
        ("Wood & Root", ["Oakmoss"], "Mossy Woods"),
        ("Green Leaf", ["Galbanum"], "Green"),
        ("Green Leaf", ["Clary Sage"], "Aromatic"),
        ("Sunlit Citrus", ["Lavender", "Oakmoss"], "Citrus"),
    ],
)
def test_notes_only_decide_within_their_own_family(
    family: str, notes: list[str], expected: str
) -> None:
    assert wheel_family(family, notes) == expected


def test_second_family_is_dropped_when_it_matches_the_first() -> None:
    assert wheel_secondary_family("White Bloom", "Floral") is None
    assert wheel_secondary_family("", "Floral") is None
    assert wheel_secondary_family("Amber & Resin", "Floral") == "Amber"
