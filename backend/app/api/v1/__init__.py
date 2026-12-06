from fastapi import APIRouter, Depends

from ..dependencies import limit_api
from . import account, auth, carriers, evacuations, households, housing, matches, moves, system

router = APIRouter(prefix="/v1", dependencies=[Depends(limit_api)])
router.include_router(system.router)
router.include_router(auth.router)
router.include_router(account.profile_router)
router.include_router(account.notification_router)
router.include_router(households.router)
router.include_router(housing.router)
router.include_router(carriers.router)
router.include_router(evacuations.router)
router.include_router(matches.router)
router.include_router(moves.router)
