from fastapi import APIRouter

from layer.builtin import router as builtin_router
from layer.copernicus import router as copernicus_router

router = APIRouter()
router.include_router(builtin_router)
router.include_router(copernicus_router)
