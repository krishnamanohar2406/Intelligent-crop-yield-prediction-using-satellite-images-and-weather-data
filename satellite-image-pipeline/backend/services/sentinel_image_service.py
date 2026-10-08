import ee
from services.sentinel_service import init_gee, IS_GEE_INIT

def get_sentinel2_image_layer(geojson_polygon, date_str, layer, cloud_threshold=20):
    if not init_gee():
        return {"error": "Google Earth Engine not authenticated."}

    # Convert GeoJSON to ee.Geometry
    if geojson_polygon['type'] == 'Polygon':
        coords = geojson_polygon['coordinates']
        roi = ee.Geometry.Polygon(coords)
    else:
        raise ValueError("Only Polygon geometry is supported")

    # Start date and end date (+1 day to capture the date)
    start_date = ee.Date(date_str)
    end_date = start_date.advance(1, 'day')

    def mask_s2_clouds(image):
        scl = image.select('SCL')
        mask = scl.neq(3).And(scl.neq(7)).And(scl.neq(8)).And(scl.neq(9)).And(scl.neq(10)).And(scl.neq(11))
        return image.updateMask(mask)

    def add_indices(image):
        ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
        img_scaled = image.divide(10000.0)
        evi = img_scaled.expression(
            '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))', {
                'NIR': img_scaled.select('B8'),
                'RED': img_scaled.select('B4'),
                'BLUE': img_scaled.select('B2')
            }).rename('EVI')
        return image.addBands([ndvi, evi])

    collection = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
                  .filterBounds(roi)
                  .filterDate(start_date, end_date)
                  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloud_threshold)))

    if collection.size().getInfo() == 0:
        return {"status": "no_data", "message": "No valid Sentinel-2 observation is available for the selected field and date."}

    # Use the first image on that date
    raw_image = ee.Image(collection.first())
    image_id = raw_image.id().getInfo()
    cloud_pct = raw_image.get('CLOUDY_PIXEL_PERCENTAGE').getInfo()

    # Process image
    processed_image = add_indices(mask_s2_clouds(raw_image))
    
    # Clip to field exactly
    clipped_image = processed_image.clip(roi)

    # Visualization params and selected image extraction
    vis_params = {}
    display_image = None
    
    layer = layer.upper()
    if layer in ['B2', 'B3', 'B4', 'B8']:
        # Scale reflection for visualization (S2 SR values are 0-10000 usually)
        display_image = clipped_image.select(layer)
        vis_params = {'min': 0, 'max': 3000, 'palette': ['black', 'white']}
    elif layer == 'NDVI':
        display_image = clipped_image.select('NDVI')
        vis_params = {'min': -1, 'max': 1, 'palette': ['red', 'yellow', 'green']}
    elif layer == 'EVI':
        display_image = clipped_image.select('EVI')
        vis_params = {'min': -1, 'max': 1, 'palette': ['red', 'yellow', 'green']}
    elif layer == 'TRUE_COLOR':
        display_image = clipped_image.select(['B4', 'B3', 'B2'])
        vis_params = {'min': 0, 'max': 3000}
    elif layer == 'FALSE_COLOR':
        display_image = clipped_image.select(['B8', 'B4', 'B3'])
        vis_params = {'min': 0, 'max': 3000}
    else:
        return {"error": f"Unsupported layer: {layer}"}

    # Generate Tile URL for the frontend Map
    map_id = display_image.getMapId(vis_params)
    tile_url = map_id['tile_fetcher'].url_format

    # Calculate band statistics specifically for the requested layer (or all base layers if wanted, but user asked for B2, B3, B4, B8, NDVI, EVI numericals. We can just return the URL and let the original numerical stats serve the purpose, but the prompt says: "Provide B2 mean... B8 mean... NDVI mean... EVI mean". We can calculate them here for the requested image).
    stats_image = clipped_image.select(['B2', 'B3', 'B4', 'B8', 'NDVI', 'EVI'])
    stats = stats_image.reduceRegion(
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
    ).getInfo()

    # Calculate field area
    area_sqm = roi.area().getInfo()
    
    # Return everything
    result = {
        "status": "success",
        "date": date_str,
        "image_id": image_id,
        "layer": layer,
        "tile_url": tile_url,
        "cloud_percentage": round(cloud_pct, 2),
        "field_area_ha": round(area_sqm / 10000, 4),
        "satellite": "Sentinel-2",
        "dataset": "COPERNICUS/S2_SR_HARMONIZED",
        "resolution": "10 m",
        "stats": stats
    }
    return result

def get_sentinel2_download_url(geojson_polygon, date_str, layer, cloud_threshold=20):
    if not init_gee():
        return {"error": "Google Earth Engine not authenticated."}

    # Convert GeoJSON to ee.Geometry
    if geojson_polygon['type'] == 'Polygon':
        coords = geojson_polygon['coordinates']
        roi = ee.Geometry.Polygon(coords)
    else:
        raise ValueError("Only Polygon geometry is supported")

    start_date = ee.Date(date_str)
    end_date = start_date.advance(1, 'day')

    def mask_s2_clouds(image):
        scl = image.select('SCL')
        mask = scl.neq(3).And(scl.neq(7)).And(scl.neq(8)).And(scl.neq(9)).And(scl.neq(10)).And(scl.neq(11))
        return image.updateMask(mask)

    def add_indices(image):
        ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
        img_scaled = image.divide(10000.0)
        evi = img_scaled.expression(
            '2.5 * ((NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1))', {
                'NIR': img_scaled.select('B8'),
                'RED': img_scaled.select('B4'),
                'BLUE': img_scaled.select('B2')
            }).rename('EVI')
        return image.addBands([ndvi, evi])

    collection = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
                  .filterBounds(roi)
                  .filterDate(start_date, end_date)
                  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloud_threshold)))

    if collection.size().getInfo() == 0:
        return {"status": "no_data", "message": "No valid observation available."}

    raw_image = ee.Image(collection.first())
    processed_image = add_indices(mask_s2_clouds(raw_image))
    clipped_image = processed_image.clip(roi)

    layer = layer.upper()
    if layer in ['B2', 'B3', 'B4', 'B8', 'NDVI', 'EVI']:
        download_image = clipped_image.select(layer)
    elif layer == 'TRUE_COLOR':
        download_image = clipped_image.select(['B4', 'B3', 'B2'])
    elif layer == 'FALSE_COLOR':
        download_image = clipped_image.select(['B8', 'B4', 'B3'])
    else:
        return {"error": f"Unsupported layer: {layer}"}

    # Generate Download URL
    try:
        url = download_image.getDownloadURL({
            'scale': 10,
            'region': roi,
            'format': 'GEO_TIFF'
        })
        return {"status": "success", "download_url": url}
    except Exception as e:
        return {"error": f"Failed to generate download URL: {str(e)}"}
