import ee
import os
from dotenv import load_dotenv

load_dotenv()

IS_GEE_INIT = False

def init_gee():
    global IS_GEE_INIT
    if IS_GEE_INIT:
        return True
        
    try:
        project_id = os.getenv("GEE_PROJECT_ID")
        if project_id:
            ee.Initialize(project=project_id)
        else:
            ee.Initialize()
        print("Earth Engine initialized successfully.")
        IS_GEE_INIT = True
        return True
    except Exception as e:
        print(f"Earth Engine initialization failed. Trying to authenticate... Error: {e}")
        IS_GEE_INIT = False
        return False

def get_sentinel2_timeseries(geojson_polygon, start_date, end_date, cloud_threshold=20):
    """
    Process Sentinel-2 data to extract vegetation indices for a specific polygon.
    """
    if not IS_GEE_INIT:
        success = init_gee()
        if not success:
            raise Exception("Google Earth Engine could not be initialized. Please authenticate.")

    # Convert GeoJSON to ee.Geometry
    if geojson_polygon['type'] == 'Polygon':
        coords = geojson_polygon['coordinates']
        roi = ee.Geometry.Polygon(coords)
    else:
        raise ValueError("Only Polygon geometry is supported")

    # Cloud masking function using SCL
    def mask_s2_clouds(image):
        scl = image.select('SCL')
        # SCL classification:
        # 3: Cloud shadows
        # 7: Unclassified (sometimes cirrus/cloud edges)
        # 8: Cloud medium probability
        # 9: Cloud high probability
        # 10: Thin cirrus
        # 11: Snow/ice
        mask = scl.neq(3).And(scl.neq(7)).And(scl.neq(8)).And(scl.neq(9)).And(scl.neq(10)).And(scl.neq(11))
        return image.updateMask(mask)

    # Function to calculate indices
    def add_indices(image):
        # Bands: 
        # B2: Blue, B4: Red, B5: Red Edge 1, B8: NIR, B8A: Narrow NIR, B11: SWIR 1
        
        # NDVI = (NIR - Red) / (NIR + Red)
        ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
        
        # EVI = 2.5 * ((NIR - Red) / (NIR + 6 * Red - 7.5 * Blue + 1))
        # Note: Sentinel-2 reflectance is often scaled by 10000. 
        # The S2_SR_HARMONIZED collection is scaled by 10000. We should divide by 10000 for EVI formula.
        img_scaled = image.divide(10000.0)
        
        evi = img_scaled.expression(
            '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))', {
                'NIR': img_scaled.select('B8'),
                'RED': img_scaled.select('B4'),
                'BLUE': img_scaled.select('B2')
            }).rename('EVI')
            
        # NDRE = (NIR - RedEdge) / (NIR + RedEdge)
        # NIR = B8A, RedEdge = B5
        ndre = image.normalizedDifference(['B8A', 'B5']).rename('NDRE')
        
        # NDMI = (NIR - SWIR) / (NIR + SWIR)
        # NIR = B8, SWIR = B11
        ndmi = image.normalizedDifference(['B8', 'B11']).rename('NDMI')
        
        # SAVI = ((NIR - Red) / (NIR + Red + L)) * (1 + L)
        savi = img_scaled.expression(
            '((NIR - RED) / (NIR + RED + 0.5)) * (1.0 + 0.5)', {
                'NIR': img_scaled.select('B8'),
                'RED': img_scaled.select('B4')
            }).rename('SAVI')
            
        return image.addBands([ndvi, evi, ndre, ndmi, savi])

    # Build collection
    collection = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
                  .filterBounds(roi)
                  .filterDate(start_date, end_date)
                  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloud_threshold)))
                  
    # Check if collection is empty
    count = collection.size().getInfo()
    if count == 0:
        return {"error": "No Sentinel-2 imagery found for the given parameters."}

    # Map cloud mask and indices
    processed_col = collection.map(mask_s2_clouds).map(add_indices)

    # Function to reduce region for an image
    def reduce_image(image):
        date = image.date().format('YYYY-MM-dd')
        
        # Reduce region
        stats = image.select(['NDVI', 'EVI', 'NDRE', 'NDMI', 'SAVI']).reduceRegion(
            reducer=ee.Reducer.mean().combine(
                reducer2=ee.Reducer.min(), sharedInputs=True
            ).combine(
                reducer2=ee.Reducer.max(), sharedInputs=True
            ).combine(
                reducer2=ee.Reducer.stdDev(), sharedInputs=True
            ).combine(
                reducer2=ee.Reducer.count(), sharedInputs=True
            ),
            geometry=roi,
            scale=10,
            maxPixels=1e9,
            bestEffort=True
        )
        
        # Original cloud cover percentage from image metadata
        cloud_pct = image.get('CLOUDY_PIXEL_PERCENTAGE')
        
        feature = ee.Feature(None, {
            'date': date,
            'cloud_pct': cloud_pct,
            'stats': stats
        })
        return feature

    # Apply reduction
    time_series_features = processed_col.map(reduce_image).getInfo()
    
    # Process output
    timeseries_data = []
    
    for feat in time_series_features['features']:
        props = feat['properties']
        stats = props.get('stats', {})
        
        # Filter out observations where we couldn't get a valid pixel count (or count is 0)
        # We check NDVI_count as a proxy for valid pixels
        valid_pixels = stats.get('NDVI_count', 0)
        
        if valid_pixels and valid_pixels > 0:
            timeseries_data.append({
                'date': props.get('date'),
                'cloud_pct': round(props.get('cloud_pct', 0), 2),
                'valid_pixels': valid_pixels,
                'ndvi': round(stats.get('NDVI_mean', 0), 4) if stats.get('NDVI_mean') is not None else None,
                'evi': round(stats.get('EVI_mean', 0), 4) if stats.get('EVI_mean') is not None else None,
                'ndre': round(stats.get('NDRE_mean', 0), 4) if stats.get('NDRE_mean') is not None else None,
                'ndmi': round(stats.get('NDMI_mean', 0), 4) if stats.get('NDMI_mean') is not None else None,
                'savi': round(stats.get('SAVI_mean', 0), 4) if stats.get('SAVI_mean') is not None else None,
            })
            
    # Calculate area and center
    area_sqm = roi.area().getInfo()
    centroid = roi.centroid().coordinates().getInfo()
    
    # Sort time series by date
    timeseries_data = sorted(timeseries_data, key=lambda x: x['date'])
    
    result = {
        "field": {
            "area_sqm": round(area_sqm, 2),
            "area_ha": round(area_sqm / 10000, 4),
            "center": {
                "lon": centroid[0],
                "lat": centroid[1]
            }
        },
        "summary": {
            "total_observations": count,
            "valid_observations": len(timeseries_data)
        },
        "timeseries": timeseries_data
    }
    
    return result

def get_demo_timeseries(geojson_polygon, start_date, end_date):
    """Fallback mock data generation if GEE is not configured"""
    import random
    from datetime import datetime, timedelta
    
    start = datetime.strptime(start_date, '%Y-%m-%d')
    end = datetime.strptime(end_date, '%Y-%m-%d')
    
    timeseries = []
    current = start
    while current <= end:
        timeseries.append({
            'date': current.strftime('%Y-%m-%d'),
            'cloud_pct': round(random.uniform(0, 50), 2),
            'valid_pixels': random.randint(100, 5000),
            'ndvi': round(random.uniform(0.2, 0.8), 4),
            'evi': round(random.uniform(0.1, 0.6), 4),
            'ndre': round(random.uniform(0.1, 0.5), 4),
            'ndmi': round(random.uniform(-0.2, 0.6), 4),
            'savi': round(random.uniform(0.15, 0.7), 4),
        })
        current += timedelta(days=random.randint(5, 15))
        
    # Get centroid manually for demo
    coords = geojson_polygon['coordinates'][0]
    lons = [c[0] for c in coords]
    lats = [c[1] for c in coords]
    
    return {
        "field": {
            "area_sqm": 15000,
            "area_ha": 1.5,
            "center": {
                "lon": sum(lons)/len(lons),
                "lat": sum(lats)/len(lats)
            }
        },
        "summary": {
            "total_observations": len(timeseries) + 5,
            "valid_observations": len(timeseries),
            "is_demo": True
        },
        "timeseries": timeseries
    }
