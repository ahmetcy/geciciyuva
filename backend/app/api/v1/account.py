from time import time_ns

from fastapi import APIRouter

from ...application.auth import Forbidden
from ...application.services import ProfileService
from ...domain.entities import AccountProfile, Notification
from ..dependencies import CurrentUser, Repo
from .schemas import AccountProfileInput, Identifier, SeenNotifications

profile_router = APIRouter(prefix="/profiles", tags=["Profiller"])
notification_router = APIRouter(prefix="/notifications", tags=["Bildirimler"])


@profile_router.get("/me", response_model=AccountProfile)
def get_profile(user: CurrentUser, repo: Repo):
    if user.role == "household":
        raise Forbidden("Hane profili hane uç noktasından yönetilir.")
    return ProfileService(repo).get(user.role, user.actor_id)


@profile_router.put("/me", response_model=AccountProfile)
def save_profile(data: AccountProfileInput, user: CurrentUser, repo: Repo):
    if user.role == "household":
        raise Forbidden("Hane profili hane uç noktasından yönetilir.")
    return ProfileService(repo).save(AccountProfile(user.role, user.actor_id, **data.model_dump()))


@notification_router.get("", response_model=list[Notification])
def inbox(user: CurrentUser, repo: Repo):
    return repo.list_notifications(user.role, user.actor_id)


@notification_router.post("/read", status_code=204)
def mark_read(data: SeenNotifications, user: CurrentUser, repo: Repo):
    repo.read_notifications(user.role, user.actor_id, data.ids, time_ns() // 1_000_000)


@notification_router.delete("/{notification_id}", status_code=204)
def delete_notification(notification_id: Identifier, user: CurrentUser, repo: Repo):
    repo.delete_notification(user.role, user.actor_id, notification_id)
