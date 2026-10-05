from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
import traceback

from services.sentinel_service import get_sentinel2_timeseries, get_demo_timeseries, init_gee

router = APIRouter()

class AnalyzeRequest(BaseModel):
    geometry: Dict[str, Any]
    start_date: str
    end_date: str
    cloud_threshold: int = 20

@router.post("/analyze")
async def analyze_sentinel(request: AnalyzeRequest):
    try:
        success = init_gee()
        if not success:
            return get_demo_timeseries(request.geometry, request.start_date, request.end_date)
                
        result = get_sentinel2_timeseries(
            request.geometry,
            request.start_date,
            request.end_date,
            request.cloud_threshold
        )
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))
