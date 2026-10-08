import { useState } from 'react';
import axios from 'axios';
import MapComponent from './components/MapComponent';
import Dashboard from './components/Dashboard';
import WeatherDashboard from './components/WeatherDashboard';
import SoilDashboard from './components/SoilDashboard';
import SentinelImagery from './components/SentinelImagery';

function App() {
  const [polygon, setPolygon] = useState<any>(null);
  const [startDate, setStartDate] = useState('2020-01-01');
  const [endDate, setEndDate] = useState('2025-12-31');
  const [cloudThreshold, setCloudThreshold] = useState(20);
  
  const [activeTileLayer, setActiveTileLayer] = useState<{url: string; opacity: number} | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Results states
  const [sentinelResults, setSentinelResults] = useState<any>(null);
  const [weatherResults, setWeatherResults] = useState<any>(null);
  const [soilResults, setSoilResults] = useState<any>(null);
  
  // Loading flags for precise UI updates
  const [loadStatus, setLoadStatus] = useState({
    sentinel: false,
    weather: false,
    soil: false,
    weatherError: '',
    soilError: ''
  });

  const getCentroid = (coords: any[]) => {
    let latSum = 0;
    let lonSum = 0;
    coords[0].forEach((c: any) => {
      lonSum += c[0];
      latSum += c[1];
    });
    return {
      lat: latSum / coords[0].length,
      lon: lonSum / coords[0].length
    };
  };

  const handleGetParameters = async () => {
    if (!polygon) {
      setError('Please draw a polygon on the map first.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    setSentinelResults(null);
    setWeatherResults(null);
    setSoilResults(null);
    setActiveTileLayer(null);
    
    setLoadStatus({
      sentinel: false,
      weather: false,
      soil: false,
      weatherError: '',
      soilError: ''
    });
    
    try {
      // 1. Sentinel-2 API Call
      const sentinelPayload = {
        geometry: polygon.geometry,
        start_date: startDate,
        end_date: endDate,
        cloud_threshold: cloudThreshold
      };
      
      const sentinelReq = await axios.post('http://localhost:8000/api/sentinel/analyze', sentinelPayload);
      setSentinelResults(sentinelReq.data);
      setLoadStatus(prev => ({...prev, sentinel: true}));

      // Calculate centroid for weather
      const center = sentinelReq.data?.field?.center || getCentroid(polygon.geometry.coordinates);

      // 2. Weather API Call (Async parallel with Soil)
      const weatherPayload = {
        latitude: center.lat,
        longitude: center.lon,
        start_date: startDate,
        end_date: endDate
      };
      
      const weatherPromise = axios.post('http://localhost:8000/api/weather/analyze', weatherPayload)
        .then(res => {
          setWeatherResults(res.data);
          setLoadStatus(prev => ({...prev, weather: true}));
        })
        .catch(err => {
          console.error("Weather API error", err);
          setLoadStatus(prev => ({...prev, weatherError: 'Weather data could not be retrieved.'}));
        });

      // 3. Soil API Call (Async parallel with Weather)
      const soilPayload = {
        geometry: polygon.geometry
      };
      
      const soilPromise = axios.post('http://localhost:8000/api/soil/analyze', soilPayload)
        .then(res => {
          setSoilResults(res.data);
          setLoadStatus(prev => ({...prev, soil: true}));
        })
        .catch(err => {
          console.error("Soil API error", err);
          setLoadStatus(prev => ({...prev, soilError: 'Soil data could not be retrieved.'}));
        });

      // Wait for both to finish
      await Promise.all([weatherPromise, soilPromise]);

    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'An error occurred during Sentinel-2 processing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* HEADER */}
      <header className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-50">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold">Sentinel-2 Crop Monitoring Dashboard</h1>
          <p className="text-sm opacity-90">Interactive field-level vegetation index time-series analysis</p>
        </div>
      </header>

      <main className="flex-grow container mx-auto p-4 flex flex-col gap-6">
        
        {/* CONTROLS */}
        <section className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-wrap gap-6 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-gray-700">START YEAR</label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-300 rounded p-2 text-sm w-40"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-gray-700">END YEAR</label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-300 rounded p-2 text-sm w-40"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-gray-700">CLOUD THRESHOLD (%)</label>
            <input 
              type="number" 
              value={cloudThreshold}
              onChange={(e) => setCloudThreshold(Number(e.target.value))}
              min="0" max="100"
              className="border border-gray-300 rounded p-2 text-sm w-24"
            />
          </div>

          <button 
            onClick={handleGetParameters}
            disabled={loading}
            className="ml-auto bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'PROCESSING...' : 'GET PARAMETERS'}
          </button>
        </section>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {/* MAP & LOADING SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200 h-[500px] flex flex-col sticky top-24">
            <h2 className="text-lg font-bold mb-2">Location / Field Map</h2>
            <div className="flex-grow rounded overflow-hidden border border-gray-300 z-0">
              <MapComponent onPolygonComplete={setPolygon} activeTileLayer={activeTileLayer} />
            </div>
            {polygon && (
              <div className="mt-4 text-sm bg-gray-50 p-3 rounded border border-gray-200">
                <p><strong>Status:</strong> Polygon Selected</p>
                <p><strong>Vertices:</strong> {polygon.geometry.coordinates[0].length}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            {!loading && !sentinelResults && (
               <div className="h-full flex flex-col items-center justify-center bg-white p-6 rounded-lg shadow-sm border border-gray-200 text-gray-500 min-h-[500px]">
                 <p>Draw a field on the map and click "Get Parameters" to see analysis results.</p>
               </div>
            )}
            
            {loading && (
              <div className="h-full flex flex-col items-center justify-center bg-white p-8 rounded-lg shadow-sm border border-gray-200 min-h-[500px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700 mb-6"></div>
                <h3 className="text-xl font-bold text-gray-700 mb-4">Processing field analysis...</h3>
                
                <div className="w-full max-w-md space-y-3 text-sm font-medium text-gray-600">
                  <div className="flex items-center">
                    <span className="w-6 text-green-600 font-bold">✓</span> Validating field
                  </div>
                  <div className="flex items-center">
                    <span className="w-6 text-green-600 font-bold">{loadStatus.sentinel ? '✓' : (
                      <span className="animate-pulse text-blue-500">...</span>
                    )}</span> 
                    Processing Sentinel-2 imagery & Calculating vegetation indices
                  </div>
                  <div className="flex items-center">
                    <span className="w-6 text-green-600 font-bold">{loadStatus.weather ? '✓' : (
                      loadStatus.weatherError ? <span className="text-red-500">✗</span> : (loadStatus.sentinel ? <span className="animate-pulse text-blue-500">...</span> : '')
                    )}</span> 
                    Retrieving historical weather (NASA POWER)
                  </div>
                  <div className="flex items-center">
                    <span className="w-6 text-green-600 font-bold">{loadStatus.soil ? '✓' : (
                      loadStatus.soilError ? <span className="text-red-500">✗</span> : (loadStatus.sentinel ? <span className="animate-pulse text-blue-500">...</span> : '')
                    )}</span> 
                    Retrieving soil properties (ISRIC SoilGrids)
                  </div>
                </div>
              </div>
            )}

            {/* RESULTS VERTICAL STACK */}
            {!loading && sentinelResults && (
              <div className="flex flex-col gap-8 pb-12">
                
                {/* 1. SENTINEL-2 */}
                <div id="sentinel-section">
                  <Dashboard results={sentinelResults} />
                  
                  {/* NEW: Sentinel-2 Multispectral Imagery */}
                  <SentinelImagery 
                    timeseries={sentinelResults.timeseries} 
                    polygon={polygon} 
                    cloudThreshold={cloudThreshold} 
                    onTileLayerChange={setActiveTileLayer}
                  />
                </div>

                {/* 2. WEATHER */}
                <div id="weather-section">
                  {loadStatus.weatherError ? (
                    <div className="bg-red-50 text-red-700 p-4 rounded border border-red-200 font-medium">
                      {loadStatus.weatherError}
                    </div>
                  ) : (
                    <WeatherDashboard results={weatherResults} />
                  )}
                </div>

                {/* 3. SOIL */}
                <div id="soil-section">
                  {loadStatus.soilError ? (
                    <div className="bg-red-50 text-red-700 p-4 rounded border border-red-200 font-medium">
                      {loadStatus.soilError}
                    </div>
                  ) : (
                    <SoilDashboard results={soilResults} />
                  )}
                </div>

              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}

export default App;
