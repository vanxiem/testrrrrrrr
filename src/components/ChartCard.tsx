import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import { ProductionData } from '../types/dashboard';

interface ChartCardProps {
  title: string;
  data: ProductionData[];
  bars: { key: keyof ProductionData; name: string; color: string; stackId?: string }[];
  lines: { 
    key: keyof ProductionData; 
    name: string; 
    color: string; 
    strokeDasharray?: string; 
    hideLine?: boolean; 
    dotSize?: number;
    showLabels?: boolean;
    dotType?: 'circle' | 'diamond' | 'square';
  }[];
  yAxisLabel?: string;
  isPercentage?: boolean;
}

const ChartCard: React.FC<ChartCardProps> = ({
  title,
  data,
  bars,
  lines,
  yAxisLabel,
  isPercentage = false,
}) => {
  const formatValue = (value: any) => {
    if (value === undefined || value === null) return 'N/A';
    if (typeof value === 'number') {
      const formatted = value.toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
      });
      return isPercentage ? `${formatted}%` : formatted;
    }
    return value;
  };

  const renderDot = (props: any, dotType?: string, color?: string, size: number = 3) => {
    const { cx, cy } = props;
    if (dotType === 'diamond') {
      return (
        <path
          key={`dot-${cx}-${cy}`}
          d={`M ${cx} ${cy - size - 1} L ${cx + size + 1} ${cy} L ${cx} ${cy + size + 1} L ${cx - size - 1} ${cy} Z`}
          fill={color}
          stroke="none"
        />
      );
    }
    if (dotType === 'square') {
      return (
        <rect
          key={`dot-${cx}-${cy}`}
          x={cx - size}
          y={cy - size}
          width={size * 2}
          height={size * 2}
          fill={color}
          stroke="none"
        />
      );
    }
    return <circle key={`dot-${cx}-${cy}`} cx={cx} cy={cy} r={size} fill={color} stroke="none" />;
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col h-[400px] min-h-[400px]">
      <h3 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wider">{title}</h3>
      <div className="flex-1 w-full relative min-h-0">
        {data.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-xs italic">
            No data available for selected weeks
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="week" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#64748b' }}
              />
              <YAxis 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#64748b' }}
                label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft', fontSize: 10 } : undefined}
                tickFormatter={(value) => {
                  const formatted = value.toLocaleString('vi-VN', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 1,
                  });
                  return isPercentage ? `${formatted}%` : formatted;
                }}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                formatter={(value: any) => [formatValue(value)]}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
              
              {bars.map((bar) => (
                <Bar 
                  key={bar.key as string} 
                  dataKey={bar.key as string} 
                  name={bar.name} 
                  fill={bar.color} 
                  stackId={bar.stackId}
                  radius={bar.stackId ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                  isAnimationActive={false}
                >
                  {!bar.stackId && (
                    <LabelList 
                      dataKey={bar.key as string} 
                      position="top" 
                      fontSize={9} 
                      formatter={(val: any) => {
                        if (typeof val !== 'number') return val;
                        const formatted = val.toLocaleString('vi-VN', {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 1,
                        });
                        return isPercentage ? `${formatted}%` : formatted;
                      }}
                    />
                  )}
                </Bar>
              ))}
              
              {lines.map((line) => (
                <Line
                  key={line.key as string}
                  type="monotone"
                  dataKey={line.key as string}
                  name={line.name}
                  stroke={line.hideLine ? 'transparent' : line.color}
                  strokeWidth={2}
                  dot={(props) => renderDot(props, line.dotType, line.color, line.dotSize)}
                  activeDot={{ r: (line.dotSize || 3) + 2 }}
                  strokeDasharray={line.strokeDasharray}
                  isAnimationActive={false}
                >
                  {line.showLabels && (
                    <LabelList 
                      dataKey={line.key as string} 
                      position="top" 
                      fontSize={11} 
                      fontWeight="bold"
                      fill={line.color}
                      formatter={(val: any) => {
                        if (typeof val !== 'number') return val;
                        return val.toLocaleString('vi-VN', { maximumFractionDigits: 0 });
                      }}
                    />
                  )}
                </Line>
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default ChartCard;
