import requests
import traceback
import statistics
import math

def get_centroid(coords):
    lons = [c[0] for c in coords]
    lats = [c[1] for c in coords]
    return sum(lats) / len(lats), sum(lons) / len(lons)

def get_bbox(coords):
    lons = [c[0] for c in coords]
    lats = [c[1] for c in coords]
    return min(lats), max(lats), min(lons), max(lons)

def get_soilgrids_data(geojson_polygon):
    try:
        coords = geojson_polygon['coordinates'][0]
        min_lat, max_lat, min_lon, max_lon = get_bbox(coords)
        c_lat, c_lon = get_centroid(coords)
        
        # Sample points to get spatial variance.
        # Centroid + 4 corners of bbox (shrunk slightly to be near/in the field)
        lat_offset = (max_lat - min_lat) * 0.2
        lon_offset = (max_lon - min_lon) * 0.2
        
        points = [
            (c_lat, c_lon),
            (c_lat + lat_offset, c_lon + lon_offset),
            (c_lat - lat_offset, c_lon - lon_offset),
            (c_lat + lat_offset, c_lon - lon_offset),
            (c_lat - lat_offset, c_lon + lon_offset),
        ]
        
        # Properties to fetch
        # phh2o: pH, soc: soil organic carbon, nitrogen: total nitrogen
        # clay, sand, silt
        # bdod: bulk density, cec: cation exchange capacity
        properties_list = ["phh2o", "soc", "nitrogen", "clay", "sand", "silt", "bdod", "cec"]
        
        all_data = []
        for lat, lon in points:
            url = f"https://rest.isric.org/soilgrids/v2.0/properties/query"
            params = {
                "lon": lon,
                "lat": lat,
                "property": properties_list
            }
            try:
                resp = requests.get(url, params=params, timeout=10)
                if resp.status_code == 200:
                    all_data.append(resp.json())
            except:
                pass
                
        if not all_data:
            return {"error": "Failed to retrieve soil data."}
            
        # Parse and aggregate
        # The API returns data in layers, each layer has depths: '0-5cm', '5-15cm', etc.
        # We need to construct stats per property per depth.
        
        aggregated = {}
        for prop in properties_list:
            aggregated[prop] = {}
        
        # Units mapping from API response:
        # e.g., phh2o unit is pH*10. We need to divide by the mapped conversion factor!
        unit_info = {}
        
        for data_point in all_data:
            layers = data_point.get("properties", {}).get("layers", [])
            for layer in layers:
                prop_name = layer.get("name")
                if prop_name not in properties_list:
                    continue
                    
                unit_measure = layer.get("unit_measure", {})
                factor = unit_measure.get("d_factor", 10)
                unit_str = unit_measure.get("target_units", "")
                unit_info[prop_name] = {"unit": unit_str, "factor": factor}
                
                depths = layer.get("depths", [])
                for depth in depths:
                    label = depth.get("label")
                    val = depth.get("values", {}).get("mean")
                    if val is not None:
                        real_val = val / factor
                        if label not in aggregated[prop_name]:
                            aggregated[prop_name][label] = []
                        aggregated[prop_name][label].append(real_val)
                        
        # Calculate stats
        results = {}
        for prop in properties_list:
            results[prop] = {
                "unit": unit_info.get(prop, {}).get("unit", ""),
                "depths": {}
            }
            for depth_label, values in aggregated[prop].items():
                if values:
                    mean_val = sum(values) / len(values)
                    min_val = min(values)
                    max_val = max(values)
                    std_val = statistics.stdev(values) if len(values) > 1 else 0.0
                    
                    results[prop]["depths"][depth_label] = {
                        "mean": round(mean_val, 2),
                        "min": round(min_val, 2),
                        "max": round(max_val, 2),
                        "std": round(std_val, 2)
                    }
                    
        return {"properties": results}
        
    except Exception as e:
        print(f"Error fetching SoilGrids: {e}")
        print(traceback.format_exc())
        return {"error": "Failed to process soil data."}
