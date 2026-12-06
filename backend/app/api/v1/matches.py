from fastapi import APIRouter, Request

from ...application.auth import require_account
from ...domain.entities import Match
from ..dependencies import AppSettings, CurrentUser, Repo, Service
from .schemas import HouseholdDecision, Identifier, OwnerDecision, OwnerRequest

router = APIRouter(prefix="/matches", tags=["Eşleşmeler"])


@router.get("", response_model=list[OwnerRequest])
def list_owner_requests(owner_id: Identifier, user: CurrentUser, repo: Repo):
    require_account(user, "owner", owner_id)
    matches = repo.list_matches(owner_id)
    households = {household.id: household for household in repo.list_households()}
    listings = {listing.id: listing for listing in repo.list_listings(owner_id, None)}
    deadlines = {record.household_id: record.deadline for record in repo.list_evacuations()}
    return [
        OwnerRequest(
            match=match,
            household_name=households[match.household_id].display_name,
            household_size=households[match.household_id].household_size,
            monthly_budget=households[match.household_id].monthly_budget,
            accessibility_needs=households[match.household_id].accessibility_needs,
            listing_title=listings[match.listing_id].title,
            deadline=deadlines.get(match.household_id),
        )
        for match in matches
    ]


@router.post("", response_model=Match)
def decide_household(data: HouseholdDecision, user: CurrentUser, use_case: Service):
    require_account(user, "household", data.household_id)
    return use_case.decide_household(data.household_id, data.listing_id, data.decision)


@router.post("/{match_id}/decision", response_model=Match)
def decide_owner(
    match_id: Identifier, data: OwnerDecision, user: CurrentUser, request: Request,
    use_case: Service, config: AppSettings,
):
    require_account(user, "owner", data.owner_id)
    if data.decision == "accept":
        request.app.state.runtime.limit("scheduling", user.id, config.scheduling_limit)
    return use_case.decide_owner(match_id, data.owner_id, data.decision)
