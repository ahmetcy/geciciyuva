from datetime import date
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from ...application.auth import require_account
from ...application.services import required
from ...domain.entities import Capacity, Carrier, Slot
from ..dependencies import CurrentUser, Repo, Service
from .schemas import CapacityInput, CarrierInput, Identifier

router = APIRouter(prefix="/carriers", tags=["Nakliye Firmaları"])


@router.get("", response_model=list[Carrier])
def list_carriers(user: CurrentUser, repo: Repo):
    return repo.list_carriers()


@router.post("", response_model=Carrier, status_code=201)
def create_carrier(data: CarrierInput, user: CurrentUser, repo: Repo):
    require_account(user, "municipality")
    repo.lock_writes()
    carrier = Carrier(str(uuid4()), data.name)
    repo.save_carrier(carrier)
    return carrier


@router.get("/{carrier_id}/capacity", response_model=list[Slot])
def list_capacity(
    carrier_id: Identifier, user: CurrentUser, repo: Repo, start: date | None = None, end: date | None = None,
):
    require_account(user, "carrier", carrier_id)
    required(repo.get_carrier(carrier_id), "Nakliye firması bulunamadı.")
    if start and end and start > end:
        raise HTTPException(422, "Başlangıç tarihi bitiş tarihinden sonra olamaz.")
    return repo.slots(carrier_id, start, end)


@router.put("/{carrier_id}/capacity", response_model=Slot)
def save_capacity(carrier_id: Identifier, data: CapacityInput, user: CurrentUser, use_case: Service):
    require_account(user, "carrier", carrier_id)
    return use_case.save_capacity(Capacity(carrier_id, **data.model_dump()))
