from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, StringConstraints, model_validator

from ...domain.entities import Carrier, Evacuation, Listing, Match, Move

Identifier = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=64)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Place = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Location = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=180)]
Price = Annotated[int, Field(ge=0, le=100_000_000)]
Rent = Annotated[int, Field(gt=0, le=100_000_000)]
Feature = Literal["elevator", "ground_floor", "furnished", "balcony", "daylight"]
Accessibility = Literal["elevator", "ground_floor"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class HouseholdInput(Input):
    display_name: Name
    household_type: Literal["tenant", "owner"] = "tenant"
    household_size: int = Field(ge=1, le=100)
    monthly_budget: Rent
    current_location: Location
    work_location: Location | None = None
    school_location: Location | None = None
    max_travel_minutes: int = Field(ge=1, le=1440, default=60)
    accessibility_needs: list[Accessibility] = Field(default_factory=list, max_length=2)


class EvacuationInput(Input):
    district: Place
    neighborhood: Place
    deadline: date


class EvacuationCreate(EvacuationInput):
    household_id: Identifier


class ListingInput(Input):
    owner_id: Identifier
    title: Annotated[str, StringConstraints(min_length=1, max_length=160)]
    district: Place
    neighborhood: Place
    rent: Rent
    rooms: Annotated[str, StringConstraints(min_length=1, max_length=40)]
    available_from: date
    features: list[Feature] = Field(default_factory=list, max_length=5)
    demo_travel_minutes: int = Field(ge=0, le=1440)
    status: Literal["draft", "published"] = "draft"
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def paired_coordinates(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Enlem ve boylam birlikte gönderilmelidir.")
        return self


class CarrierInput(Input):
    name: Name


class CapacityInput(Input):
    day: date
    capacity: int = Field(ge=0, le=10000)
    price: Price | None = None
    note: Annotated[str, StringConstraints(max_length=280)] | None = None


class DecisionInput(Input):
    decision: Literal["accept", "decline"]


class HouseholdDecision(DecisionInput):
    household_id: Identifier
    listing_id: Identifier


class OwnerDecision(DecisionInput):
    owner_id: Identifier


class MoveUpdate(Input):
    carrier_id: Identifier
    status: Literal["confirmed", "completed"]


class RecommendationResponse(BaseModel):
    listing: Listing
    score: int
    reasons: list[str]
    travel_time_source: Literal["synthetic"] = "synthetic"


class MoveDetails(BaseModel):
    move: Move
    carrier: Carrier
    household_name: str
    household_location: str
    listing: Listing


class MoveOverview(BaseModel):
    evacuation: Evacuation | None
    match: Match | None
    plan: MoveDetails | None


class OwnerRequest(BaseModel):
    match: Match
    household_name: str
    household_size: int
    monthly_budget: int
    accessibility_needs: list[str]
    listing_title: str
    deadline: date | None


class EvacuationOverview(BaseModel):
    evacuation: Evacuation
    household_name: str
    household_type: str
    monthly_budget: int
    status: Literal["waiting", "pending_owner", "approved", "scheduled", "confirmed", "completed"]


class LoginInput(Input):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)
    username: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    password: SecretStr = Field(min_length=1, max_length=256)


class RegisterHouseholdInput(HouseholdInput):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)
    username: Annotated[str, StringConstraints(
        strip_whitespace=True, min_length=3, max_length=32, pattern=r"^[A-Za-z0-9._-]+$",
    )]
    password: SecretStr = Field(min_length=12, max_length=128)


class AccountResponse(BaseModel):
    username: str
    role: Literal["household", "owner", "carrier", "municipality"]
    actor_id: str


class SessionResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: AccountResponse


class AccountProfileInput(Input):
    display_name: Name
    contact_phone: Annotated[str, StringConstraints(min_length=7, max_length=32, pattern=r"^[+0-9() .-]+$")] | None = None


class SeenNotifications(Input):
    ids: list[Identifier] = Field(min_length=1, max_length=500)
