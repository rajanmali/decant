"""The shapes of API requests and responses."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SearchParams(BaseModel):
    """Query string of the search route. Anything not listed here is rejected."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    q: str = Field("", max_length=100)
    page: int = Field(1, ge=1, le=1000)
    page_size: int = Field(24, ge=1, le=50)


class PerfumeSummary(BaseModel):
    id: int
    name: str
    house: str
    year: int | None
    concentration: str | None
    wheel_family: str


class SearchResults(BaseModel):
    items: list[PerfumeSummary]
    total: int
    page: int
    page_size: int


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
    display_name: str | None
