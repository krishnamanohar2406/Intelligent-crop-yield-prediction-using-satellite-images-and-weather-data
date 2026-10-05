import React from 'react';

interface SoilDashboardProps {
  results: any;
}

const PROPERTY_LABELS: Record<string, string> = {
  phh2o: "pH",
  soc: "Organic Carbon",
  nitrogen: "Total Nitrogen",
  clay: "Clay",
  sand: "Sand",
  silt: "Silt",
  bdod: "Bulk Density",
  cec: "CEC"
};

const DEPTHS = ['0-5cm', '5-15cm', '15-30cm', '30-60cm', '60-100cm', '100-200cm'];

export default function SoilDashboard({ results }: SoilDashboardProps) {
  if (!results || !results.properties) return null;
  
  const properties = results.properties;

  const downloadCSV = () => {
    const headers = ['Property', 'Depth', 'Mean', 'Minimum', 'Maximum', 'Standard Deviation', 'Valid Pixels', 'Unit'];
    let csv = headers.join(',') + '\n';
    
    Object.entries(properties).forEach(([propKey, propData]: [string, any]) => {
      const propName = PROPERTY_LABELS[propKey] || propKey;
      const unit = propData.unit;
      
      DEPTHS.forEach(depth => {
        const stats = propData.depths[depth];
        if (stats && !stats.status) {
          csv += `${propName},${depth},${stats.mean},${stats.min},${stats.max},${stats.std},${stats.valid_pixels},${unit}\n`;
        } else {
          csv += `${propName},${depth},,,,,,${unit}\n`;
        }
      });
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'soil_properties.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6 flex flex-col">
      <div className="bg-[#8b5a2b] text-white p-4 rounded-t-lg flex justify-between items-center">
        <h2 className="text-xl font-bold">SOIL ANALYSIS</h2>
        <span className="text-sm bg-[#6b4423] px-3 py-1 rounded-full border border-[#5c3a1e]">Source: ISRIC SoilGrids WCS</span>
      </div>
      
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <h3 className="font-bold text-gray-700 mb-2">Selected Field Soil Properties</h3>
        <p className="text-sm text-gray-700 font-medium bg-amber-50 p-3 rounded border border-amber-200 mb-4 inline-block">
          <strong>Note:</strong> Soil properties are spatial measurements associated with the selected field and soil depth. They are not treated as annual time-series observations.
          <br/>
          <strong>Resolution:</strong> SoilGrids spatial resolution is ~250 m. Field-level statistics are calculated from SoilGrids pixels intersecting the selected field.
        </p>
      </div>

      <div className="p-4 border-b border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-700">Mean Soil Properties</h3>
          <button 
            onClick={downloadCSV}
            className="bg-[#8b5a2b] hover:bg-[#6b4423] text-white px-4 py-2 rounded text-sm font-medium shadow-sm transition"
          >
            DOWNLOAD SOIL CSV
          </button>
        </div>
        
        <div className="overflow-x-auto border border-gray-200 rounded">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Property</th>
                {DEPTHS.map(depth => (
                  <th key={depth} className="px-4 py-3 text-center font-semibold text-gray-600">{depth}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {Object.entries(properties).map(([propKey, propData]: [string, any]) => (
                <tr key={propKey} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {PROPERTY_LABELS[propKey] || propKey} <span className="text-xs font-normal text-gray-500">({propData.unit})</span>
                  </td>
                  {DEPTHS.map(depth => {
                    const stats = propData.depths[depth];
                    let displayValue = "-";
                    if (stats) {
                       if (stats.status === "no_data") {
                           displayValue = "N/A";
                       } else if (stats.mean !== undefined) {
                           displayValue = stats.mean.toString();
                       }
                    }
                    return (
                      <td key={depth} className="px-4 py-3 text-center text-gray-700">
                        {displayValue}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
