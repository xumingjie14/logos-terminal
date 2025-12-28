import React from 'react';
import { ScannerRow } from '../types';

interface MarketScannerProps {
  data: ScannerRow[];
  isLoading: boolean;
}

export const MarketScanner: React.FC<MarketScannerProps> = ({ data, isLoading }) => {
  if (isLoading) {
    return <div className="h-40 bg-[#0f1218] flex items-center justify-center text-[10px] font-mono text-gray-500">正在初始化算法引擎...</div>;
  }

  const getSignalLabel = (signal: string) => {
    switch (signal) {
      case 'PUSH': return <span className="text-green-400 font-bold tracking-tight">动能增强</span>;
      case 'WAIT': return <span className="text-gray-600 font-mono">观望/中性</span>;
      case 'ACCUMULATE': return <span className="text-blue-400 font-bold">底部吸筹</span>;
      case 'OVERHEATED': return <span className="text-red-500 font-bold">严重过热</span>;
      case 'WHALE_WATCH': return <span className="text-purple-400 font-bold font-mono">机构异动</span>;
      default: return signal;
    }
  };

  const getTrendLabel = (trend: string) => {
      switch (trend) {
          case 'BULL': return <span className="text-green-500">上升趋势</span>;
          case 'BEAR': return <span className="text-red-500">下降趋势</span>;
          case 'NEUTRAL': return <span className="text-gray-500">震荡整理</span>;
          default: return trend;
      }
  };

  return (
    <div className="overflow-x-auto bg-black border border-gray-800">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="text-[9px] font-mono text-gray-600 border-b border-gray-800 uppercase bg-[#0f1218]">
            <th className="py-2 pl-2">资产</th>
            <th className="py-2 text-center">趋势 (4H)</th>
            <th className="py-2 text-center">RSI (14)</th>
            <th className="py-2 text-center">量能/倍数</th>
            <th className="py-2 text-right pr-2">算法信号</th>
          </tr>
        </thead>
        <tbody className="text-[10px] font-mono">
          {data.map((row) => (
            <tr key={row.symbol} className="border-b border-gray-900 hover:bg-[#161b22] transition-colors">
              <td className="py-2 pl-2 font-bold text-gray-200">
                {row.symbol}
                <div className="text-[9px] font-normal text-gray-600">${row.price.toLocaleString()}</div>
              </td>
              
              <td className="py-2 text-center font-bold text-[9px]">
                {getTrendLabel(row.trend)}
                {row.bbWidth < 0.05 && (
                   <div className="text-[8px] text-orange-400 mt-0.5">波动率挤压</div>
                )}
              </td>

              <td className="py-2 text-center">
                <span className={`${row.rsi < 35 ? 'text-green-500 font-bold' : row.rsi > 70 ? 'text-red-500' : 'text-gray-500'}`}>
                  {row.rsi.toFixed(0)}
                </span>
              </td>

              <td className="py-2 text-center text-gray-400">
                {row.volumeRatio > 1.5 ? (
                    <div className="flex flex-col items-center">
                        <span className={row.volumeRatio > 2.5 ? 'text-purple-400 font-bold' : 'text-blue-400'}>
                           {row.volumeRatio.toFixed(1)}x
                        </span>
                    </div>
                ) : (
                    <span className="opacity-30">-</span>
                )}
              </td>

              <td className="py-2 text-right pr-2">
                {getSignalLabel(row.signal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};