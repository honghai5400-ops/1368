import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  ShieldCheck, 
  PlusCircle, 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  MinusCircle, 
  AlertCircle
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Trade, TradingPlanConfig, JournalSummaryStats } from '../types';
import { useBingXData } from '../contexts/BingXContext';

interface DashboardProps {
  stats: JournalSummaryStats;
  trades: Trade[];
  config: TradingPlanConfig;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stats,
  trades,
  config,
}) => {
  const navigate = useNavigate();
  const { balance, isConnected } = useBingXData();

  // Compute chart data for equity curve
  const chartData = React.useMemo(() => {
    let current = config.initialCapital;
    const sorted = [...trades].sort((a, b) => a.createdAt - b.createdAt);
    
    const points = [
      {
        index: 0,
        label: 'Khởi đầu',
        equity: current,
        pnl: 0,
      }
    ];

    sorted.forEach((t, idx) => {
      if (t.status !== 'Open') {
        current += t.pnl || 0;
        points.push({
          index: idx + 1,
          label: `#${t.stt} ${t.coin}`,
          equity: Math.round(current * 100) / 100,
          pnl: Math.round((t.pnl || 0) * 100) / 100,
        });
      }
    });

    return points;
  }, [trades, config.initialCapital]);

  // Target cycle progress calculation (e.g. 5 USDT target profit per cycle)
  const targetProfit = config.targetProfitUSDT;
  const cycleProgress = Math.min(100, Math.max(0, (stats.netProfit / targetProfit) * 100));

  return (
    <div className="space-y-6">
      {/* Target Progress Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/80 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Mục Tiêu Chu Kỳ Giao Dịch</h2>
              <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold px-2.5 py-0.5 rounded-full">
                {config.targetProfitPct}% / Chu kỳ ({config.targetProfitUSDT} USDT)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Vốn ban đầu: <strong className="text-slate-200">{config.initialCapital} USDT</strong> • Vốn mục tiêu: <strong className="text-emerald-400">{config.initialCapital + config.targetProfitUSDT} USDT</strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/calculator')}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Thêm Lệnh Mới</span>
            </button>
            <button
              onClick={() => navigate('/journal')}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2 rounded-xl border border-slate-700 transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Xem Nhật Ký</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5 pt-2 border-t border-slate-800">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-400">Tiến độ lợi nhuận chu kỳ:</span>
            <span className={stats.netProfit >= targetProfit ? 'text-emerald-400 font-bold' : 'text-slate-200'}>
              {stats.netProfit.toFixed(2)} / {targetProfit} USDT ({cycleProgress.toFixed(1)}%)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                stats.netProfit >= targetProfit
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-md shadow-emerald-500/50'
                  : stats.netProfit > 0
                  ? 'bg-emerald-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.max(2, cycleProgress)}%` }}
            />
          </div>
          {stats.netProfit >= targetProfit && (
            <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Chúc mừng! Bạn đã hoàn thành xuất sắc mục tiêu {config.targetProfitPct}% lợi nhuận chu kỳ! Có thể rút lãi hoặc bắt đầu chu kỳ mới.</span>
            </div>
          )}
        </div>
      </div>

      {/* Primary Indicator Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Vốn Hiện Tại */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Vốn Cuối Kỳ</span>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">Ban đầu: {stats.initialCapital}u</span>
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {stats.finalCapital.toFixed(2)} <span className="text-xs font-normal text-slate-400">USDT</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold mt-2">
            <span className={stats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {stats.netProfit >= 0 ? '+' : ''}{stats.netProfit.toFixed(2)} USDT
            </span>
            <span className="text-slate-500">•</span>
            <span className={stats.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {stats.roiPct >= 0 ? '+' : ''}{stats.roiPct.toFixed(1)}% ROI
            </span>
          </div>
        </div>

        {/* Live BingX Balance Card (New) */}
        {isConnected && (
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-cyan-900/50 rounded-2xl p-4 shadow-md flex flex-col justify-between relative group">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span>Số dư Hợp đồng (Futures)</span>
              <span className="flex h-2 w-2 relative cursor-help">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
            </div>
            
            {/* Tooltip */}
            <div className="absolute top-10 right-4 w-48 bg-slate-800 text-[10px] text-slate-300 p-2 rounded-lg shadow-xl border border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              Đây là số dư trong tài khoản Hợp đồng Vĩnh viễn (Perpetual Futures) dùng để giao dịch, không bao gồm Tài khoản Quỹ hay Spot.
            </div>

            <div className="text-2xl font-bold text-white tracking-tight">
              {balance.balance.toFixed(2)} <span className="text-xs font-normal text-slate-400">USDT</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold mt-2">
              <span className="text-slate-400">Available:</span>
              <span className="text-emerald-400">{balance.availableMargin.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Card 2: Lợi Nhuận Ròng */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Lợi Nhuận Ròng</span>
            {stats.netProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div className={`text-2xl font-bold tracking-tight ${stats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stats.netProfit >= 0 ? '+' : ''}{stats.netProfit.toFixed(2)} <span className="text-xs font-normal text-slate-400">USDT</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
            <span>Thắng: <strong className="text-emerald-400">+{stats.totalProfit.toFixed(1)}u</strong></span>
            <span>•</span>
            <span>Thua: <strong className="text-rose-400">-{stats.totalLoss.toFixed(1)}u</strong></span>
          </div>
        </div>

        {/* Card 3: Tỷ Lệ Thắng (Win Rate) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Tỷ Lệ Thắng (Win Rate)</span>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">Tổng: {stats.totalTrades} lệnh</span>
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {stats.winRate.toFixed(1)}<span className="text-sm font-normal text-slate-400">%</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mt-2">
            <span className="flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> {stats.wins} Win
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-rose-400">
              <XCircle className="w-3.5 h-3.5" /> {stats.losses} Loss
            </span>
            {stats.breakevens > 0 && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <MinusCircle className="w-3.5 h-3.5" /> {stats.breakevens} Hòa
                </span>
              </>
            )}
          </div>
        </div>

        {/* Card 4: Quản Lý Rủi Ro Kỷ Luật */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Giới Hạn Kỷ Luật</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Ký quỹ tối đa/lệnh:</span>
              <span className="font-semibold text-slate-200">{config.maxMarginPerTrade} USDT</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Mức lỗ tối đa/ngày:</span>
              <span className="font-semibold text-rose-400">{config.maxDailyLossUSDT} USDT</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Tỷ lệ Risk/Reward:</span>
              <span className="font-semibold text-emerald-400">Tối thiểu 1:{config.minRiskReward}</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-1">
            Thua {config.maxConsecutiveLosses} lệnh liên tiếp = <strong className="text-amber-300">Dừng giao dịch</strong>
          </div>
        </div>
      </div>

      {/* Equity Chart & Summary Table Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Equity Curve Chart (2 cols on LG) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-white text-base">Biểu Đồ Tăng Trưởng Tài Khoản (Equity Curve)</h3>
              <p className="text-xs text-slate-400">Theo dõi biến động vốn theo từng lệnh đã thực hiện</p>
            </div>
            <span className="text-xs text-slate-400 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
              Vốn ban đầu: {config.initialCapital} USDT
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc' }}
                  formatter={(value: any) => [`${value} USDT`, 'Vốn tài khoản']}
                  labelStyle={{ color: '#38bdf8', fontWeight: 'bold' }}
                />
                <Area
                  type="monotone"
                  dataKey="equity"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#equityGradient)"
                  activeDot={{ r: 6, fill: '#34d399', stroke: '#064e3b', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Section 9 Table: Bảng Tổng Kết Giao Dịch */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>Bảng Tổng Kết Giao Dịch</span>
              </h3>
              <span className="text-[11px] text-slate-400">Mục 9 Kế hoạch</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-left">
                    <th className="py-2 px-2 font-medium">Chỉ tiêu</th>
                    <th className="py-2 px-2 font-medium text-right">Kết quả</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Vốn đầu kỳ</td>
                    <td className="py-2 px-2 font-bold text-right text-slate-200">{stats.initialCapital} USDT</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Tổng số lệnh</td>
                    <td className="py-2 px-2 font-semibold text-right">{stats.totalTrades} lệnh</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Số lệnh thắng</td>
                    <td className="py-2 px-2 font-semibold text-right text-emerald-400">{stats.wins}</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Số lệnh thua</td>
                    <td className="py-2 px-2 font-semibold text-right text-rose-400">{stats.losses}</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Tỷ lệ thắng</td>
                    <td className="py-2 px-2 font-bold text-right text-emerald-400">{stats.winRate}%</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Tổng lợi nhuận</td>
                    <td className="py-2 px-2 font-semibold text-right text-emerald-400">+{stats.totalProfit.toFixed(2)} USDT</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Tổng thua lỗ</td>
                    <td className="py-2 px-2 font-semibold text-right text-rose-400">-{stats.totalLoss.toFixed(2)} USDT</td>
                  </tr>
                  <tr className="bg-slate-800/40">
                    <td className="py-2.5 px-2 font-bold text-white">Lợi nhuận ròng</td>
                    <td className={`py-2.5 px-2 font-bold text-right ${stats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {stats.netProfit >= 0 ? '+' : ''}{stats.netProfit.toFixed(2)} USDT
                    </td>
                  </tr>
                  <tr className="bg-slate-800/70">
                    <td className="py-2.5 px-2 font-bold text-white">Vốn cuối kỳ</td>
                    <td className="py-2.5 px-2 font-bold text-right text-white text-sm">
                      {stats.finalCapital.toFixed(2)} USDT
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 text-slate-400">Tỷ suất lợi nhuận (ROI)</td>
                    <td className={`py-2 px-2 font-bold text-right ${stats.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {stats.roiPct >= 0 ? '+' : ''}{stats.roiPct}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 mt-4 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>Công thức chuẩn: Tỷ lệ thắng = Win / Tổng * 100%. Vốn cuối = Vốn đầu + Lợi nhuận ròng.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
