import React from 'react';
import { NavLink } from 'react-router-dom';
import { TickerTape } from './TradingViewWidgets';
import { HomeIcon, ChartIcon, BankIcon, ReportIcon, CalendarIcon, LayersIcon } from './Icons';
import { NavItem } from '../types';
import { authService } from '../services/authService';

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: '驾驶舱', icon: <HomeIcon />, path: '/' },
  { id: 'chart', label: '图表', icon: <LayersIcon />, path: '/super-chart' }, // New Item
  { id: 'cme', label: '赔率', icon: <ChartIcon />, path: '/cme' },
  { id: 'fed', label: '央行', icon: <BankIcon />, path: '/fed' },
  { id: 'bls', label: '非农', icon: <ReportIcon />, path: '/bls' },
  { id: 'calendar', label: '日历', icon: <CalendarIcon />, path: '/calendar' },
];

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-bg text-text-primary">
      {/* 1. Top Ticker (Fixed) - Added pt-safe for top notch */}
      {/* Increased height to 50px to prevent clipping of gains text */}
      <div className="fixed top-0 left-0 w-full bg-black z-50 shadow-lg pt-safe border-b border-gray-800 flex items-center">
        <div className="flex-1 overflow-hidden h-[50px]">
           <TickerTape />
        </div>
      </div>

      {/* 2. Main Content (Scrollable) */}
      {/* FIX: Increased padding-top from 110px to 115px to accommodate slightly larger header */}
      <div className="flex-1 overflow-y-auto no-scrollbar pt-[115px] pb-[100px] px-4">
        <div className="max-w-2xl mx-auto min-h-full">
          {children}
        </div>
      </div>

      {/* 3. Bottom Nav (Fixed) - Added pb-safe for bottom bar/gesture area */}
      <div className="fixed bottom-0 left-0 w-full h-[70px] bg-nav border-t border-gray-800 flex justify-around items-center z-50 pb-safe shadow-2xl">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center h-full pt-1 transition-all duration-200 active:scale-90 ${
                isActive ? 'text-accent-blue transform -translate-y-1' : 'text-text-secondary'
              }`
            }
          >
            <div className={`w-6 h-6 mb-1 ${item.id === 'home' ? '' : ''}`}>
              {item.icon}
            </div>
            <span className="text-[10px] font-medium">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
};

export default Layout;