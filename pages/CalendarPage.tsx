import React from 'react';
import { CalendarWidget } from '../components/TradingViewWidgets';
import { SectionHeader } from '../components/SectionHeader';

const CalendarPage: React.FC = () => {
  return (
    <div className="h-full flex flex-col font-sans animate-fade-in">
       {/* Header */}
       <div className="mb-4">
           <SectionHeader title="全球经济日历" tag="Macro Events" freq="SLOW" />
           <p className="text-[10px] text-gray-500 font-mono px-2 -mt-2">
              数据源: TradingView / ForexFactory / CryptoCraft
           </p>
       </div>
       
       {/* Main Widget Container */}
       <div className="flex-1 min-h-[500px] h-[70vh] border border-gray-800 bg-[#0d1117] p-1 relative mb-4">
         {/* Decoration Corners */}
         <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-gray-600"></div>
         <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-gray-600"></div>
         <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-gray-600"></div>
         <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-gray-600"></div>
         
         <CalendarWidget />
       </div>

       {/* External Data Sources - Styled as Tactical Buttons */}
       <div className="grid grid-cols-2 gap-3 mb-5">
         <a 
            href="https://www.cryptocraft.com/calendar" 
            target="_blank" 
            rel="noreferrer" 
            className="group flex flex-col items-center justify-center gap-1 bg-[#161b22] border border-gray-800 p-3 hover:border-purple-500/50 hover:bg-[#1c2128] transition-all"
         >
            <span className="text-lg grayscale group-hover:grayscale-0 transition-all">🚀</span>
            <span className="text-[10px] font-bold font-mono text-gray-400 group-hover:text-purple-400">CRYPTO_CRAFT</span>
         </a>
         <a 
            href="https://www.forexfactory.com/calendar" 
            target="_blank" 
            rel="noreferrer" 
            className="group flex flex-col items-center justify-center gap-1 bg-[#161b22] border border-gray-800 p-3 hover:border-blue-500/50 hover:bg-[#1c2128] transition-all"
         >
            <span className="text-lg grayscale group-hover:grayscale-0 transition-all">🌎</span>
            <span className="text-[10px] font-bold font-mono text-gray-400 group-hover:text-blue-400">FOREX_FACTORY</span>
         </a>
       </div>

       {/* Protocol Note */}
       <div className="bg-[#0f1218] border-l-2 border-accent-orange p-3">
         <div className="text-[9px] font-bold text-accent-orange uppercase mb-1 flex items-center tracking-widest">
           <span className="mr-2">⚡</span> LOGOS 战术协议
         </div>
         <div className="text-[10px] text-gray-400 leading-relaxed font-mono">
           仅关注 <span className="text-red-400 font-bold">高冲击(红色)</span> 与 <span className="text-orange-400 font-bold">中冲击(橙色)</span> 事件。
           <br/>
           指令: 重大发布前 T-5 分钟，清空所有高杠杆投机仓位。
         </div>
       </div>
    </div>
  );
};

export default CalendarPage;