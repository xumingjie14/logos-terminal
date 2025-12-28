import React from 'react';
import { MarketRegimeModel } from '../types';

interface RegimeBoardProps {
  data: MarketRegimeModel | null;
}

export const RegimeBoard: React.FC<RegimeBoardProps> = ({ data }) => {
  if (!data) return <div className="h-28 bg-card/50 animate-pulse rounded-lg border border-gray-700"></div>;

  const isRotation = data.regime === 'PVP_ROTATION';
  const isMacro = data.regime === 'MACRO_TIDE';

  return (
    <div className="bg-[#161b22] border border-gray-700 rounded-xl p-4 mb-5 shadow-lg">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
            <span className="text-xl">🧭</span>
            <div>
                <h3 className="text-sm font-bold text-white">市场体制 (Regime)</h3>
                <p className="text-[10px] text-text-secondary">BTC 相关性矩阵 (30D)</p>
            </div>
        </div>
        <div className={`px-2 py-1 rounded border text-[10px] font-bold uppercase ${
            isRotation ? 'bg-purple-500/10 border-purple-500 text-purple-400' :
            isMacro ? 'bg-blue-500/10 border-blue-500 text-blue-400' :
            'bg-gray-700/50 border-gray-500 text-gray-400'
        }`}>
            {data.regime.replace('_', ' ')}
        </div>
      </div>

      <div className="flex gap-4 mb-3">
         {/* Left: Visualization of Correlations */}
         <div className="flex-1 grid grid-cols-2 gap-2">
            {data.correlations.map(c => (
                <div key={c.asset} className="bg-black/40 rounded p-2 border border-white/5 flex flex-col items-center justify-center relative overflow-hidden group">
                    <div className={`absolute bottom-0 left-0 h-1 transition-all duration-1000 ${
                        c.correlation > 0.8 ? 'bg-blue-500 w-full' : 'bg-purple-500 w-1/2'
                    }`}></div>
                    <span className="text-[10px] font-bold text-gray-400 mb-1">BTC vs {c.asset}</span>
                    <span className={`text-lg font-mono font-bold ${
                        c.correlation > 0.8 ? 'text-blue-300' : 'text-purple-300'
                    }`}>
                        {c.correlation.toFixed(2)}
                    </span>
                    <span className="text-[8px] text-gray-600 uppercase tracking-wider">{c.status}</span>
                </div>
            ))}
         </div>

         {/* Right: Narrative */}
         <div className="flex-1 bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded p-3 border border-white/5 flex flex-col justify-center">
             <div className="text-[10px] text-accent-orange font-bold mb-1">🎯 机构策略:</div>
             <p className="text-xs text-slate-300 leading-relaxed font-medium">
                 {data.narrative}
             </p>
         </div>
      </div>
      
      {/* Footer Hint */}
      <div className="text-[9px] text-center text-gray-600 border-t border-white/5 pt-2 flex justify-center gap-4">
         <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1"></span> &gt; 0.85 宏观共振 (买龙头)</span>
         <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-purple-500 mr-1"></span> &lt; 0.60 资金轮动 (买山寨)</span>
      </div>
    </div>
  );
};