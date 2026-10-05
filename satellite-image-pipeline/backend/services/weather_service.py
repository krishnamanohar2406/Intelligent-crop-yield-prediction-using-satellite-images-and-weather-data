import requests
from datetime import datetime
import traceback

def get_nasa_power_weather(lat, lon, start_date, end_date):
    """
    Retrieve historical weather data from NASA POWER API.
    start_date, end_date format: 'YYYY-MM-DD'
    """
    try:
        # Convert dates to YYYYMMDD
        start = start_date.replace("-", "")
        end = end_date.replace("-", "")
        
        url = "https://power.larc.nasa.gov/api/temporal/daily/point"
        params = {
            "parameters": "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,ALLSKY_SFC_SW_DWN,WS10M",
            "community": "AG",
            "longitude": lon,
            "latitude": lat,
            "start": start,
            "end": end,
            "format": "JSON"
        }
        
        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()
        data = response.json()
        
        features = data.get("properties", {}).get("parameter", {})
        
        # NASA POWER returns -999 for missing values.
        def clean_val(val):
            return None if val == -999 else val

        daily_data = []
        monthly_data_dict = {}
        
        t2m = features.get("T2M", {})
        t2m_max = features.get("T2M_MAX", {})
        t2m_min = features.get("T2M_MIN", {})
        precip = features.get("PRECTOTCORR", {})
        rh2m = features.get("RH2M", {})
        solar = features.get("ALLSKY_SFC_SW_DWN", {})
        wind = features.get("WS10M", {})
        
        summary_stats = {
            "T2M": [], "PRECTOTCORR": [], "RH2M": [], "ALLSKY_SFC_SW_DWN": [], "WS10M": []
        }

        # Iterate over days
        for date_str in t2m.keys():
            # date_str is YYYYMMDD
            formatted_date = f"{date_str[:4]}-{date_str[4:6]}-{date_str[6:]}"
            month_key = f"{date_str[:4]}-{date_str[4:6]}"
            
            day_t2m = clean_val(t2m.get(date_str))
            day_t2m_max = clean_val(t2m_max.get(date_str))
            day_t2m_min = clean_val(t2m_min.get(date_str))
            day_precip = clean_val(precip.get(date_str))
            day_rh2m = clean_val(rh2m.get(date_str))
            day_solar = clean_val(solar.get(date_str))
            day_wind = clean_val(wind.get(date_str))
            
            daily_data.append({
                "date": formatted_date,
                "T2M": day_t2m,
                "T2M_MAX": day_t2m_max,
                "T2M_MIN": day_t2m_min,
                "PRECTOTCORR": day_precip,
                "RH2M": day_rh2m,
                "ALLSKY_SFC_SW_DWN": day_solar,
                "WS10M": day_wind
            })
            
            # Aggregate for monthly
            if month_key not in monthly_data_dict:
                monthly_data_dict[month_key] = {
                    "date": month_key,
                    "T2M": [], "PRECTOTCORR": [], "RH2M": [], "ALLSKY_SFC_SW_DWN": [], "WS10M": []
                }
            
            if day_t2m is not None: monthly_data_dict[month_key]["T2M"].append(day_t2m)
            if day_precip is not None: monthly_data_dict[month_key]["PRECTOTCORR"].append(day_precip)
            if day_rh2m is not None: monthly_data_dict[month_key]["RH2M"].append(day_rh2m)
            if day_solar is not None: monthly_data_dict[month_key]["ALLSKY_SFC_SW_DWN"].append(day_solar)
            if day_wind is not None: monthly_data_dict[month_key]["WS10M"].append(day_wind)

            # For summary
            if day_t2m is not None: summary_stats["T2M"].append(day_t2m)
            if day_precip is not None: summary_stats["PRECTOTCORR"].append(day_precip)
            if day_rh2m is not None: summary_stats["RH2M"].append(day_rh2m)
            if day_solar is not None: summary_stats["ALLSKY_SFC_SW_DWN"].append(day_solar)
            if day_wind is not None: summary_stats["WS10M"].append(day_wind)
            
        # Format monthly data
        monthly_data = []
        for m_key, m_vals in monthly_data_dict.items():
            monthly_data.append({
                "date": m_key,
                "T2M": round(sum(m_vals["T2M"])/len(m_vals["T2M"]), 2) if m_vals["T2M"] else None,
                "PRECTOTCORR": round(sum(m_vals["PRECTOTCORR"]), 2) if m_vals["PRECTOTCORR"] else None, # Sum for precip
                "RH2M": round(sum(m_vals["RH2M"])/len(m_vals["RH2M"]), 2) if m_vals["RH2M"] else None,
                "ALLSKY_SFC_SW_DWN": round(sum(m_vals["ALLSKY_SFC_SW_DWN"])/len(m_vals["ALLSKY_SFC_SW_DWN"]), 2) if m_vals["ALLSKY_SFC_SW_DWN"] else None,
                "WS10M": round(sum(m_vals["WS10M"])/len(m_vals["WS10M"]), 2) if m_vals["WS10M"] else None,
            })
            
        monthly_data = sorted(monthly_data, key=lambda x: x["date"])
        daily_data = sorted(daily_data, key=lambda x: x["date"])
        
        # Summary
        summary = {
            "average_temperature": round(sum(summary_stats["T2M"])/len(summary_stats["T2M"]), 2) if summary_stats["T2M"] else None,
            "total_rainfall": round(sum(summary_stats["PRECTOTCORR"]), 2) if summary_stats["PRECTOTCORR"] else None,
            "average_humidity": round(sum(summary_stats["RH2M"])/len(summary_stats["RH2M"]), 2) if summary_stats["RH2M"] else None,
            "average_solar_radiation": round(sum(summary_stats["ALLSKY_SFC_SW_DWN"])/len(summary_stats["ALLSKY_SFC_SW_DWN"]), 2) if summary_stats["ALLSKY_SFC_SW_DWN"] else None,
            "average_wind_speed": round(sum(summary_stats["WS10M"])/len(summary_stats["WS10M"]), 2) if summary_stats["WS10M"] else None,
        }
        
        return {
            "location": {
                "latitude": lat,
                "longitude": lon
            },
            "daily": daily_data,
            "monthly": monthly_data,
            "summary": summary
        }

    except Exception as e:
        print(f"Error fetching NASA POWER data: {e}")
        print(traceback.format_exc())
        return {"error": "Failed to retrieve weather data."}

def get_demo_weather(lat, lon, start_date, end_date):
    """Fallback if API fails."""
    return {"error": "NASA POWER API failed."}
