from dataclasses import dataclass, field
from datetime import date
from typing import Literal

ListingStatus = Literal["draft", "published"]
MatchStatus = Literal["pending_owner", "household_declined", "owner_declined", "approved"]
MoveStatus = Literal["scheduled", "confirmed", "completed"]


@dataclass(frozen=True)
class Household:
    id: str
    display_name: str
    household_type: str
    household_size: int
    monthly_budget: int
    current_location: str
    work_location: str | None
    school_location: str | None
    max_travel_minutes: int
    accessibility_needs: list[str]


@dataclass(frozen=True)
class Evacuation:
    household_id: str
    district: str
    neighborhood: str
    deadline: date


@dataclass(frozen=True)
class Listing:
    id: str
    owner_id: str
    title: str
    district: str
    neighborhood: str
    rent: int
    rooms: str
    available_from: date
    features: list[str]
    demo_travel_minutes: int
    status: ListingStatus
    latitude: float | None
    longitude: float | None


@dataclass(frozen=True)
class Carrier:
    id: str
    name: str


@dataclass(frozen=True)
class Capacity:
    carrier_id: str
    day: date
    capacity: int
    price: int | None
    note: str | None


@dataclass(frozen=True)
class Slot:
    capacity: Capacity
    used: int


@dataclass(frozen=True)
class Match:
    id: str
    household_id: str
    listing_id: str
    score: int
    status: MatchStatus


@dataclass(frozen=True)
class Move:
    match_id: str
    carrier_id: str
    day: date
    price: int | None
    status: MoveStatus


@dataclass(frozen=True)
class Recommendation:
    listing: Listing
    score: int
    reasons: list[str]


Role = Literal["household", "owner", "carrier", "municipality"]
ProfileRole = Literal["owner", "carrier", "municipality"]


@dataclass(frozen=True)
class AccountIdentity:
    id: str
    username: str
    role: Role
    actor_id: str


@dataclass(frozen=True)
class UserAccount(AccountIdentity):
    password_hash: str = field(repr=False)

    @property
    def identity(self) -> AccountIdentity:
        return AccountIdentity(self.id, self.username, self.role, self.actor_id)


@dataclass(frozen=True)
class RefreshSession:
    id: str
    user_id: str
    token_digest: str
    expires_at: int


@dataclass(frozen=True)
class AccountProfile:
    role: ProfileRole
    actor_id: str
    display_name: str
    contact_phone: str | None


@dataclass(frozen=True)
class Notification:
    id: str
    role: Role
    actor_id: str
    title: str
    message: str
    created_at_ms: int
    read_at_ms: int | None = None
