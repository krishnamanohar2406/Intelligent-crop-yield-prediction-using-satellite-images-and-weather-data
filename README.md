# Sentinel-2 Crop Monitoring Dashboard

A complete interactive web dashboard for agricultural satellite-data analysis using Sentinel-2 imagery via Google Earth Engine.

## Architecture

*   **Frontend**: React, TypeScript, Vite, TailwindCSS
    *   **Map**: react-leaflet & leaflet-draw for interactive polygon drawing and location search.
    *   **Charts & Tables**: Recharts for interactive time-series and custom data table for exporting CSV.
*   **Backend**: Python, FastAPI
    *   **Satellite Processing**: Google Earth Engine (GEE) Python API.
    *   **Data Source**: `COPERNICUS/S2_SR_HARMONIZED` (Sentinel-2 Level-2A surface reflectance).

## Setup Instructions

### 1. Backend (FastAPI + GEE)

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create a virtual environment (optional but recommended):
    ```bash
    python -m venv venv
    venv\Scripts\activate  # Windows
    ```
3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  **Google Earth Engine Authentication**:
    *   To use real Sentinel-2 data, you must authenticate with GEE.
    *   Run the following command in your terminal and follow the instructions:
        ```bash
        earthengine authenticate
        ```
    *   Alternatively, set up a Service Account and add `GEE_PROJECT_ID=your-project-id` to the `backend/.env` file.
    *   **Demo Mode**: If GEE is not authenticated, the backend will automatically fallback to a "Demo Mode" generating simulated, realistic-looking data to allow frontend development/testing without GEE credentials.
5.  Start the FastAPI server:
    ```bash
    uvicorn main:app --reload
    ```
    The API will be available at `http://localhost:8000`.

### 2. Frontend (React)

1.  Open a new terminal and navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:5173`.

## Features
*   Interactive Map with location search and polygon drawing.
*   Customizable start/end year and cloud cover threshold.
*   Automated spatial and temporal filtering on the GEE server.
*   Calculates NDVI, EVI, NDRE, NDMI, and SAVI based on precise Sentinel-2 band combinations.
*   Field-level statistics (mean values over the drawn polygon).
*   Interactive time-series charts with hover, toggle, and zoom.
*   Detailed data table with sorting, pagination, and CSV export.

## Known Limitations (First Version)
*   Relies strictly on Sentinel-2 optical data (cloud cover can reduce available observations).
*   Does not yet implement NISAR, Bhoonidhi, or weather/soil data fusion.
*   Processing time depends on the size of the drawn polygon, the date range, and GEE quota limits.

## Project Structure
```text
.
├── backend/
│   ├── main.py            # FastAPI server
│   ├── gee_processor.py   # Earth Engine logic & indices calculations
│   ├── requirements.txt   # Python dependencies
│   └── .env.example       # Example environment file
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── MapComponent.tsx    # Leaflet map
    │   │   ├── Dashboard.tsx       # Results container
    │   │   ├── TimeSeriesChart.tsx # Recharts implementation
    │   │   └── DataTable.tsx       # Table & CSV download
    │   ├── App.tsx             # Main layout and API calls
    │   ├── index.css           # Tailwind styles
    │   └── main.tsx            # React entry
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.ts
```