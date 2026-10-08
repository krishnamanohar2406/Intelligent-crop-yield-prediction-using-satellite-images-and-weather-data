from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
import traceback
import hashlib

from services.sentinel_image_service import get_sentinel2_image_layer, get_sentinel2_download_url
from utils.cache import get_geometry_hash, get_image_cache, set_image_cache

router = APIRouter()

class ImageLayerRequest(BaseModel):
    geometry: Dict[str, Any]
    date: str
    layer: str
    cloud_threshold: int = 20

@router.post("/layer")
async def get_image_layer(request: ImageLayerRequest):
    try:
        # Cache Key Generation
        geom_hash = get_geometry_hash(request.geometry)
        cache_key = f"{geom_hash}_{request.date}_{request.layer}_{request.cloud_threshold}"
        
        cached_result = get_image_cache(cache_key)
        if cached_result:
            return cached_result
            
        result = get_sentinel2_image_layer(
            request.geometry,
            request.date,
            request.layer,
            request.cloud_threshold
        )
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
            
        # Cache the result
        set_image_cache(cache_key, result)
        return result
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/download")
async def download_image_layer(request: ImageLayerRequest):
    try:
        result = get_sentinel2_download_url(
            request.geometry,
            request.date,
            request.layer,
            request.cloud_threshold
        )
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))
