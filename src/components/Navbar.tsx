import React from 'react';
import { 
  BarChart3, 
  Calculator, 
  BookOpen, 
  FileText, 
  Settings, 
  ShieldCheck, 
  ShieldAlert, 
  Clock, 
  Flame,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { getCurrentSessionStatus, getTodayDisciplineStatus } from '../utils/tradingUtils';
import { Trade, TradingPlanConfig, JournalSummaryStats, BingXConfig } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  trades: Trade[];
  config: TradingPlanConfig;
  stats: JournalSummaryStats;
  currentTime: Date;
  bingxConfig?: BingXConfig;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  trades,
  config,
  stats,
  currentTime,
  bingxConfig,
}) => {
  const session = getCurrentSessionStatus(config);
  const discipline = getTodayDisciplineStatus(trades, config);

  const formattedTime = currentTime.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = currentTime.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-40 shadow-lg">
      {/* Top Banner Warning if discipline blocked */}
      {discipline.isBlocked && (
        <div className="bg-rose-600/90 text-white px-4 py-1.5 text-xs sm:text-sm font-medium flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span><strong>CẢNH BÁO KỶ LUẬT:</strong> {discipline.blockedReason}</span>
          </div>
        </div>
      )}

      {/* Primary Header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Logo & Plan Identity */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-900/30">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-bold text-lg text-white tracking-wide">PLAN TRADE</h1>
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Scalp 100u
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  Kỷ luật tuyệt đối • Mục tiêu 5%/chu kỳ ({config.targetProfitUSDT} USDT)
                </p>
              </div>
            </div>

            {/* Mobile Clock & Status */}
            <div className="flex md:hidden items-center gap-2">
              <span className={`text-[10px] font-medium px-2 py-1 rounded-md border ${session.badgeClass}`}>
                {session.sessionName.split(' (')[0]}
              </span>
            </div>
          </div>

          {/* Center Status Indicators */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            {/* Live Session Badge */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium ${session.badgeClass}`}>
              <Clock className="w-3.5 h-3.5" />
              <span>{session.sessionName}</span>
            </div>

            {/* Discipline Shield Guard */}
            {discipline.isBlocked ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-rose-500/15 border-rose-500/30 text-rose-300 font-medium">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span>Khóa Giao Dịch</span>
              </div>
            ) : discipline.consecutiveLosses > 0 ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-amber-500/15 border-amber-500/30 text-amber-300 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Cảnh báo: 1 Lệnh Thua</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-emerald-500/15 border-emerald-500/30 text-emerald-300 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Kỷ Luật An Toàn</span>
              </div>
            )}

            {/* Capital Status Badge */}
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/80 px-3 py-1.5 rounded-lg">
              <span className="text-slate-400">Vốn:</span>
              <span className="font-bold text-white">{stats.finalCapital.toFixed(2)} USDT</span>
              <span
                className={`font-semibold text-[11px] ${
                  stats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({stats.netProfit >= 0 ? '+' : ''}
                {stats.netProfit.toFixed(2)}u)
              </span>
            </div>

            {/* Clock Widget */}
            <div className="hidden lg:flex items-center gap-1 text-slate-400 bg-slate-800/50 px-2.5 py-1 rounded-md text-[11px]">
              <span>{formattedDate}</span>
              <span className="font-mono text-slate-200 font-medium">{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <nav className="flex items-center gap-1 mt-3 overflow-x-auto pb-1 scrollbar-none border-t border-slate-800 pt-2">
          <NavButton
            id="dashboard"
            label="Tổng Quan"
            icon={<BarChart3 className="w-4 h-4" />}
            activeTab={activeTab}
            onClick={setActiveTab}
          />
          <NavButton
            id="calculator"
            label="Tạo Lệnh & R:R"
            icon={<Calculator className="w-4 h-4" />}
            activeTab={activeTab}
            onClick={setActiveTab}
            badge={discipline.isBlocked ? 'Khóa' : undefined}
            badgeColor="bg-rose-500/20 text-rose-300 border-rose-500/30"
          />
          <NavButton
            id="journal"
            label="Nhật Ký Giao Dịch"
            icon={<BookOpen className="w-4 h-4" />}
            activeTab={activeTab}
            onClick={setActiveTab}
            badge={stats.openTrades > 0 ? `${stats.openTrades} mở` : undefined}
            badgeColor="bg-amber-500/20 text-amber-300 border-amber-500/30"
          />
          <NavButton
            id="rules"
            label="Quy Tắc Kế Hoạch"
            icon={<FileText className="w-4 h-4" />}
            activeTab={activeTab}
            onClick={setActiveTab}
          />
          <NavButton
            id="bingx"
            label="Kết Nối BingX"
            icon={<Zap className="w-4 h-4 text-cyan-400" />}
            activeTab={activeTab}
            onClick={setActiveTab}
            badge={bingxConfig?.isConnected ? (bingxConfig.env === 'live' ? 'Live' : 'VST') : undefined}
            badgeColor="bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
          />
          <NavButton
            id="settings"
            label="Cài Đặt & Backup"
            icon={<Settings className="w-4 h-4" />}
            activeTab={activeTab}
            onClick={setActiveTab}
          />
        </nav>
      </div>
    </header>
  );
};

interface NavButtonProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  activeTab: string;
  onClick: (id: string) => void;
  badge?: string;
  badgeColor?: string;
}

const NavButton: React.FC<NavButtonProps> = ({
  id,
  label,
  icon,
  activeTab,
  onClick,
  badge,
  badgeColor = 'bg-slate-700 text-slate-300',
}) => {
  const isActive = activeTab === id;

  return (
    <button
      onClick={() => onClick(id)}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
        isActive
          ? 'bg-emerald-600 text-white shadow-sm font-semibold'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge && (
        <span className={`text-[10px] px-1.5 py-0.2 rounded-full border font-medium ${badgeColor}`}>
          {badge}
        </span>
      )}
    </button>
  );
};
