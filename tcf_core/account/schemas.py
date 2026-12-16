"""Request models of the user's own account (BE-LAY-005)."""

from pydantic import BaseModel, ConfigDict, Field


class LanguageIn(BaseModel):
    """Choose the language of your account."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    code: str = Field(min_length=2, max_length=10, pattern=r"^[a-z]{2,3}(-[A-Za-z]{2,4})?$")
