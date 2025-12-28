import React from 'react';
import { VolatilityMetrics } from '../types';

interface RiskBoardProps {
  btcVol: VolatilityMetrics | null;
}

export const RiskBoard: React.FC<RiskBoardProps> = ({ btcVol }) => {
  if (!btcVol) return <div className="h-24 bg-card animate-pulse rounded-lg"></div>;

  const getStatusColor = (s: string) => {
    switch(s) {
      case 'COMPRESSED': return 'text-accent-blue';
      case 'NORMAL': return 'text-text-secondary';
      case 'VOLATILE': return 'text-accent-orange';
      case 'EXTREME': return 'text-accent-red';
      default: return 'text-white';
    }
  };

  const getStatusDesc = (s: string) => {
     switch(s) {
      case 'COMPRESSED': return '蓄势待发 (变盘点)';
      case 'NORMAL': return '市场平稳';
      case 'VOLATILE': return '波动加剧 (注意杠杆)';
      case 'EXTREME': return '极端行情 (停止操作)';
      default: return '';
    }
  };

  return (
    <div className="bg-[#1a1111] border border-red-900/30 rounded-lg p-3 mb-4">
      <div className="flex justify-between items-start mb-2">
         <div className="text-[10px] text-red-400 font-bold uppercase tracking-wider">⚠️ 风险雷达 (Risk Radar)</div>
         <div className={`text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 ${getStatusColor(btcVol.status)}`}>
            {btcVol.status}
         </div>
      </div>
      
      <div className="flex items-end justify-between">
        <div>
           <div className="text-2xl font-bold text-white tabular-nums">{btcVol.current}</div>
           <div className="text-[10px] text-text-secondary">波动率评分 (Vol Score)</div>
        </div>
        
        <div className="text-right">
           <div className={`text-[11px] font-bold ${getStatusColor(btcVol.status)}`}>
             {getStatusDesc(btcVol.status)}
           </div>
           <div className="text-[10px] text-text-secondary mt-1">
             24h 涨跌: <span className={btcVol.change24h >= 0 ? 'text-accent-green' : 'text-accent-red'}>{btcVol.change24h > 0 ? '+' : ''}{btcVol.change24h}%</span>
           </div>
        </div>
      </div>
      
      {/* Visual Bar */}
      <div className="w-full h-1.5 bg-gray-800 rounded-full mt-3 overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-500 ${btcVol.status === 'EXTREME' ? 'bg-accent-red' : btcVol.status === 'VOLATILE' ? 'bg-accent-orange' : 'bg-accent-blue'}`}
          style={{ width: `${btcVol.current}%` }}
        ></div>
      </div>
    </div>
  );
};