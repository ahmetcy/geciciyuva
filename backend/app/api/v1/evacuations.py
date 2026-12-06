from fastapi import APIRouter

from ...application.auth import require_account
from ...domain.entities import Evacuation
from ..dependencies import CurrentUser, Repo, Service
from .schemas import EvacuationCreate, EvacuationInput, EvacuationOverview, Identifier

router = APIRouter(prefix="/evacuations", tags=["Tahliyeler"])


@router.get("", response_model=list[EvacuationOverview])
def list_evacuations(user: CurrentUser, repo: Repo):
    require_account(user, "municipality")
    records = repo.list_evacuations()
    households = {household.id: household for household in repo.list_households()}
    active = {
        match.household_id: match
        for match in repo.list_matches()
        if match.status in {"pending_owner", "approved"}
    }
    moves = {move.match_id: move for move in repo.list_moves()}
    result = []
    for evacuation in records:
        household = households[evacuation.household_id]
        match = active.get(household.id)
        move = moves.get(match.id) if match else None
        result.append(EvacuationOverview(
            evacuation=evacuation,
            household_name=household.display_name,
            household_type=household.household_type,
            monthly_budget=household.monthly_budget,
            status=move.status if move else match.status if match else "waiting",
        ))
    return result


@router.post("", response_model=Evacuation, status_code=201)
def create_evacuation(data: EvacuationCreate, user: CurrentUser, use_case: Service):
    require_account(user, "municipality")
    return use_case.save_evacuation(Evacuation(**data.model_dump()), create=True)


@router.put("/{household_id}", response_model=Evacuation)
def update_evacuation(household_id: Identifier, data: EvacuationInput, user: CurrentUser, use_case: Service):
    require_account(user, "municipality")
    return use_case.save_evacuation(Evacuation(household_id, **data.model_dump()))
