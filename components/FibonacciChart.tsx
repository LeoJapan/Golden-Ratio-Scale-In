
import React from 'react';
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area } from 'recharts';
import { FibonacciLevel } from '../types';

interface Props {
  levels: FibonacciLevel[];
  currentPrice: number;
}

const FibonacciChart: React.FC<Props> = ({ levels, currentPrice }) => {
  // Sort levels by price for the chart
  const sortedLevels = [...levels].sort((a, b) => a.price - b.price);
  
  const data = sortedLevels.map(l => ({
    name: l.label,
    price: l.price,
    level: l.level
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
          <YAxis domain={['dataMin - 1', 'dataMax + 1']} stroke="#94a3b8" fontSize={12} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
            itemStyle={{ color: '#f8fafc' }}
          />
          <Area type="monotone" dataKey="price" fill="#3b82f6" fillOpacity={0.1} stroke="none" />
          <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, fill: '#3b82f6' }} />
          <ReferenceLine y={currentPrice} label={{ value: `现价: ${currentPrice}`, position: 'right', fill: '#ef4444' }} stroke="#ef4444" strokeDasharray="5 5" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default FibonacciChart;
