import pytest

from app.wheel import (
    FAMILIES,
    FROM_DATASET,
    family_at,
    wheel_angle,
    wheel_family,
    wheel_secondary_family,
)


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


@pytest.mark.parametrize(
    ("family", "secondary", "segments"),
    [
        ("Floral", None, 0.5),  # the middle of the first segment
        ("Floral", "Soft Floral", 0.5 + 1 / 3),  # a third of one step clockwise
        ("Floral", "Floral Amber", 0.5 + 2 / 3),  # two steps away
        ("Floral", "Fruity", 0.5 - 1 / 3),  # anticlockwise is shorter
        ("Floral", "Water", 0.5 - 1),  # three steps back, past the start of the ring
        ("Floral", "Mossy Woods", 0.5),  # exactly opposite
        ("Fruity", "Floral", 13.5 + 1 / 3),  # clockwise, across the start
    ],
)
def test_angle_leans_towards_the_second_family(
    family: str, secondary: str | None, segments: float
) -> None:
    expected = segments * 360 / 14 % 360
    assert wheel_angle(family, secondary) == pytest.approx(expected, abs=0.01)


@pytest.mark.parametrize(
    ("angle", "expected"),
    [
        (0, "Floral"),
        (25.7, "Floral"),
        (25.72, "Soft Floral"),
        (295.71, "Water"),
        (359.99, "Fruity"),
    ],
)
def test_family_at_an_angle(angle: float, expected: str) -> None:
    assert family_at(angle) == expected
