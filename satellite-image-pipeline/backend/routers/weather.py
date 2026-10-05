from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import traceback

from services.weather_service import get_nasa_power_weather

router = APIRouter()

class WeatherRequest(BaseModel):
    latitude: float
    longitude: float
    start_date: str
    end_date: str

@router.post("/analyze")
async def analyze_weather(request: WeatherRequest):
    try:
        result = get_nasa_power_weather(
            request.latitude,
            request.longitude,
            request.start_date,
            request.end_date
        )
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except Exception as e:
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))
