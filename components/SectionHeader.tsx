import React from 'react';

interface SectionHeaderProps {
  title: string;
  tag: string;
  freq?: 'SLOW' | 'MID' | 'FAST'; // Frequency of the variable
}

const FREQ_CONFIG = {
  SLOW: { color: 'text-gray-400 border-gray-500', bg: 'bg-gray-800', label: '慢频' },
  MID: { color: 'text-accent-blue border-accent-blue', bg: 'bg-accent-blue/15', label: '中频' },
  FAST: { color: 'text-accent-orange border-accent-orange', bg: 'bg-accent-orange/15', label: '高频' },
};

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, tag, freq = 'MID' }) => {
  const config = FREQ_CONFIG[freq];
  
  return (
    <div className={`flex justify-between items-center mb-3 mt-1 pl-2 border-l-[3px] ${config.color.split(' ')[1]}`}>
      <span className="text-[13px] font-bold text-white leading-tight">{title}</span>
      <div className="flex gap-2">
        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold border border-white/10 text-text-secondary bg-black/40">
           {config.label}变量
        </span>
        <span className={`${config.bg} ${config.color.split(' ')[0]} px-2 py-0.5 rounded text-[10px] font-bold`}>
          {tag}
        </span>
      </div>
    </div>
  );
};