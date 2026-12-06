from fastapi import APIRouter

from ..dependencies import Service

router = APIRouter(tags=["Sistem"])


@router.get("/health")
def health(use_case: Service):
    return {"status": "ok", "planning_date": use_case.today}
