from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, List
import traceback
import os
from dotenv import load_dotenv

from gee_processor import get_sentinel2_timeseries, get_demo_timeseries, init_gee

load_dotenv()

app = FastAPI(title="Sentinel-2 Crop Monitoring API")

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

class AnalyzeRequest(BaseModel):
    geometry: Dict[str, Any]
    start_date: str
    end_date: str
    cloud_threshold: int = 20

@app.on_event("startup")
async def startup_event():
    # Try to init GEE on startup, but don't fail if credentials aren't set
    # It will fallback to demo mode if needed
    init_gee()

@app.post("/api/sentinel/analyze")
async def analyze_sentinel(request: AnalyzeRequest):
    try:
        # Check if GEE is initialized
        success = init_gee()
        
        # If we can't initialize it, use demo mode
        if not success:
            print("Using DEMO mode (GEE not authenticated)")
            return get_demo_timeseries(
                request.geometry, 
                request.start_date, 
                request.end_date
            )
                
        # Run actual GEE processing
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

@app.get("/api/health")
async def health_check():
    success = init_gee()
    return {
        "status": "ok", 
        "gee_authenticated": success
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
