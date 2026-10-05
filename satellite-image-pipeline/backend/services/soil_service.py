import io
import rasterio
from rasterio.mask import mask
import numpy as np
from owslib.wcs import WebCoverageService
import concurrent.futures

from utils.cache import get_geometry_hash, get_soil_cache, set_soil_cache
from utils.geometry import get_bbox

SOILGRIDS_WCS = {
    "base_url": "https://maps.isric.org/mapserv",
    "maps": {
        "phh2o": "/map/phh2o.map",
        "nitrogen": "/map/nitrogen.map",
        "soc": "/map/soc.map",
        "clay": "/map/clay.map",
        "sand": "/map/sand.map",
        "silt": "/map/silt.map",
        "bdod": "/map/bdod.map",
        "cec": "/map/cec.map"
    },
    "units": {
        "phh2o": {"unit": "pH", "factor": 10.0},
        "nitrogen": {"unit": "cg/kg", "factor": 1.0},
        "soc": {"unit": "dg/kg", "factor": 10.0},
        "clay": {"unit": "g/kg", "factor": 10.0},
        "sand": {"unit": "g/kg", "factor": 10.0},
        "silt": {"unit": "g/kg", "factor": 10.0},
        "bdod": {"unit": "cg/cm3", "factor": 100.0},
        "cec": {"unit": "mmol(c)/kg", "factor": 10.0}
    },
    "depths": [
        "0-5cm", "5-15cm", "15-30cm", "30-60cm", "60-100cm", "100-200cm"
    ]
}

_WCS_CLIENTS = {}

def get_wcs_client(prop: str) -> WebCoverageService:
    if prop not in _WCS_CLIENTS:
        map_path = SOILGRIDS_WCS["maps"][prop]
        url = f'{SOILGRIDS_WCS["base_url"]}?map={map_path}'
        _WCS_CLIENTS[prop] = WebCoverageService(url, version='1.0.0')
    return _WCS_CLIENTS[prop]

def fetch_and_mask_coverage(prop, depth, geometry, minx, miny, maxx, maxy):
    try:
        wcs = get_wcs_client(prop)
        cov_id = f'{prop}_{depth}_mean'
        
        if cov_id not in wcs.contents:
            return prop, depth, None
            
        response = wcs.getCoverage(
            identifier=cov_id,
            crs='EPSG:4326',
            bbox=(minx, miny, maxx, maxy),
            resx=0.002, resy=0.002,
            format='GEOTIFF_INT16'
        )
        
        with rasterio.MemoryFile(response.read()) as memfile:
            with memfile.open() as dataset:
                out_image, out_transform = mask(dataset, [geometry], crop=True)
                nodata = dataset.nodata if dataset.nodata is not None else -32768
                valid_data = out_image[(out_image != nodata) & (out_image > -9999)]
                
                if valid_data.size > 0:
                    factor = SOILGRIDS_WCS["units"][prop]["factor"]
                    valid_data = valid_data / factor
                    
                    stats = {
                        "mean": round(float(np.mean(valid_data)), 2),
                        "min": round(float(np.min(valid_data)), 2),
                        "max": round(float(np.max(valid_data)), 2),
                        "std": round(float(np.std(valid_data)), 2),
                        "valid_pixels": valid_data.size
                    }
                    return prop, depth, stats
                else:
                    return prop, depth, None
    except Exception as e:
        print(f"Error in {prop}_{depth}: {e}")
        return prop, depth, None

def analyze_soil(geometry: dict):
    # 1. Check cache
    geom_hash = get_geometry_hash(geometry)
    cached = get_soil_cache(geom_hash)
    if cached:
        return cached

    # 2. Get bounding box
    bbox = get_bbox(geometry)
    minx, miny, maxx, maxy = bbox
    
    # Pad bbox slightly to ensure raster covers the polygon
    pad = 0.005
    minx -= pad
    miny -= pad
    maxx += pad
    maxy += pad
    
    results = {}
    for prop in SOILGRIDS_WCS["maps"].keys():
        results[prop] = {
            "unit": SOILGRIDS_WCS["units"][prop]["unit"],
            "depths": {}
        }
    
    # 3. Run WCS fetches in parallel
    futures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        for prop in SOILGRIDS_WCS["maps"].keys():
            for depth in SOILGRIDS_WCS["depths"]:
                futures.append(
                    executor.submit(fetch_and_mask_coverage, prop, depth, geometry, minx, miny, maxx, maxy)
                )
                
        for future in concurrent.futures.as_completed(futures):
            prop, depth, stats = future.result()
            if stats is not None:
                results[prop]["depths"][depth] = stats
                
    response = {"properties": results}
    
    # 4. Cache and return
    set_soil_cache(geom_hash, response)
    return response
