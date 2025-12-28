import React from 'react';
import { PricingModel } from '../types';

interface PricingEngineProps {
  data: PricingModel | null;
}

export const PricingEngine: React.FC<PricingEngineProps> = ({ data }) => {
  if (!data) return <div className="h-28 bg-card/50 animate-pulse rounded-lg border border-gray-700"></div>;

  // Visual calculations
  const isOverheated = data.pricedInPercentage > 85;
  const isOversold = data.pricedInPercentage < 15;
  
  const barColor = isOverheated ? 'bg-gradient-to-r from-orange-500 to-red-500' : 
                   isOversold ? 'bg-gradient-to-r from-blue-500 to-indigo-500' : 
                   'bg-gradient-to-r from-emerald-500 to-emerald-400';

  const getPhaseLabel = (phase: string) => {
    switch(phase) {
      case 'PRICED_IN': return '已定价 (危险)';
      case 'FOMO_RUMOR': return '预期发酵期';
      case 'EARLY_RUMOR': return '早期潜伏';
      case 'OVERSOLD': return '超卖区间';
      default: return phase;
    }
  };

  return (
    <div className="bg-[#161b22] border border-gray-700 rounded-xl p-4 mb-5 shadow-lg relative overflow-hidden">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
      
      {/* Header */}
      <div className="flex justify-between items-center mb-4 relative z-10">
        <div className="flex items-center gap-2">
            <span className="text-xl">⚖️</span>
            <div>
                <h3 className="text-sm font-bold text-white">共识定价引擎 (Pricing Engine)</h3>
                <p className="text-[10px] text-text-secondary">Z-Score 偏差模型 (BTC)</p>
            </div>
        </div>
        <div className={`px-2 py-1 rounded border text-[10px] font-bold ${
            data.phase === 'PRICED_IN' ? 'bg-red-500/10 border-red-500 text-red-400' :
            data.phase === 'FOMO_RUMOR' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' :
            'bg-blue-500/10 border-blue-500 text-blue-400'
        }`}>
            {getPhaseLabel(data.phase)}
        </div>
      </div>

      {/* Main Gauge */}
      <div className="relative pt-2 pb-4 z-10">
         <div className="flex justify-between text-[10px] text-gray-500 font-bold mb-1 uppercase tracking-wider">
            <span>早期潜伏</span>
            <span>发酵中</span>
            <span className="text-red-400">透支 (利好出尽)</span>
         </div>
         <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-gray-700 relative">
             {/* Threshold Markers */}
             <div className="absolute left-[80%] top-0 bottom-0 w-[1px] bg-red-500/50 z-20"></div>
             <div className="absolute left-[50%] top-0 bottom-0 w-[1px] bg-white/10 z-20"></div>
             
             {/* Progress Bar */}
             <div 
                className={`h-full ${barColor} transition-all duration-1000 ease-out relative`} 
                style={{ width: `${data.pricedInPercentage}%` }}
             >
                <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-white shadow-[0_0_10px_white]"></div>
             </div>
         </div>
         <div className="flex justify-between mt-1">
             <span className="text-[10px] font-mono text-gray-500">-2σ</span>
             <span className="text-[10px] font-mono text-gray-500">公允价值 (Mean)</span>
             <span className="text-[10px] font-mono text-red-500">+2σ</span>
         </div>
      </div>

      {/* Narrative Box */}
      <div className="bg-black/40 rounded-lg p-3 border border-white/5 relative z-10">
         <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] text-text-secondary uppercase font-bold">算法叙事 (Algo Narrative)</span>
            <span className="text-[10px] font-mono text-white">Z-Score: <span className={data.zScore > 0 ? 'text-red-400' : 'text-blue-400'}>{data.zScore.toFixed(2)}σ</span></span>
         </div>
         <p className="text-xs text-slate-300 leading-relaxed font-medium">
            {data.narrative}
         </p>
         
         {/* Linkage Analysis */}
         <div className="mt-2 pt-2 border-t border-white/10 text-[10px] text-gray-500 flex gap-2">
            <span>💡 联动逻辑:</span>
            {data.phase === 'PRICED_IN' ? (
                <span>高币价 + 高波动 = <span className="text-red-400 font-bold">卖事实 (Sell News)</span> 信号。</span>
            ) : (
                <span>趋势向上 + 波动平稳 = <span className="text-emerald-400 font-bold">买预期 (Buy Rumor)</span> 信号。</span>
            )}
         </div>
      </div>

    </div>
  );
};