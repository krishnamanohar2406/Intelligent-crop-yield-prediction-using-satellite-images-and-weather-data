import { useState } from 'react';

interface DataTableProps {
  data: any[];
}

export default function DataTable({ data }: DataTableProps) {
  const [sortField, setSortField] = useState<string>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 15;

  if (!data || data.length === 0) {
    return <div className="p-4 text-center text-gray-500">No data available</div>;
  }

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedData = [...data].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    
    if (valA === null || valA === undefined) valA = '';
    if (valB === null || valB === undefined) valB = '';

    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedData.length / rowsPerPage);
  const paginatedData = sortedData.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const downloadCSV = () => {
    const headers = ['Date', 'NDVI', 'EVI', 'NDRE', 'NDMI', 'SAVI', 'Cloud %', 'Valid Pixels'];
    const keys = ['date', 'ndvi', 'evi', 'ndre', 'ndmi', 'savi', 'cloud_pct', 'valid_pixels'];
    
    let csv = headers.join(',') + '\n';
    
    data.forEach(row => {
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
    link.setAttribute('download', 'sentinel2_time_series.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-700">Detailed Data Table</h3>
        <button 
          onClick={downloadCSV}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm font-medium transition"
        >
          DOWNLOAD SENTINEL-2 CSV
        </button>
      </div>
      
      <div className="overflow-x-auto flex-grow border border-gray-200 rounded">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['Date', 'NDVI', 'EVI', 'NDRE', 'NDMI', 'SAVI', 'Cloud %', 'Valid Pixels'].map((head, i) => {
                const keys = ['date', 'ndvi', 'evi', 'ndre', 'ndmi', 'savi', 'cloud_pct', 'valid_pixels'];
                const key = keys[i];
                return (
                  <th 
                    key={head}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort(key)}
                  >
                    <div className="flex items-center space-x-1">
                      <span>{head}</span>
                      {sortField === key && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedData.map((row, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.date}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.ndvi !== null ? row.ndvi : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.evi !== null ? row.evi : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.ndre !== null ? row.ndre : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.ndmi !== null ? row.ndmi : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.savi !== null ? row.savi : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.cloud_pct}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row.valid_pixels}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-4">
          <div className="text-sm text-gray-500">
            Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, sortedData.length)} of {sortedData.length} entries
          </div>
          <div className="flex space-x-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => prev + 1)}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
