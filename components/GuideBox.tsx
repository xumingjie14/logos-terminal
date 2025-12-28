import React from 'react';

interface GuideBoxProps {
  title: string;
  type: 'macro' | 'flow' | 'tech' | 'liq';
  children: React.ReactNode;
  className?: string;
}

const TYPE_CONFIG = {
  macro: { color: 'text-blue-400 border-blue-500', label: '宏观备忘' },
  flow: { color: 'text-orange-400 border-orange-500', label: '资金流向' },
  tech: { color: 'text-purple-400 border-purple-500', label: '算法注释' },
  liq: { color: 'text-emerald-400 border-emerald-500', label: '流动性' },
};

export const GuideBox: React.FC<GuideBoxProps> = ({ title, type, children, className = '' }) => {
  const config = TYPE_CONFIG[type];

  return (
    <div className={`mt-3 p-3 bg-[#0d1117] border-l-2 border-r border-t border-b border-gray-800 ${config.color.split(' ')[1]} relative ${className}`}>
      <div className="flex items-center justify-between mb-2 border-b border-gray-800 pb-1.5">
        <span className={`text-[9px] font-mono tracking-widest uppercase ${config.color.split(' ')[0]}`}>
          [{config.label}]
        </span>
        <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wide">
          {title}
        </span>
      </div>
      <div className="space-y-1">
        {children}
      </div>
    </div>
  );
};

export const GuideRow: React.FC<{ label?: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="text-[10px] text-gray-400 leading-relaxed flex items-start font-mono">
    <span className="mr-2 mt-0.5 text-gray-600">::</span>
    <div>
      {label && <span className="text-gray-300 font-bold mr-1">{label}</span>}
      <span className="tracking-tight">{children}</span>
    </div>
  </div>
);