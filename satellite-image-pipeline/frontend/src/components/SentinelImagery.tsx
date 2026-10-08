import { useState, useEffect } from 'react';
import axios from 'axios';

interface SentinelImageryProps {
  timeseries: any[];
  polygon: any;
  cloudThreshold: number;
  onTileLayerChange: (layerInfo: { url: string; opacity: number } | null) => void;
}

const AVAILABLE_LAYERS = [
  { id: 'TRUE_COLOR', name: 'True Color (B4/B3/B2)' },
  { id: 'FALSE_COLOR', name: 'False Color (B8/B4/B3)' },
  { id: 'B2', name: 'B2 - Blue' },
  { id: 'B3', name: 'B3 - Green' },
  { id: 'B4', name: 'B4 - Red' },
  { id: 'B8', name: 'B8 - NIR' },
  { id: 'NDVI', name: 'NDVI' },
  { id: 'EVI', name: 'EVI' },
];

export default function SentinelImagery({ timeseries, polygon, cloudThreshold, onTileLayerChange }: SentinelImageryProps) {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedLayer, setSelectedLayer] = useState<string>('TRUE_COLOR');
  const [opacity, setOpacity] = useState<number>(1);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imageMetadata, setImageMetadata] = useState<any>(null);

  // Available dates from timeseries
  const availableDates = timeseries ? timeseries.map(t => t.date) : [];

  useEffect(() => {
    if (availableDates.length > 0 && !selectedDate) {
      setSelectedDate(availableDates[availableDates.length - 1]);
    }
  }, [availableDates, selectedDate]);

  useEffect(() => {
    // When opacity changes, we update the parent Map tile layer opacity
    if (imageMetadata && imageMetadata.tile_url) {
      onTileLayerChange({ url: imageMetadata.tile_url, opacity });
    }
  }, [opacity, imageMetadata, onTileLayerChange]);

  const loadImage = async () => {
    if (!selectedDate || !polygon) return;
    
    setLoading(true);
    setError('');
    
    try {
      const payload = {
        geometry: polygon.geometry,
        date: selectedDate,
        layer: selectedLayer,
        cloud_threshold: cloudThreshold
      };
      
      const res = await axios.post('http://localhost:8000/api/sentinel-images/layer', payload);
      
      if (res.data.status === 'success') {
        setImageMetadata(res.data);
        onTileLayerChange({ url: res.data.tile_url, opacity });
      } else {
        setError(res.data.message || 'No data available.');
        setImageMetadata(null);
        onTileLayerChange(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load imagery.');
      setImageMetadata(null);
      onTileLayerChange(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedDate || !polygon) return;
    
    try {
      const payload = {
        geometry: polygon.geometry,
        date: selectedDate,
        layer: selectedLayer,
        cloud_threshold: cloudThreshold
      };
      
      // We can use a small toast or just trigger download directly
      const res = await axios.post('http://localhost:8000/api/sentinel-images/download', payload);
      
      if (res.data.status === 'success' && res.data.download_url) {
        window.open(res.data.download_url, '_blank');
      } else {
        alert(res.data.message || 'Failed to generate download URL');
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to generate download URL');
    }
  };

  const resetLayer = () => {
    setImageMetadata(null);
    onTileLayerChange(null);
  };

  if (!timeseries || timeseries.length === 0) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col mt-6">
      <div className="bg-indigo-700 text-white p-4 rounded-t-lg flex justify-between items-center">
        <h2 className="text-xl font-bold">SENTINEL-2 MULTISPECTRAL IMAGERY</h2>
        <span className="text-sm bg-indigo-800 px-3 py-1 rounded-full border border-indigo-600">Source: Earth Engine</span>
      </div>
      
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex flex-wrap gap-4 items-end">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold text-gray-700">Observation Date</label>
          <select 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm w-48 bg-white"
          >
            <option value="">Select a date...</option>
            {availableDates.map(date => (
              <option key={date} value={date}>{date}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold text-gray-700">Image Layer</label>
          <select 
            value={selectedLayer}
            onChange={(e) => setSelectedLayer(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm w-48 bg-white"
          >
            {AVAILABLE_LAYERS.map(l => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>

        <button 
          onClick={loadImage}
          disabled={loading || !selectedDate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded shadow transition disabled:opacity-50"
        >
          {loading ? 'LOADING...' : 'LOAD IMAGE'}
        </button>
        
        {imageMetadata && (
          <button 
            onClick={resetLayer}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded shadow transition"
          >
            Clear Map
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 border-b border-red-100">
          <strong>Error: </strong> {error}
        </div>
      )}

      {imageMetadata && (
        <div className="p-4 flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Image Metadata</h3>
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <div className="text-gray-500">Satellite:</div>
              <div className="font-medium text-gray-800">{imageMetadata.satellite}</div>
              
              <div className="text-gray-500">Dataset:</div>
              <div className="font-medium text-gray-800 text-xs truncate" title={imageMetadata.dataset}>{imageMetadata.dataset}</div>
              
              <div className="text-gray-500">Resolution:</div>
              <div className="font-medium text-gray-800">{imageMetadata.resolution}</div>
              
              <div className="text-gray-500">Acquisition Date:</div>
              <div className="font-medium text-gray-800">{imageMetadata.date}</div>
              
              <div className="text-gray-500">Cloud Percentage:</div>
              <div className="font-medium text-gray-800">{imageMetadata.cloud_percentage}%</div>
              
              <div className="text-gray-500">Field Area:</div>
              <div className="font-medium text-gray-800">{imageMetadata.field_area_ha} ha</div>
            </div>
            
            <div className="mt-6 flex flex-col gap-2">
              <label className="text-sm font-semibold text-gray-700 flex justify-between">
                <span>Map Opacity</span>
                <span>{Math.round(opacity * 100)}%</span>
              </label>
              <input 
                type="range" 
                min="0" max="1" step="0.05"
                value={opacity}
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            
            <button 
              onClick={handleDownload}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded shadow transition"
            >
              DOWNLOAD {imageMetadata.layer} GEOTIFF
            </button>
          </div>
          
          <div className="flex-1 bg-gray-50 p-4 rounded border border-gray-200 overflow-y-auto max-h-96">
            <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">Layer Statistics (Field Level)</h3>
            <div className="flex flex-col gap-4 text-sm">
              {['B2', 'B3', 'B4', 'B8', 'NDVI', 'EVI'].map(band => {
                const stat = imageMetadata.stats;
                if (!stat || stat[`${band}_mean`] === undefined) return null;
                
                const formatVal = (val: number) => {
                  if (val === null || val === undefined) return 'N/A';
                  return band === 'EVI' || band === 'NDVI' ? val.toFixed(4) : (val / 10000).toFixed(4);
                };

                return (
                  <div key={band} className="bg-white border border-gray-200 p-2 rounded shadow-sm">
                    <h4 className="font-semibold text-gray-800 border-b pb-1 mb-1">{band}</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex justify-between"><span className="text-gray-500">Mean:</span> <span className="font-medium">{formatVal(stat[`${band}_mean`])}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Std Dev:</span> <span className="font-medium">{formatVal(stat[`${band}_stdDev`])}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Min:</span> <span className="font-medium">{formatVal(stat[`${band}_min`])}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Max:</span> <span className="font-medium">{formatVal(stat[`${band}_max`])}</span></div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-4 italic">
              Note: Surface reflectance scaled (0-1). Indices are unitless. The displayed image on the map is clipped to your polygon.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
