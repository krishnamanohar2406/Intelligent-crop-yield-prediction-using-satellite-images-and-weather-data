from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from dotenv import load_dotenv

from routers import sentinel, weather, soil, sentinel_images
from services.sentinel_service import init_gee

load_dotenv()

app = FastAPI(title="Sentinel-2 Crop Monitoring API")

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sentinel.router, prefix="/api/sentinel", tags=["Sentinel-2"])
app.include_router(sentinel_images.router, prefix="/api/sentinel-images", tags=["Sentinel-2 Images"])
app.include_router(weather.router, prefix="/api/weather", tags=["Weather"])
app.include_router(soil.router, prefix="/api/soil", tags=["Soil"])

@app.on_event("startup")
async def startup_event():
    init_gee()

@app.get("/api/health")
async def health_check():
    success = init_gee()
    return {
        "status": "ok", 
        "gee_authenticated": success
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
