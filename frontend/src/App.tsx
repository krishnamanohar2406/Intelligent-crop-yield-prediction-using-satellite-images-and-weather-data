import { useState } from 'react';
import axios from 'axios';
import MapComponent from './components/MapComponent';
import Dashboard from './components/Dashboard';

function App() {
  const [polygon, setPolygon] = useState<any>(null);
  const [startDate, setStartDate] = useState('2020-01-01');
  const [endDate, setEndDate] = useState('2025-12-31');
  const [cloudThreshold, setCloudThreshold] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState('');

  const handleGetParameters = async () => {
    if (!polygon) {
      setError('Please draw a polygon on the map first.');
      return;
    }
    
    setLoading(true);
    setError('');
    setResults(null);
    setLoadingStatus('Initializing Request...');
    
    try {
      setLoadingStatus('Validating field & searching Sentinel-2 archive...');
      
      const payload = {
        geometry: polygon.geometry,
        start_date: startDate,
        end_date: endDate,
        cloud_threshold: cloudThreshold
      };
      
      const response = await axios.post('http://localhost:8000/api/sentinel/analyze', payload);
      
      setLoadingStatus('Complete');
      setResults(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'An error occurred during processing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* HEADER */}
      <header className="bg-green-700 text-white p-4 shadow-md">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold">Sentinel-2 Crop Monitoring Dashboard</h1>
          <p className="text-sm opacity-90">Interactive field-level vegetation index time-series analysis</p>
        </div>
      </header>

      {/* INFO BANNER */}
      <div className="bg-blue-50 border-b border-blue-100 p-3 text-sm text-blue-800">
        <div className="container mx-auto">
          <strong>Info:</strong> Vegetation indices are calculated from Sentinel-2 surface reflectance imagery over the user-defined field boundary. Cloud and cloud-shadow affected observations are filtered before calculating field-level statistics.
        </div>
      </div>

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
            {loading ? 'Processing...' : 'GET PARAMETERS'}
          </button>
        </section>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* MAP */}
          <div className="lg:col-span-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200 h-[500px] flex flex-col">
            <h2 className="text-lg font-bold mb-2">Field Map</h2>
            <div className="flex-grow rounded overflow-hidden border border-gray-300">
              <MapComponent onPolygonComplete={setPolygon} />
            </div>
            {polygon && (
              <div className="mt-4 text-sm bg-gray-50 p-3 rounded border border-gray-200">
                <p><strong>Status:</strong> Polygon Selected</p>
                <p><strong>Vertices:</strong> {polygon.geometry.coordinates[0].length}</p>
              </div>
            )}
          </div>

          {/* RESULTS DASHBOARD */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center bg-white p-6 rounded-lg shadow-sm border border-gray-200 min-h-[500px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700 mb-4"></div>
                <p className="text-lg font-medium text-gray-700">Processing Sentinel-2 imagery...</p>
                <p className="text-sm text-gray-500 mt-2">{loadingStatus}</p>
              </div>
            ) : results ? (
              <Dashboard results={results} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center bg-white p-6 rounded-lg shadow-sm border border-gray-200 text-gray-500 min-h-[500px]">
                <p>Draw a field on the map and click "Get Parameters" to see analysis results.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
