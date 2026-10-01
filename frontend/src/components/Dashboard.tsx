import { useState } from 'react';
import TimeSeriesChart from './TimeSeriesChart';
import DataTable from './DataTable';

interface DashboardProps {
  results: any;
}

export default function Dashboard({ results }: DashboardProps) {
  const [activeTab, setActiveTab] = useState('chart');
  const [activeIndices, setActiveIndices] = useState<string[]>(['ndvi']);

  const { field, summary, timeseries } = results;

  const toggleIndex = (index: string) => {
    setActiveIndices(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const getLatestValue = (index: string) => {
    if (!timeseries || timeseries.length === 0) return '-';
    // Find the latest valid value for this index
    for (let i = timeseries.length - 1; i >= 0; i--) {
      if (timeseries[i][index] !== null && timeseries[i][index] !== undefined) {
        return timeseries[i][index];
      }
    }
    return '-';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <h2 className="text-xl font-bold text-gray-800">Results Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Field Area</p>
            <p className="font-semibold">{field.area_ha} ha</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Total Obs</p>
            <p className="font-semibold">{summary.total_observations}</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Valid Obs (Cloud-free)</p>
            <p className="font-semibold text-green-600">{summary.valid_observations}</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Center</p>
            <p className="font-semibold text-sm">{field.center.lat.toFixed(4)}, {field.center.lon.toFixed(4)}</p>
          </div>
        </div>
      </div>

      <div className="p-4 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">Vegetation Indices (Latest Values)</h3>
        <div className="flex flex-wrap gap-2">
          {['ndvi', 'evi', 'ndre', 'ndmi', 'savi'].map(index => (
            <button
              key={index}
              onClick={() => toggleIndex(index)}
              className={`px-4 py-2 rounded-full border text-sm font-medium transition-colors ${
                activeIndices.includes(index) 
                  ? 'bg-blue-100 border-blue-300 text-blue-800' 
                  : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {index.toUpperCase()}: {getLatestValue(index)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex border-b border-gray-200 px-4 mt-2">
        <button 
          className={`py-2 px-4 font-medium text-sm ${activeTab === 'chart' ? 'border-b-2 border-green-600 text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('chart')}
        >
          Time Series Chart
        </button>
        <button 
          className={`py-2 px-4 font-medium text-sm ${activeTab === 'table' ? 'border-b-2 border-green-600 text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('table')}
        >
          Data Table
        </button>
      </div>

      <div className="flex-grow p-4 min-h-[400px]">
        {summary.is_demo && (
          <div className="mb-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-2 text-sm">
            <strong>DEMO MODE:</strong> The GEE credentials are not configured on the backend. This is simulated data.
          </div>
        )}
        
        {activeTab === 'chart' ? (
          <TimeSeriesChart data={timeseries} activeIndices={activeIndices} />
        ) : (
          <DataTable data={timeseries} />
        )}
      </div>
    </div>
  );
}
