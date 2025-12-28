import React, { useState, useEffect } from 'react';
import { AdvancedChartWidget } from '../components/TradingViewWidgets';
import { SectionHeader } from '../components/SectionHeader';
import { getSwingAnalysis, getChipProfile, getFibAnalysis, getKeyLevelAnalysis, getSMCAnalysis } from '../services/cryptoService';
import { SwingAnalysis, ChipProfile, FibAnalysis, KeyLevelAnalysis, SMCAnalysis } from '../types';

const SYMBOLS = [
  { id: 'BTC', label: 'BTC', tvId: 'BINANCE:BTCUSDT' },
  { id: 'ETH', label: 'ETH', tvId: 'BINANCE:ETHUSDT' },
  { id: 'SOL', label: 'SOL', tvId: 'BINANCE:SOLUSDT' },
];

const LOOKBACK_OPTIONS = [
    { label: '30D', value: 30 },
    { label: '60D', value: 60 },
    { label: '90D', value: 90 },
];

const SuperChartPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState(SYMBOLS[0]);
  const [lookback, setLookback] = useState(60); // Default 60 Days
  
  // Layout States: 'vertical' = Price on Y (Standard Profile), 'horizontal' = Price on X (Histogram)
  const [chipLayout, setChipLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [fibLayout, setFibLayout] = useState<'vertical' | 'horizontal'>('vertical');

  const [analysis, setAnalysis] = useState<SwingAnalysis | null>(null);
  const [chipProfile, setChipProfile] = useState<ChipProfile | null>(null);
  const [fibData, setFibData] = useState<FibAnalysis | null>(null);
  const [keyLevels, setKeyLevels] = useState<KeyLevelAnalysis | null>(null);
  const [smcData, setSmcData] = useState<SMCAnalysis | null>(null);

  useEffect(() => {
    const loadAnalysis = async () => {
      setAnalysis(null); 
      setChipProfile(null);
      setFibData(null);
      setKeyLevels(null);
      setSmcData(null);
      
      // Fetch data based on active symbol and lookback period
      const [swingResult, chipResult, fibResult, keyResult, smcResult] = await Promise.all([
        getSwingAnalysis(activeTab.id),
        getChipProfile(activeTab.id, lookback),
        getFibAnalysis(activeTab.id, lookback),
        getKeyLevelAnalysis(activeTab.id),
        getSMCAnalysis(activeTab.id)
      ]);
      
      setAnalysis(swingResult);
      setChipProfile(chipResult);
      setFibData(fibResult);
      setKeyLevels(keyResult);
      setSmcData(smcResult);
    };
    loadAnalysis();
  }, [activeTab, lookback]);

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toFixed(0);
    if (price >= 10) return price.toFixed(1);
    return price.toFixed(4);
  };

  const getTrendIndicator = (status: string) => {
      if (status === 'BULL') return <span className="text-green-500 font-bold font-mono">看涨</span>;
      if (status === 'BEAR') return <span className="text-red-500 font-bold font-mono">看跌</span>;
      return <span className="text-gray-500 font-bold font-mono">盘整</span>;
  };

  const getAlgoSignal = () => {
      if (!keyLevels || !analysis) return "计算中...";
      
      const score = keyLevels.confluenceScore;
      const trend = keyLevels.trends.h4;
      const flow = keyLevels.orderFlow.netDelta > 0 ? 'INFLOW' : 'OUTFLOW';
      
      if (score >= 70) return `强力做多 [趋势+资金]`;
      if (score <= 30) return `强力做空 [趋势+资金]`;
      if (trend === 'BULL' && keyLevels.orderFlow.netDelta < 0) return `顶背离 [警示]`;
      if (trend === 'BEAR' && keyLevels.orderFlow.netDelta > 0) return `底背离 [吸筹]`;
      
      return `中性 / 震荡`;
  };

  // Helper to render layout toggle
  const LayoutToggle = ({ layout, setLayout }: { layout: 'vertical' | 'horizontal', setLayout: (l: 'vertical' | 'horizontal') => void }) => (
      <div className="flex bg-gray-900 border border-gray-700 rounded overflow-hidden">
          <button 
             onClick={() => setLayout('vertical')}
             className={`px-2 py-0.5 text-[9px] font-mono transition-colors ${layout === 'vertical' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
             竖排
          </button>
          <div className="w-[1px] bg-gray-700"></div>
          <button 
             onClick={() => setLayout('horizontal')}
             className={`px-2 py-0.5 text-[9px] font-mono transition-colors ${layout === 'horizontal' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
             横排
          </button>
      </div>
  );

  return (
    <div className="flex flex-col animate-fade-in pb-20 font-sans">
      {/* 1. Symbol Switcher (Tabs) */}
      <div className="flex border-b border-gray-800 mb-4 bg-[#0d1117]">
        {SYMBOLS.map((sym) => (
          <button
            key={sym.id}
            onClick={() => setActiveTab(sym)}
            className={`flex-1 py-3 text-[10px] font-bold font-mono tracking-widest transition-all ${
              activeTab.id === sym.id 
                ? 'text-white border-b-2 border-accent-blue bg-gray-800' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {sym.label}
          </button>
        ))}
      </div>
      
      {/* Range Selector */}
      <div className="flex justify-end gap-2 mb-4 px-1">
          <span className="text-[10px] font-mono text-gray-500 self-center">分析范围 (K线):</span>
          {LOOKBACK_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setLookback(opt.value)}
                className={`px-2 py-1 text-[9px] font-mono border rounded transition-colors ${
                    lookback === opt.value 
                    ? 'bg-gray-800 border-accent-blue text-white' 
                    : 'bg-transparent border-gray-700 text-gray-500'
                }`}
              >
                {opt.label}
              </button>
          ))}
      </div>

      {/* 2. Institutional Dashboard - Data Grid Style */}
      {keyLevels && (
          <div className="bg-[#0f1218] border border-gray-800 p-2 mb-4 grid grid-cols-3 divide-x divide-gray-800">
             
             {/* COL 1: Trend */}
             <div className="px-2 flex flex-col justify-center">
                 <div className="text-[9px] text-gray-500 font-mono uppercase mb-2">多周期趋势</div>
                 <div className="space-y-1">
                     <div className="flex justify-between text-[9px]"><span>1H</span> {getTrendIndicator(keyLevels.trends.h1)}</div>
                     <div className="flex justify-between text-[9px]"><span>4H</span> {getTrendIndicator(keyLevels.trends.h4)}</div>
                     <div className="flex justify-between text-[9px]"><span>1D</span> {getTrendIndicator(keyLevels.trends.d1)}</div>
                 </div>
             </div>

             {/* COL 2: Flow */}
             <div className="px-2 flex flex-col justify-center">
                 <div className="text-[9px] text-gray-500 font-mono uppercase mb-2">订单流 (CVD)</div>
                 <div className="text-center">
                     <span className={`text-[10px] font-mono font-bold ${keyLevels.orderFlow.netDelta > 0 ? 'text-green-500' : 'text-red-500'}`}>
                         {keyLevels.orderFlow.netDelta > 0 ? '+净买入' : '-净卖出'}
                     </span>
                     <div className="text-[8px] text-gray-400 mt-1 uppercase tracking-tighter">{keyLevels.orderFlow.label}</div>
                 </div>
                 {/* Mini Bar */}
                 <div className="w-full h-1 bg-gray-800 mt-2 relative">
                     <div className={`h-full absolute top-0 ${keyLevels.orderFlow.netDelta > 0 ? 'bg-green-500 left-1/2' : 'bg-red-500 right-1/2'}`} style={{ width: '40%' }}></div>
                 </div>
             </div>

             {/* COL 3: Magnets */}
             <div className="px-2 flex flex-col justify-center">
                 <div className="text-[9px] text-gray-500 font-mono uppercase mb-2">关键点位</div>
                 <div className="space-y-1 text-[9px] font-mono">
                    <div className="flex justify-between">
                        <span className="text-gray-600">PDH(前高)</span>
                        <span className={keyLevels.magnets.pdhDistance > 0 ? 'text-red-400' : 'text-green-400'}>{keyLevels.magnets.pdhDistance.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">PDL(前低)</span>
                        <span className={keyLevels.magnets.pdlDistance > 0 ? 'text-red-400' : 'text-green-400'}>{keyLevels.magnets.pdlDistance.toFixed(2)}%</span>
                    </div>
                 </div>
             </div>
          </div>
      )}

      {/* 3. Algo Signal Bar */}
      <div className="mb-4 bg-gray-900 border border-gray-800 p-2 flex justify-between items-center">
         <span className="text-[10px] font-mono text-gray-500">算法信号_V4:</span>
         <span className={`text-[10px] font-mono font-bold tracking-wide ${
             getAlgoSignal().includes('多') ? 'text-green-400' : 
             getAlgoSignal().includes('空') ? 'text-red-400' : 'text-blue-300'
         }`}>
             [{getAlgoSignal()}]
         </span>
      </div>

      {/* 4. Chart */}
      <div className="w-full h-[500px] border border-gray-800 bg-[#0d1117] mb-4">
        <AdvancedChartWidget symbol={activeTab.tvId} />
      </div>

      {/* --- MODULE: SMC --- */}
      <div className="bg-[#0f1218] border border-gray-800 mb-4">
          <SectionHeader title="聪明钱概念 (SMC)" tag="流动性" freq="FAST" />
          <div className="p-3">
             {smcData ? (
                 <div className="flex gap-4">
                    <div className="flex-1">
                        <div className="text-[9px] text-gray-500 font-mono mb-2">未回补缺口 (FVG)</div>
                        {smcData.gaps.length === 0 ? (
                            <div className="text-[9px] text-gray-600 font-mono">未检测到活跃缺口</div>
                        ) : (
                            smcData.gaps.map((gap, idx) => (
                                <div key={idx} className={`flex justify-between text-[9px] font-mono border-l-2 pl-2 mb-1 ${
                                    gap.type === 'BULLISH' ? 'border-green-500 text-green-400' : 'border-red-500 text-red-400'
                                }`}>
                                    <span>{gap.type === 'BULLISH' ? '看涨缺口' : '看跌缺口'}</span>
                                    <span>{formatPrice(gap.bottom)}-{formatPrice(gap.top)}</span>
                                </div>
                            ))
                        )}
                    </div>
                    <div className="w-[1px] bg-gray-800"></div>
                    <div className="flex-1">
                        <div className="text-[9px] text-gray-500 font-mono mb-2">波动率 (ATR)</div>
                        <div className="text-[9px] font-mono text-gray-300 flex justify-between mb-1">
                            <span>日内耗尽率:</span>
                            <span>{smcData.atr.exhaustion.toFixed(0)}%</span>
                        </div>
                        <div className="w-full h-1 bg-gray-800">
                             <div className="h-full bg-gray-500" style={{ width: `${Math.min(smcData.atr.exhaustion, 100)}%` }}></div>
                        </div>
                    </div>
                 </div>
             ) : (
                <div className="text-[9px] font-mono text-gray-600">正在扫描...</div>
             )}
          </div>
      </div>

      {/* --- MODULE: CHIP PROFILE (Enhanced Layout) --- */}
      <div className="bg-[#0f1218] border border-gray-800 mb-4">
          <div className="flex justify-between items-center pr-2">
             <SectionHeader title={`成交量分布 (${lookback}D)`} tag="多空博弈" freq="MID" />
             <LayoutToggle layout={chipLayout} setLayout={setChipLayout} />
          </div>
          
          <div className="p-3">
             {chipProfile ? (
                 <>
                    {/* Bull/Bear Ratio Summary */}
                    <div className="flex items-center gap-2 mb-3 bg-gray-900/50 p-2 rounded border border-gray-800/50">
                        <div className="text-[9px] font-mono text-gray-400 w-12">多空比:</div>
                        <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden flex">
                            <div className="h-full bg-emerald-500" style={{ width: `${chipProfile.totalBuyRatio}%` }}></div>
                            <div className="h-full bg-rose-500" style={{ width: `${chipProfile.totalSellRatio}%` }}></div>
                        </div>
                        <div className="text-[9px] font-mono flex gap-2">
                             <span className="text-emerald-400">Bull: {chipProfile.totalBuyRatio.toFixed(0)}%</span>
                             <span className="text-rose-400">Bear: {chipProfile.totalSellRatio.toFixed(0)}%</span>
                        </div>
                    </div>

                    <div className="flex text-[9px] font-mono justify-between text-gray-400 mb-2">
                         <div className="flex flex-col">
                            <span>POC (公允价)</span>
                            <span className="text-blue-400 font-bold">${formatPrice(chipProfile.pocPrice)}</span>
                         </div>
                         <div className="flex flex-col text-right">
                            <span>当前价格</span>
                            <span className="text-white font-bold">${formatPrice(chipProfile.currentPrice)}</span>
                         </div>
                    </div>
                    
                    {/* Dynamic Layout Renderer */}
                    {chipLayout === 'vertical' ? (
                        // VERTICAL LAYOUT (Price on Y)
                        <div className="flex flex-col w-full h-[250px] border-l border-gray-800 relative">
                             {[...chipProfile.levels].reverse().map((l, i) => (
                                 <div key={i} className="flex-1 flex items-center relative group">
                                     {/* Buy Bar (Green) */}
                                     <div 
                                        className={`h-[70%] bg-emerald-500/80 rounded-sm mr-[1px] ${l.isPoc ? 'opacity-100' : 'opacity-60'}`} 
                                        style={{ width: `${(l.volume * (l.buyVolume / 100))}%` }}
                                     ></div>
                                     {/* Sell Bar (Red) */}
                                     <div 
                                        className={`h-[70%] bg-rose-500/80 rounded-sm ${l.isPoc ? 'opacity-100' : 'opacity-60'}`} 
                                        style={{ width: `${(l.volume * (l.sellVolume / 100))}%` }}
                                     ></div>
                                     
                                     {/* POC Marker */}
                                     {l.isPoc && (
                                         <div className="absolute left-0 w-full border-t border-blue-500 opacity-50 z-10 pointer-events-none"></div>
                                     )}

                                     {/* Tooltip-like Price Label */}
                                     {(l.isPoc || i % 5 === 0) && (
                                         <div className="absolute right-0 text-[8px] font-mono text-gray-600 pointer-events-none">
                                             {formatPrice(l.priceRangeStart)}
                                         </div>
                                     )}
                                 </div>
                             ))}
                             {/* Current Price Line */}
                             <div 
                                className="absolute left-0 w-full border-t border-dashed border-white opacity-40 pointer-events-none z-20"
                                style={{ bottom: `${((chipProfile.currentPrice - chipProfile.levels[0].priceRangeStart) / (chipProfile.levels[chipProfile.levels.length-1].priceRangeEnd - chipProfile.levels[0].priceRangeStart)) * 100}%` }}
                             ></div>
                        </div>
                    ) : (
                        // HORIZONTAL LAYOUT (Price on X)
                        <div className="flex items-end h-[180px] gap-[1px] opacity-90 border-b border-gray-800 relative">
                             {chipProfile.levels.map((l, i) => (
                                 <div key={i} className="flex-1 flex flex-col justify-end h-full relative group">
                                     {/* Stacked Bars: Red on Top, Green on Bottom */}
                                     <div 
                                        className="w-full bg-rose-500/80 mb-[1px]" 
                                        style={{ height: `${(l.volume * (l.sellVolume / 100))}%` }}
                                     ></div>
                                     <div 
                                        className="w-full bg-emerald-500/80" 
                                        style={{ height: `${(l.volume * (l.buyVolume / 100))}%` }}
                                     ></div>
                                 </div>
                             ))}
                             {/* Current Price Marker */}
                             <div 
                                className="absolute bottom-0 w-[1px] bg-white h-full opacity-30 border-r border-dashed border-white z-20 pointer-events-none"
                                style={{ left: `${((chipProfile.currentPrice - chipProfile.levels[0].priceRangeStart) / (chipProfile.levels[chipProfile.levels.length-1].priceRangeEnd - chipProfile.levels[0].priceRangeStart)) * 100}%` }}
                             ></div>
                        </div>
                    )}
                 </>
             ) : <div className="text-[9px] font-mono text-gray-600">正在加载分布...</div>}
          </div>
      </div>

      {/* --- MODULE: FIBONACCI (Enhanced Layout) --- */}
      <div className="bg-[#0f1218] border border-gray-800 mb-4">
          <div className="flex justify-between items-center pr-2">
             <SectionHeader title={`斐波那契回撤 (${lookback}D)`} tag="结构" freq="SLOW" />
             <LayoutToggle layout={fibLayout} setLayout={setFibLayout} />
          </div>

          <div className="p-3">
              {fibData && fibData.levels.length > 0 ? (
                  <>
                    <div className="flex justify-between text-[9px] font-mono text-gray-500 mb-3 border-b border-gray-800 pb-2">
                        <span>周期: {fibData.trend === 'UP' ? '上升趋势 (回调)' : '下降趋势 (反弹)'}</span>
                        <span>区间: ${formatPrice(fibData.lowPrice)} - ${formatPrice(fibData.highPrice)}</span>
                    </div>

                    {fibLayout === 'vertical' ? (
                        // VERTICAL LIST (Default)
                        <div className="space-y-1">
                            {fibData.levels.map((lvl) => (
                                <div key={lvl.level} className={`flex justify-between items-center text-[10px] font-mono p-1 rounded ${
                                    fibData.activeLevel?.level === lvl.level ? 'bg-gray-800 text-white border border-gray-700' : 'text-gray-400'
                                }`}>
                                    <div className="flex gap-2 w-1/3">
                                        <span className={lvl.level === 0.618 ? 'text-accent-orange font-bold' : ''}>{lvl.level.toFixed(3)}</span>
                                    </div>
                                    <div className="flex-1 text-center text-[9px] text-gray-600 uppercase tracking-tight">
                                        {lvl.label}
                                    </div>
                                    <div className="w-1/3 text-right">
                                        ${formatPrice(lvl.price)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        // HORIZONTAL RULER
                        <div className="relative h-[120px] w-full bg-black border border-gray-800 mt-2">
                             {/* Draw Lines */}
                             {fibData.levels.map((lvl) => {
                                 // Calculate percent position based on price range
                                 const percent = ((lvl.price - fibData.lowPrice) / (fibData.highPrice - fibData.lowPrice)) * 100;
                                 return (
                                     <div 
                                        key={lvl.level} 
                                        className="absolute bottom-0 w-[1px] bg-gray-700 group hover:bg-white transition-colors h-full"
                                        style={{ left: `${percent}%` }}
                                     >
                                         <div className="absolute bottom-1 left-1 text-[8px] text-gray-500 font-mono -rotate-90 origin-bottom-left whitespace-nowrap group-hover:text-white group-hover:z-10">
                                            {lvl.level} (${formatPrice(lvl.price)})
                                         </div>
                                         {lvl.level === 0.618 && <div className="absolute top-0 w-1 h-1 bg-accent-orange -ml-0.5 rounded-full"></div>}
                                     </div>
                                 );
                             })}
                             
                             {/* Current Price Marker */}
                             <div 
                                className="absolute bottom-0 w-[1px] bg-accent-blue h-full z-10"
                                style={{ left: `${((fibData.currentPrice - fibData.lowPrice) / (fibData.highPrice - fibData.lowPrice)) * 100}%` }}
                             >
                                 <div className="absolute top-2 -ml-3 bg-accent-blue text-black text-[8px] px-1 rounded font-bold">
                                     NOW
                                 </div>
                             </div>
                        </div>
                    )}
                  </>
              ) : (
                  <div className="text-[9px] font-mono text-gray-600">正在计算回撤位...</div>
              )}
          </div>
      </div>

      {/* DOCUMENTATION - RENAMED TO PROTOCOL */}
      <div className="border border-gray-800 bg-[#0d1117] p-4 mt-6">
          <div className="text-[10px] font-mono text-gray-500 uppercase mb-4 tracking-widest border-b border-gray-800 pb-2">
             // 系统执行协议 (SYSTEM_EXECUTION_PROTOCOL)
          </div>
          
          <div className="grid gap-4">
              <div>
                  <h4 className="text-[10px] font-bold text-gray-300 uppercase mb-1">01. 趋势确认</h4>
                  <p className="text-[9px] text-gray-500 font-mono leading-relaxed">
                      确认 4H 趋势方向是否与 CVD (订单流) 一致。背离意味着结构脆弱。严禁逆大周期（HTF）结构交易。
                  </p>
              </div>
              <div>
                  <h4 className="text-[10px] font-bold text-gray-300 uppercase mb-1">02. 入场精度</h4>
                  <p className="text-[9px] text-gray-500 font-mono leading-relaxed">
                      入场必须与 FVG 回补或高成交量节点 (HVN) 回踩重合。仅限限价单 (Limit Orders)。
                  </p>
              </div>
          </div>
      </div>

    </div>
  );
};

export default SuperChartPage;