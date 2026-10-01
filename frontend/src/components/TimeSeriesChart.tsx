import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush
} from 'recharts';
import { format, parseISO } from 'date-fns';

interface TimeSeriesChartProps {
  data: any[];
  activeIndices: string[];
}

const colors: Record<string, string> = {
  ndvi: '#16a34a', // green-600
  evi: '#0284c7',  // sky-600
  ndre: '#9333ea', // purple-600
  ndmi: '#0891b2', // cyan-600
  savi: '#ea580c', // orange-600
};

export default function TimeSeriesChart({ data, activeIndices }: TimeSeriesChartProps) {
  if (!data || data.length === 0) {
    return <div className="h-full flex items-center justify-center text-gray-500">No time series data available.</div>;
  }

  const formatXAxis = (tickItem: string) => {
    try {
      return format(parseISO(tickItem), 'MMM yyyy');
    } catch {
      return tickItem;
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 shadow-md rounded text-sm">
          <p className="font-bold text-gray-700 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="font-medium">
              {entry.name.toUpperCase()}: {entry.value !== null ? entry.value : 'N/A'}
            </p>
          ))}
          {payload[0] && payload[0].payload && (
             <p className="text-gray-500 mt-2 text-xs">Clouds: {payload[0].payload.cloud_pct}%</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-full min-h-[400px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            tickFormatter={formatXAxis}
            minTickGap={30}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            domain={['auto', 'auto']}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: '20px' }} />
          
          {activeIndices.map(index => (
            <Line
              key={index}
              type="monotone"
              dataKey={index}
              name={index.toUpperCase()}
              stroke={colors[index] || '#000'}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 1 }}
              activeDot={{ r: 6 }}
              connectNulls={true}
            />
          ))}
          
          <Brush 
            dataKey="date" 
            height={30} 
            stroke="#16a34a" 
            tickFormatter={formatXAxis}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
