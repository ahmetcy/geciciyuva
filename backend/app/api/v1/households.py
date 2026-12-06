from uuid import uuid4

from fastapi import APIRouter

from ...application.auth import require_account
from ...application.services import required
from ...domain.entities import Household
from ..dependencies import CurrentUser, Repo, Service
from .schemas import HouseholdInput, Identifier

router = APIRouter(prefix="/households", tags=["Haneler"])


@router.get("", response_model=list[Household])
def list_households(user: CurrentUser, repo: Repo):
    require_account(user, "municipality")
    return repo.list_households()


@router.post("", response_model=Household, status_code=201)
def create_household(data: HouseholdInput, user: CurrentUser, use_case: Service):
    require_account(user, "municipality")
    return use_case.save_household(Household(str(uuid4()), **data.model_dump()), create=True)


@router.get("/{household_id}", response_model=Household)
def get_household(household_id: Identifier, user: CurrentUser, repo: Repo):
    require_account(user, "household", household_id)
    return required(repo.get_household(household_id), "Hane bulunamadı.")


@router.put("/{household_id}", response_model=Household)
def update_household(household_id: Identifier, data: HouseholdInput, user: CurrentUser, use_case: Service):
    require_account(user, "household", household_id)
    return use_case.save_household(Household(household_id, **data.model_dump()))
