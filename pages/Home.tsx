import React, { useState, useEffect } from 'react';
import { SingleQuoteWidget, MiniChartWidget, TechAnalysisWidget } from '../components/TradingViewWidgets';
import { SectionHeader } from '../components/SectionHeader';
import { GuideBox, GuideRow } from '../components/GuideBox';
import { RiskBoard } from '../components/RiskBoard';
import { MarketScanner } from '../components/MarketScanner'; 
import { PricingEngine } from '../components/PricingEngine'; 
import { RegimeBoard } from '../components/RegimeBoard'; 
import { getRaceChartData, getVolatilityMetrics, getScannerData, getPricingModel, getMarketRegime } from '../services/cryptoService'; 
import { NormalizedChartData, TimeRange, VolatilityMetrics, ScannerRow, PricingModel, MarketRegimeModel } from '../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

// Professional Clock
const Clock: React.FC = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const formatTime = (date: Date, tz?: string) => date.toLocaleTimeString('en-GB', { hour12: false, timeZone: tz });

  return (
    <div className="flex justify-between items-center mb-6 px-1 py-2 border-b border-gray-800 bg-[#0d1117]">
      <div className="flex items-center gap-2">
        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
        <span className="text-[10px] font-mono text-gray-500 tracking-widest">系统在线 (SYSTEM ONLINE)</span>
      </div>
      <div className="flex gap-4 font-mono text-xs">
         <span className="text-gray-400">北京 <span className="text-white font-bold">{formatTime(now)}</span></span>
         <span className="text-gray-400">纽约 <span className="text-accent-blue font-bold">{formatTime(now, 'America/New_York')}</span></span>
      </div>
    </div>
  );
};

// Strict Tab Component
const Tabs = <T extends string>({ options, active, onChange }: { options: {id: T, label: string}[], active: T, onChange: (id: T) => void }) => (
  <div className="flex border-b border-gray-800 mb-4">
    {options.map((opt) => (
      <button
        key={opt.id}
        onClick={() => onChange(opt.id)}
        className={`px-4 py-2 text-[10px] font-bold tracking-wider uppercase transition-colors ${
          active === opt.id 
            ? 'text-accent-blue border-b-2 border-accent-blue bg-accent-blue/5' 
            : 'text-gray-500 hover:text-gray-300'
        }`}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

// Minimal Time Selector
const TimeSelector = ({ active, onChange }: { active: TimeRange, onChange: (r: TimeRange) => void }) => (
  <div className="flex justify-end gap-1 mb-2">
    {[TimeRange.H4, TimeRange.D1, TimeRange.M1].map((range) => (
      <button
        key={range}
        onClick={() => onChange(range)}
        className={`px-2 py-1 text-[9px] font-mono border ${
          active === range
            ? 'bg-gray-800 border-gray-600 text-white'
            : 'bg-transparent border-transparent text-gray-600 hover:text-gray-400'
        }`}
      >
        {range}
      </button>
    ))}
  </div>
);

const Home: React.FC = () => {
  const [liqRange, setLiqRange] = useState('60M');
  const [raceRange, setRaceRange] = useState<TimeRange>(TimeRange.D1);
  const [raceData, setRaceData] = useState<NormalizedChartData[]>([]);
  const [btcVol, setBtcVol] = useState<VolatilityMetrics | null>(null);
  const [scannerData, setScannerData] = useState<ScannerRow[]>([]);
  const [loadingScanner, setLoadingScanner] = useState(true);
  const [techTab, setTechTab] = useState<'sol' | 'btc' | 'eth'>('sol');
  const [pricingModel, setPricingModel] = useState<PricingModel | null>(null);
  const [marketRegime, setMarketRegime] = useState<MarketRegimeModel | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setRaceData(await getRaceChartData(raceRange));
      setBtcVol(await getVolatilityMetrics('BTC'));
      setPricingModel(await getPricingModel('BTC'));
      setMarketRegime(await getMarketRegime());
      setLoadingScanner(true);
      setScannerData(await getScannerData(['BTC', 'ETH', 'SOL', 'BNB', 'DOGE']));
      setLoadingScanner(false);
    };
    loadData();
  }, [raceRange]);

  return (
    <div className="font-sans">
      <Clock />

      {/* --- LAYER 1: MACRO ENVIRONMENT --- */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4 border-l-2 border-blue-600 pl-3">
            <h2 className="text-sm font-bold text-white tracking-wider uppercase">层级 1 <span className="text-gray-500">::</span> 宏观环境监测</h2>
        </div>
        
        {/* MACRO RATES */}
        <div className="bg-[#0f1218] border border-gray-800 p-1 mb-4">
          <SectionHeader title="收益率曲线 & 利率" tag="宏观慢变量" freq="SLOW" />
          <div className="grid grid-cols-2 gap-1 mb-2">
            <div className="h-[120px] bg-black border border-gray-800 relative">
               <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-400 z-10">US03M (无风险利率)</div>
               <MiniChartWidget symbol="FRED:DTB3" dateRange="12M" />
            </div>
            <div className="h-[120px] bg-black border border-gray-800 relative">
               <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-400 z-10">US02Y (政策敏感)</div>
               <MiniChartWidget symbol="FRED:DGS2" dateRange="12M" />
            </div>
          </div>
          <GuideBox title="结构性指令" type="macro">
            <GuideRow label="倒挂监控:">收益率曲线倒挂预示衰退风险。若倒挂加深，维持防御性配置。</GuideRow>
            <GuideRow label="风控协议:">若 2年期美债收益率(2Y) 波动率 &gt; 2σ，暂停所有自由裁量交易。</GuideRow>
          </GuideBox>
        </div>

        {/* LIQUIDITY */}
        <div className="bg-[#0f1218] border border-gray-800 p-1 mb-4">
          <SectionHeader title="全球流动性 (M2)" tag="宏观慢变量" freq="SLOW" />
          <div className="flex justify-end gap-1 mb-1">
             {['12M', '60M'].map(r => (
               <button key={r} onClick={() => setLiqRange(r)} className={`px-2 py-0.5 text-[9px] font-mono ${liqRange === r ? 'text-white bg-gray-700' : 'text-gray-500'}`}>{r}</button>
             ))}
          </div>
          <div className="h-[150px] bg-black border border-gray-800 relative mb-2">
            <MiniChartWidget symbol="FRED:WALCL" dateRange={liqRange} />
          </div>
          <div className="flex justify-between px-2 py-1 bg-black/50 border border-gray-800">
             <span className="text-[9px] font-mono text-gray-400">美联储资产负债表趋势</span>
             <span className="text-[9px] font-mono text-red-400 font-bold">QT 量化紧缩 (收缩中)</span>
          </div>
        </div>
        
        {/* PRICING ENGINE */}
        <PricingEngine data={pricingModel} />
      </div>


      {/* --- LAYER 2: MARKET STRUCTURE --- */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4 border-l-2 border-purple-600 pl-3">
            <h2 className="text-sm font-bold text-white tracking-wider uppercase">层级 2 <span className="text-gray-500">::</span> 市场结构与轮动</h2>
        </div>

        <RegimeBoard data={marketRegime} />

        <div className="bg-[#0f1218] border border-gray-800 p-1 mb-4">
          <SectionHeader title="相对强度 (Alpha)" tag="中频变量" freq="MID" />
          <TimeSelector active={raceRange} onChange={setRaceRange} />
          <div className="h-[220px] bg-black border border-gray-800 p-1">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={raceData}>
                  <XAxis dataKey="time" hide />
                  <YAxis orientation="right" tickFormatter={(v) => `${v.toFixed(0)}%`} stroke="#334155" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', borderColor: '#333', fontSize: '10px', fontFamily: 'monospace' }} 
                    itemStyle={{ padding: 0 }}
                    formatter={(val: number) => [`${val.toFixed(2)}%`]}
                    labelStyle={{ display: 'none' }}
                  />
                  <ReferenceLine y={0} stroke="#333" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="btc" stroke="#F7931A" strokeWidth={1.5} dot={false} name="BTC" />
                  <Line type="monotone" dataKey="eth" stroke="#3b82f6" strokeWidth={1.5} dot={false} name="ETH" />
                  <Line type="monotone" dataKey="sol" stroke="#8b5cf6" strokeWidth={1.5} dot={false} name="SOL" />
               </LineChart>
             </ResponsiveContainer>
          </div>
          <GuideBox title="选币逻辑" type="flow">
             <GuideRow label="龙头法则:">做多展现相对强度（顶层线）的资产。滞后往往意味着疲软，而非价值洼地。</GuideRow>
          </GuideBox>
        </div>

         {/* SCANNER */}
        <div className="bg-[#0f1218] border border-gray-800 p-1 mb-4">
           <SectionHeader title="算法扫描器 (4H)" tag="中频变量" freq="MID" />
           <MarketScanner data={scannerData} isLoading={loadingScanner} />
        </div>
      </div>


      {/* --- LAYER 3: EXECUTION --- */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4 border-l-2 border-orange-600 pl-3">
            <h2 className="text-sm font-bold text-white tracking-wider uppercase">层级 3 <span className="text-gray-500">::</span> 执行与风控</h2>
        </div>

        <div className="bg-[#0f1218] border border-gray-800 p-2 mb-4">
           <SectionHeader title="风控矩阵" tag="高频变量" freq="FAST" />
           <RiskBoard btcVol={btcVol} />
           
           <div className="grid grid-cols-2 gap-2 mt-2">
             <a href="https://www.coinglass.com/pro/futures/OpenInterest" target="_blank" rel="noreferrer" className="bg-[#161b22] border border-gray-700 hover:border-gray-500 p-2 text-center transition-colors">
                <div className="text-[9px] text-gray-500 font-mono uppercase">Open Interest</div>
                <div className="text-[10px] font-bold text-gray-300">持仓量数据 &gt;</div>
             </a>
             <a href="https://www.coinglass.com/FundingRate" target="_blank" rel="noreferrer" className="bg-[#161b22] border border-gray-700 hover:border-gray-500 p-2 text-center transition-colors">
                <div className="text-[9px] text-gray-500 font-mono uppercase">Funding Rates</div>
                <div className="text-[10px] font-bold text-gray-300">资金费率 &gt;</div>
             </a>
           </div>
        </div>

        <div className="bg-[#0f1218] border border-gray-800 p-1 mb-4">
          <SectionHeader title="技术面共振" tag="高频变量" freq="FAST" />
          <Tabs<'sol' | 'btc' | 'eth'> 
            options={[{id: 'sol', label: 'SOL'}, {id: 'btc', label: 'BTC'}, {id: 'eth', label: 'ETH'}]} 
            active={techTab} 
            onChange={setTechTab} 
          />
          <div className="h-[350px] bg-black">
            <TechAnalysisWidget symbol={`BINANCE:${techTab.toUpperCase()}USDT`} />
          </div>
        </div>
      </div>

       {/* FOOTER */}
       <div className="border-t border-gray-800 pt-6 pb-10 text-center">
          <div className="text-[10px] font-mono text-gray-600 mb-2">MINGJIE BLOOMBERG TERMINAL v4.2</div>
          <div className="text-[9px] text-gray-700 max-w-xs mx-auto leading-relaxed">
             自营交易工具。仅限授权人员。<br/>
             数据延迟: ~500MS。非投资建议。
          </div>
       </div>
      
    </div>
  );
};

export default Home;