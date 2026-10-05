from shapely.geometry import shape

def get_bbox(geometry: dict):
    """
    Returns the bounding box (min_lon, min_lat, max_lon, max_lat)
    for a given GeoJSON geometry dictionary.
    """
    geom = shape(geometry)
    return geom.bounds
