import hashlib
import json

SOIL_CACHE = {}
IMAGE_CACHE = {}

def get_geometry_hash(geometry: dict) -> str:
    # Deterministic hash of geometry
    geo_str = json.dumps(geometry, sort_keys=True)
    return hashlib.md5(geo_str.encode('utf-8')).hexdigest()

def get_soil_cache(geom_hash: str):
    return SOIL_CACHE.get(geom_hash)

def set_soil_cache(geom_hash: str, data: dict):
    SOIL_CACHE[geom_hash] = data

def get_image_cache(cache_key: str):
    return IMAGE_CACHE.get(cache_key)

def set_image_cache(cache_key: str, data: dict):
    IMAGE_CACHE[cache_key] = data
