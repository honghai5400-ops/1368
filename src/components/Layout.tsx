import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Trade, TradingPlanConfig, JournalSummaryStats, BingXConfig } from '../types';

interface LayoutProps {
  trades: Trade[];
  config: TradingPlanConfig;
  stats: JournalSummaryStats;
  currentTime: Date;
  bingxConfig?: BingXConfig;
}

export const Layout: React.FC<LayoutProps> = ({ trades, config, stats, currentTime, bingxConfig }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar 
        trades={trades} 
        config={config} 
        stats={stats} 
        currentTime={currentTime} 
        bingxConfig={bingxConfig} 
      />
      
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        <Outlet />
      </main>

      <footer className="bg-slate-900/80 border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>PLAN TRADE Scalp {config.initialCapital} USDT</strong> • Kỷ luật kỷ nguyên mới
          </div>
          <div>
            Một ngày không có lệnh cũng là một ngày giao dịch thành công nếu thị trường không có cơ hội tốt.
          </div>
        </div>
      </footer>
    </div>
  );
};
