import React from 'react';
import { MiniChartWidget } from '../components/TradingViewWidgets';

interface PortalPageProps {
  icon: string; // Keeping string for simplicity, but usage will be minimalist
  title: string;
  desc: string;
  link: string;
  linkText?: string;
  buttonColor?: string; // Kept for API compatibility but will override styles
  guideTitle: string;
  guideSteps: { subtitle: string; text: React.ReactNode }[];
  renderWidget?: () => React.ReactNode; 
}

const PortalPage: React.FC<PortalPageProps> = ({ 
  icon, title, desc, link, linkText = "进入数据终端", 
  guideTitle, guideSteps, renderWidget
}) => {
  return (
    <div className="pt-6 animate-fade-in pb-10 font-sans">
      {/* Header */}
      <div className="mb-6 pl-2 border-l-4 border-gray-700">
        <h1 className="text-lg font-bold text-white uppercase tracking-widest flex items-center gap-2">
            <span className="opacity-50">{icon}</span> {title}
        </h1>
        <p className="text-[10px] font-mono text-gray-500 mt-1 uppercase max-w-md">{desc}</p>
      </div>

      {/* Embedded Widget Section */}
      {renderWidget && (
        <div className="mb-6 border border-gray-800 bg-[#0d1117]">
          {renderWidget()}
        </div>
      )}

      {/* Action Button */}
      <a 
        href={link} 
        target="_blank" 
        rel="noreferrer"
        className="block w-full mb-8 text-center bg-[#161b22] hover:bg-[#1c2128] border border-gray-700 hover:border-accent-blue text-gray-200 hover:text-white py-3 font-mono text-[11px] font-bold tracking-[0.2em] transition-all uppercase"
      >
        [{linkText}]
      </a>

      {/* Strategy Guide - Rebranded as "ANALYST NOTES" */}
      <div className="border border-gray-800 bg-[#0d1117] p-4">
        <div className="text-[9px] font-mono text-accent-orange uppercase mb-3 border-b border-gray-800 pb-2 tracking-widest">
           // {guideTitle}
        </div>
        
        <div className="space-y-4">
          {guideSteps.map((step, idx) => (
            <div key={idx} className="flex gap-3 items-start">
               <span className="text-[9px] font-mono text-gray-600 mt-0.5">0{idx + 1}</span>
               <div>
                  <div className="text-[11px] font-bold text-gray-300 uppercase mb-0.5">{step.subtitle}</div>
                  <div className="text-[10px] text-gray-500 leading-relaxed font-mono text-justify">{step.text}</div>
               </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CmePage = () => (
  <PortalPage 
    icon="⚖️" 
    title="CME 美联储观察" 
    desc="利率概率及衍生品定价工具。" 
    link="https://www.cmegroup.com/cn-s/markets/interest-rates/cme-fedwatch-tool.html"
    renderWidget={() => (
      <div className="h-[180px] w-full bg-black relative">
         <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-500 z-10">有效联邦基金利率 (EFFR)</div>
         <MiniChartWidget symbol="FRED:FEDFUNDS" dateRange="60M" />
      </div>
    )}
    guideTitle="解读协议"
    guideSteps={[
      { subtitle: "趋势分析", text: "图表展示有效联邦基金利率。只有出现结构性拐点，才意味着流动性实质扩张。" },
      { subtitle: "概率分布", text: "监控概率最高的柱状图。向左偏斜 = 定价降息；向右偏斜 = 定价加息。" },
      { subtitle: "市场定价", text: "当某事件概率 > 85% 时，即视为完全定价(Priced-in)。正式公告时应执行“卖事实(Sell the News)”策略。" }
    ]}
  />
);

export const FedPage = () => (
  <PortalPage 
    icon="🏛️" 
    title="FOMC 会议数据" 
    desc="联邦公开市场委员会日历与会议纪要。" 
    link="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"
    linkText="打开美联储官网"
    renderWidget={() => (
      <div className="h-[180px] w-full bg-black relative">
         <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-500 z-10">US10Y 美债收益率 (无风险基准)</div>
         <MiniChartWidget symbol="TVC:US10Y" dateRange="12M" />
      </div>
    )}
    guideTitle="政策影响分析"
    guideSteps={[
      { subtitle: "US10Y 相关性", text: "10年期美债收益率是风险资产的反向指标。收益率走高 = 资金回流法币；收益率走低 = 风险资产走强。" },
      { subtitle: "点阵图投影", text: "分析长期利率的中位数预测。若整体上移，意味着结构性熊市压力。" },
      { subtitle: "鲍威尔讲话", text: "关注关键词：“数据依赖 (Data Dependent)”。这信号表明政策不确定性，前瞻指引可靠性下降。" }
    ]}
  />
);

export const BlsPage = () => (
  <PortalPage 
    icon="📊" 
    title="劳工统计局 (BLS)" 
    desc="通胀 (CPI) & 就业 (NFP) 核心数据。" 
    link="https://www.bls.gov/schedule/news_release/"
    linkText="访问 BLS 数据库"
    renderWidget={() => (
      <div className="grid grid-cols-2 gap-1 bg-gray-800 border border-gray-800">
        <div className="h-[140px] bg-black relative">
            <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-500 z-10">CPI (通胀指数)</div>
            <MiniChartWidget symbol="FRED:CPIAUCSL" dateRange="24M" />
        </div>
        <div className="h-[140px] bg-black relative">
            <div className="absolute top-1 left-2 text-[9px] font-mono text-gray-500 z-10">失业率 (UNRATE)</div>
            <MiniChartWidget symbol="FRED:UNRATE" dateRange="24M" />
        </div>
      </div>
    )}
    guideTitle="情景推演"
    guideSteps={[
      { subtitle: "软着陆 (最佳)", text: "CPI 趋势下降 + 失业率 < 4.5%。这是加密资产的牛市温床。" },
      { subtitle: "硬着陆 (衰退)", text: "失业率飙升 > 4.5%。虽然会触发美联储转向，但初期反应往往是流动性危机（暴跌）。" },
      { subtitle: "滞胀 (最差)", text: "CPI 上升 + 失业率上升。对所有资产类别而言都是最糟糕的剧本。" }
    ]}
  />
);