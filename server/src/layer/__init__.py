from fastapi import APIRouter

from layer.builtin import router as builtin_router
from layer.copernicus import router as copernicus_router
from layer.landsat import router as landsat_router
from layer.rws_waterinfo import router as rws_router

router = APIRouter()
router.include_router(builtin_router)
router.include_router(copernicus_router)
router.include_router(landsat_router)
router.include_router(rws_router)
