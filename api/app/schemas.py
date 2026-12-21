"""The shapes of API requests and responses."""

import re
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
    field_validator,
)

from app.models import USERNAME_PATTERN
from app.wheel import Family

Concentration = Literal[
    "parfum", "extrait", "eau-de-parfum", "eau-de-toilette", "eau-de-cologne", "elixir"
]


def short_text(max_length: int) -> StringConstraints:
    """One line of user text: trimmed, not empty, no control characters."""
    return StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=max_length,
        pattern=r"^[^\x00-\x1f\x7f]*$",
    )


Name = Annotated[str, short_text(100)]
NoteName = Annotated[str, short_text(60)]
NoteNames = Annotated[list[NoteName], Field(max_length=20)]


class SearchParams(BaseModel):
    """Query string of the search route. Anything not listed here is rejected."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    # No control characters: PostgreSQL cannot compare text holding a null byte.
    q: str = Field("", max_length=100, pattern=r"^[^\x00-\x1f\x7f]*$")
    page: int = Field(1, ge=1, le=1000)
    page_size: int = Field(24, ge=1, le=50)


class PerfumeSummary(BaseModel):
    id: int
    name: str
    house: str
    year: int | None
    concentration: str | None
    wheel_family: str
    mine: bool


class SearchResults(BaseModel):
    items: list[PerfumeSummary]
    total: int
    page: int
    page_size: int


ListName = Literal["owned", "wishlist", "liked", "tried"]


Format = Literal["bottle", "decant", "sample"]
Occasion = Literal["work", "weekends", "evenings", "special"]
# Several lines are fine. Other control characters are not: PostgreSQL cannot store a null byte.
NoteText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        max_length=1000,
        pattern=r"^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f]*$",
    ),
]


class DetailsIn(BaseModel):
    """A change to what you say about a perfume. Fields left out stay as they are."""

    model_config = ConfigDict(extra="forbid")

    format: Format | None = None
    rating: int | None = Field(None, ge=1, le=5)
    note: NoteText | None = None
    # The whole set, not one to add: what is sent replaces what was there.
    occasions: list[Occasion] | None = Field(None, max_length=4)
    # Moves the perfume on your wheel, in degrees clockwise from the start of Floral.
    # Null puts it back.
    angle_override: float | None = Field(None, ge=0, lt=360, allow_inf_nan=False)

    @field_validator("angle_override")
    @classmethod
    def two_decimals(cls, value: float | None) -> float | None:
        # Rounding can turn 359.999 into 360, which is the same place as 0.
        return None if value is None else round(value, 2) % 360


class MyDetails(BaseModel):
    lists: list[ListName]
    format: Format | None
    rating: int | None
    note: str | None
    occasions: list[Occasion]
    angle_override: float | None


class CollectionItem(BaseModel):
    perfume: PerfumeSummary
    lists: list[ListName]
    format: Format | None = None
    rating: int | None = None
    occasions: list[Occasion] = []


class Collection(BaseModel):
    items: list[CollectionItem]


class WheelItem(BaseModel):
    perfume: PerfumeSummary
    # The family it is placed in, which follows your override if you set one.
    family: Family
    wheel_secondary_family: str | None
    lists: list[ListName]
    # Degrees clockwise from the start of the Floral segment.
    angle: float


class MyWheel(BaseModel):
    # The 14 families in ring order, so the web app never keeps its own copy of it.
    families: list[Family]
    items: list[WheelItem]


class Gap(BaseModel):
    """One season or occasion, and how many owned perfumes suit it."""

    name: str
    count: int


class MyGaps(BaseModel):
    owned: int
    seasons: list[Gap]
    occasions: list[Gap]


class Recommendation(BaseModel):
    perfume: PerfumeSummary
    shared_notes: list[str]  # the rarest first


class MyRecommendations(BaseModel):
    based_on: int  # how many owned or liked perfumes the picks come from
    items: list[Recommendation]


class WearIn(BaseModel):
    """A day you wore something. The browser sends the date, as only it knows your "today"."""

    model_config = ConfigDict(extra="forbid")

    perfume_id: int = Field(ge=1, le=2_147_483_647)
    worn_on: date = Field(ge=date(1900, 1, 1))
    occasion: Occasion | None = None
    note: NoteText | None = None

    @field_validator("worn_on")
    @classmethod
    def not_in_the_future(cls, value: date) -> date:
        # Some time zones are already on tomorrow by the server's clock, so allow one day.
        if value > datetime.now(UTC).date() + timedelta(days=1):
            raise ValueError("cannot be in the future")
        return value


class Wear(BaseModel):
    id: int
    perfume: PerfumeSummary
    worn_on: date
    occasion: Occasion | None
    note: str | None


class Wears(BaseModel):
    items: list[Wear]
    total: int
    page: int
    page_size: int


class PageParams(BaseModel):
    model_config = ConfigDict(extra="forbid")

    page: int = Field(1, ge=1, le=1000)
    page_size: int = Field(30, ge=1, le=100)


class NoteOut(BaseModel):
    name: str
    material_family: str | None


class Pyramid(BaseModel):
    top: list[NoteOut] = []
    heart: list[NoteOut] = []
    base: list[NoteOut] = []
    unspecified: list[NoteOut] = []


class PerfumeDetail(PerfumeSummary):
    house_country: str | None
    wheel_secondary_family: str | None
    seasons: list[str]
    times_of_day: list[str]
    description: str | None
    pyramid: Pyramid


class LinkRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr


class TokenIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(min_length=1, max_length=100)


class UserOut(BaseModel):
    email: str
    username: str
    display_name: str | None
    is_demo: bool


class UsernameIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str

    @field_validator("username", mode="before")
    @classmethod
    def tidy(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("username")
    @classmethod
    def valid(cls, value: str) -> str:
        if not re.fullmatch(USERNAME_PATTERN, value):
            raise ValueError(
                "Use 3 to 30 letters, numbers or hyphens, not starting or ending with a hyphen"
            )
        return value


class PyramidIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    top: NoteNames = []
    heart: NoteNames = []
    base: NoteNames = []
    unspecified: NoteNames = []


class OwnPerfumeIn(BaseModel):
    """A perfume a user adds. Only three fields are required, so adding one is quick."""

    model_config = ConfigDict(extra="forbid")

    name: Name
    house: Name
    wheel_family: Family
    wheel_secondary_family: Family | None = None
    concentration: Concentration | None = None
    year: int | None = Field(None, ge=1700, le=2100)
    pyramid: PyramidIn = PyramidIn()
