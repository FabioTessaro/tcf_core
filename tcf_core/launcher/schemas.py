"""Request and response models of the launcher (BE-LAY-005)."""

from pydantic import BaseModel, ConfigDict, Field


class AppOut(BaseModel):
    """An app the user may open from the launcher."""

    model_config = ConfigDict(extra="forbid")

    id: str
    title: str
    icon: str
    route: str


class AppList(BaseModel):
    """The apps the user may open, and the ids of their recent ones.

    Apps in declaration order; recent ids newest first, only apps still in the list.
    """

    model_config = ConfigDict(extra="forbid")

    apps: list[AppOut]
    recent: list[str]


class OpenedIn(BaseModel):
    """The user opened this app from the launcher."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z][a-z0-9_-]*$")
