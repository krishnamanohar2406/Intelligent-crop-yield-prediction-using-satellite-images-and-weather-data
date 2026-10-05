from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
import traceback

from services.soil_service import analyze_soil

router = APIRouter()

class SoilRequest(BaseModel):
    geometry: Dict[str, Any]

@router.post("/analyze")
async def analyze_soil_endpoint(request: SoilRequest):
    try:
        result = analyze_soil(request.geometry)
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))
