import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  BarChart,
  Bar
} from 'recharts';

interface WeatherDashboardProps {
  results: any;
}

export default function WeatherDashboard({ results }: WeatherDashboardProps) {
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly'>('monthly');
  const [activeVariable, setActiveVariable] = useState<string>('temperature'); // temperature, rainfall, humidity, solar, wind
  
  if (!results) return null;
  
  const { location, daily, monthly, summary } = results;
  
  const data = activeTab === 'monthly' ? monthly : daily;

  const downloadCSV = () => {
    const headers = ['Date', 'Rainfall (mm)', 'Tmax (C)', 'Tmin (C)', 'Tmean (C)', 'Humidity (%)', 'Solar Radiation (MJ/m2/day)', 'Wind Speed (m/s)'];
    const keys = ['date', 'PRECTOTCORR', 'T2M_MAX', 'T2M_MIN', 'T2M', 'RH2M', 'ALLSKY_SFC_SW_DWN', 'WS10M'];
    
    let csv = headers.join(',') + '\n';
    
    const csvData = activeTab === 'monthly' ? monthly : daily;
    csvData.forEach((row: any) => {
      const values = keys.map(k => {
        const val = row[k];
        return val !== null && val !== undefined ? val : '';
      });
      csv += values.join(',') + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `weather_data_${activeTab}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderChart = () => {
    if (!data || data.length === 0) return <div>No data</div>;
    
    if (activeVariable === 'temperature') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{fontSize: 12}} />
            <YAxis tick={{fontSize: 12}} domain={['auto', 'auto']} label={{ value: 'Temperature (°C)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            {activeTab === 'daily' && <Line type="monotone" dataKey="T2M_MAX" name="Max Temp" stroke="#ef4444" strokeWidth={2} dot={false} />}
            <Line type="monotone" dataKey="T2M" name="Mean Temp" stroke="#eab308" strokeWidth={2} dot={activeTab === 'monthly'} />
            {activeTab === 'daily' && <Line type="monotone" dataKey="T2M_MIN" name="Min Temp" stroke="#3b82f6" strokeWidth={2} dot={false} />}
            <Brush dataKey="date" height={30} stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      );
    }
    
    if (activeVariable === 'rainfall') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{fontSize: 12}} />
            <YAxis tick={{fontSize: 12}} label={{ value: 'Rainfall (mm)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="PRECTOTCORR" name="Rainfall (mm)" fill="#3b82f6" />
            <Brush dataKey="date" height={30} stroke="#8884d8" />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    
    if (activeVariable === 'humidity') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{fontSize: 12}} />
            <YAxis tick={{fontSize: 12}} domain={['auto', 'auto']} label={{ value: 'Relative Humidity (%)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="RH2M" name="Relative Humidity (%)" stroke="#0ea5e9" strokeWidth={2} dot={activeTab === 'monthly'} />
            <Brush dataKey="date" height={30} stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      );
    }
    
    if (activeVariable === 'solar') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{fontSize: 12}} />
            <YAxis tick={{fontSize: 12}} domain={['auto', 'auto']} label={{ value: 'Solar Rad (MJ/m2/day)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="ALLSKY_SFC_SW_DWN" name="Solar Radiation" stroke="#f59e0b" strokeWidth={2} dot={activeTab === 'monthly'} />
            <Brush dataKey="date" height={30} stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      );
    }
    
    if (activeVariable === 'wind') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{fontSize: 12}} />
            <YAxis tick={{fontSize: 12}} domain={['auto', 'auto']} label={{ value: 'Wind Speed (m/s)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="WS10M" name="Wind Speed (m/s)" stroke="#64748b" strokeWidth={2} dot={activeTab === 'monthly'} />
            <Brush dataKey="date" height={30} stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      );
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6 flex flex-col">
      <div className="bg-blue-800 text-white p-4 rounded-t-lg flex justify-between items-center">
        <h2 className="text-xl font-bold">WEATHER ANALYSIS</h2>
        <span className="text-sm bg-blue-900 px-3 py-1 rounded-full border border-blue-700">Source: NASA POWER</span>
      </div>
      
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <p className="text-sm text-gray-600 mb-4">Historical weather conditions for the selected field location based on the field centroid.</p>
        <p className="text-sm font-medium mb-4">
          Weather location: Latitude {location.latitude.toFixed(4)}, Longitude {location.longitude.toFixed(4)}
        </p>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Avg Temperature</p>
            <p className="font-semibold text-lg">{summary.average_temperature} °C</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Total Rainfall</p>
            <p className="font-semibold text-lg text-blue-600">{summary.total_rainfall} mm</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Avg Humidity</p>
            <p className="font-semibold text-lg text-cyan-600">{summary.average_humidity} %</p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Avg Solar Rad</p>
            <p className="font-semibold text-lg text-yellow-600">{summary.average_solar_radiation} <span className="text-xs font-normal">MJ/m²</span></p>
          </div>
          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase">Avg Wind Speed</p>
            <p className="font-semibold text-lg text-slate-600">{summary.average_wind_speed} m/s</p>
          </div>
        </div>
      </div>

      <div className="p-4 border-b border-gray-200 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button 
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'monthly' ? 'bg-white shadow text-blue-700' : 'text-gray-600 hover:text-gray-900'}`}
            onClick={() => setActiveTab('monthly')}
          >
            Monthly
          </button>
          <button 
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'daily' ? 'bg-white shadow text-blue-700' : 'text-gray-600 hover:text-gray-900'}`}
            onClick={() => setActiveTab('daily')}
          >
            Daily
          </button>
        </div>

        <div className="flex gap-2">
          {['temperature', 'rainfall', 'humidity', 'solar', 'wind'].map(v => (
            <button
              key={v}
              onClick={() => setActiveVariable(v)}
              className={`px-3 py-1 text-sm border rounded-full transition-colors capitalize ${activeVariable === v ? 'bg-blue-50 border-blue-300 text-blue-700 font-medium' : 'bg-white text-gray-600 border-gray-300'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        {renderChart()}
      </div>

      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-700">Weather Data Table ({activeTab})</h3>
          <button 
            onClick={downloadCSV}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium shadow-sm transition"
          >
            DOWNLOAD WEATHER CSV
          </button>
        </div>
        
        {/* Simple Table rendering for brevity, we could reuse DataTable but weather columns differ */}
        <div className="overflow-x-auto border border-gray-200 rounded max-h-96">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-white sticky top-0 shadow-sm">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Date</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Rainfall (mm)</th>
                {activeTab === 'daily' && <th className="px-4 py-2 text-left font-semibold text-gray-600">Max Temp (°C)</th>}
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Mean Temp (°C)</th>
                {activeTab === 'daily' && <th className="px-4 py-2 text-left font-semibold text-gray-600">Min Temp (°C)</th>}
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Humidity (%)</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Solar Rad</th>
                <th className="px-4 py-2 text-left font-semibold text-gray-600">Wind (m/s)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {data.map((row: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2 whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-2">{row.PRECTOTCORR}</td>
                  {activeTab === 'daily' && <td className="px-4 py-2">{row.T2M_MAX}</td>}
                  <td className="px-4 py-2">{row.T2M}</td>
                  {activeTab === 'daily' && <td className="px-4 py-2">{row.T2M_MIN}</td>}
                  <td className="px-4 py-2">{row.RH2M}</td>
                  <td className="px-4 py-2">{row.ALLSKY_SFC_SW_DWN}</td>
                  <td className="px-4 py-2">{row.WS10M}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
