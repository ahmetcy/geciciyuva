from fastapi import APIRouter, Request

from ...application.auth import require_account
from ...application.ports import Repository
from ...application.services import Conflict, required
from ...domain.entities import Match, Move
from ..dependencies import AppSettings, CurrentUser, Repo, Service
from .schemas import Identifier, MoveDetails, MoveOverview, MoveUpdate

router = APIRouter(tags=["Taşınmalar"])


def move_details(repo: Repository, match: Match, move: Move) -> MoveDetails:
    household = required(repo.get_household(match.household_id), "Hane bulunamadı.")
    listing = required(repo.get_listing(match.listing_id), "İlan bulunamadı.")
    carrier = required(repo.get_carrier(move.carrier_id), "Nakliye firması bulunamadı.")
    return MoveDetails(
        move=move, carrier=carrier, listing=listing,
        household_name=household.display_name, household_location=household.current_location,
    )


@router.get("/households/{household_id}/move-status", response_model=MoveOverview)
def move_status(household_id: Identifier, user: CurrentUser, repo: Repo):
    require_account(user, "household", household_id)
    required(repo.get_household(household_id), "Hane bulunamadı.")
    match = repo.active_match(household_id)
    move = repo.get_move(match.id) if match else None
    return MoveOverview(
        evacuation=repo.get_evacuation(household_id), match=match,
        plan=move_details(repo, match, move) if match and move else None,
    )


@router.post("/matches/{match_id}/schedule", response_model=Move)
def retry_scheduling(
    match_id: Identifier, request: Request, user: CurrentUser, repo: Repo,
    use_case: Service, config: AppSettings,
):
    match = required(repo.get_match(match_id), "Eşleşme bulunamadı.")
    require_account(user, "household", match.household_id)
    request.app.state.runtime.limit("scheduling", user.id, config.scheduling_limit)
    move = use_case.schedule(match_id)
    if not move:
        raise Conflict("Tahliye tarihine kadar açık firma kapasitesi bulunamadı.")
    return move


@router.get("/carriers/{carrier_id}/moves", response_model=list[MoveDetails])
def list_carrier_moves(carrier_id: Identifier, user: CurrentUser, repo: Repo):
    require_account(user, "carrier", carrier_id)
    required(repo.get_carrier(carrier_id), "Nakliye firması bulunamadı.")
    return [
        move_details(repo, required(repo.get_match(move.match_id), "Eşleşme bulunamadı."), move)
        for move in repo.list_moves(carrier_id)
    ]


@router.patch("/moves/{match_id}", response_model=Move)
def update_move(match_id: Identifier, data: MoveUpdate, user: CurrentUser, use_case: Service):
    require_account(user, "carrier", data.carrier_id)
    return use_case.update_move(match_id, data.carrier_id, data.status)
