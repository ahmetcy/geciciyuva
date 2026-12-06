from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Request

from ...application.auth import require_account
from ...domain.entities import Listing
from ..dependencies import AppSettings, CurrentUser, Repo, Service
from .schemas import Identifier, ListingInput, RecommendationResponse

router = APIRouter(prefix="/housing", tags=["Konutlar"])


@router.get("/recommendations", response_model=list[RecommendationResponse])
def recommendations(
    household_id: Identifier, request: Request, user: CurrentUser, use_case: Service, config: AppSettings,
):
    require_account(user, "household", household_id)
    request.app.state.runtime.limit("recommendations", user.id, config.recommendations_limit)
    return [
        RecommendationResponse(listing=item.listing, score=item.score, reasons=item.reasons)
        for item in use_case.recommendations(household_id)
    ]


@router.get("", response_model=list[Listing])
def list_housing(
    repo: Repo,
    user: CurrentUser,
    owner_id: Identifier | None = None,
    latitude: Annotated[float | None, Query(ge=-90, le=90)] = None,
    longitude: Annotated[float | None, Query(ge=-180, le=180)] = None,
    radius_m: Annotated[int | None, Query(ge=1, le=100000)] = None,
):
    if owner_id is not None:
        require_account(user, "owner", owner_id)
    near = None
    if any(value is not None for value in (latitude, longitude, radius_m)):
        if latitude is None or longitude is None or radius_m is None:
            raise HTTPException(422, "Enlem, boylam ve yarıçap birlikte gönderilmelidir.")
        near = (latitude, longitude, radius_m)
    return repo.list_listings(owner_id, near)


@router.post("", response_model=Listing, status_code=201)
def create_listing(data: ListingInput, user: CurrentUser, use_case: Service):
    require_account(user, "owner", data.owner_id)
    return use_case.save_listing(Listing(str(uuid4()), **data.model_dump()), create=True)


@router.put("/{listing_id}", response_model=Listing)
def update_listing(listing_id: Identifier, data: ListingInput, user: CurrentUser, use_case: Service):
    require_account(user, "owner", data.owner_id)
    return use_case.save_listing(Listing(listing_id, **data.model_dump()))
