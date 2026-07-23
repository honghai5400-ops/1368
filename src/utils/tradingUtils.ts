import { Trade, TradingPlanConfig, JournalSummaryStats } from '../types';

export function calculateSummaryStats(trades: Trade[], initialCapital: number): JournalSummaryStats {
  let totalTrades = trades.length;
  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let openTrades = 0;
  let totalProfit = 0;
  let totalLoss = 0;

  trades.forEach((t) => {
    if (t.status === 'Open') {
      openTrades++;
    } else if (t.status === 'Win') {
      wins++;
      totalProfit += Math.max(0, t.pnl || 0);
    } else if (t.status === 'Loss') {
      losses++;
      totalLoss += Math.abs(Math.min(0, t.pnl || 0));
    } else if (t.status === 'Breakeven') {
      breakevens++;
      if ((t.pnl || 0) > 0) totalProfit += t.pnl || 0;
      else totalLoss += Math.abs(t.pnl || 0);
    }
  });

  const completedTrades = wins + losses + breakevens;
  const winRate = completedTrades > 0 ? (wins / completedTrades) * 100 : 0;
  const netProfit = totalProfit - totalLoss;
  const finalCapital = initialCapital + netProfit;
  const roiPct = initialCapital > 0 ? (netProfit / initialCapital) * 100 : 0;

  return {
    initialCapital,
    totalTrades,
    wins,
    losses,
    breakevens,
    openTrades,
    winRate: Math.round(winRate * 10) / 10,
    totalProfit: Math.round(totalProfit * 100) / 100,
    totalLoss: Math.round(totalLoss * 100) / 100,
    netProfit: Math.round(netProfit * 100) / 100,
    finalCapital: Math.round(finalCapital * 100) / 100,
    roiPct: Math.round(roiPct * 10) / 10,
  };
}

export interface RiskRewardCalc {
  riskUsdt: number;
  rewardUsdt: number;
  rrRatio: number; // e.g. 2.5 means 1:2.5
  isRrValid: boolean; // >= minRr
  estimatedPnlWin: number;
  estimatedPnlLoss: number;
  positionSizeCoin: number;
  positionValueUsdt: number;
}

export function calculateRiskReward(
  type: 'Long' | 'Short',
  entry: number,
  stopLoss: number,
  takeProfit: number,
  margin: number,
  minRr = 2
): RiskRewardCalc {
  if (!entry || !stopLoss || !takeProfit || entry <= 0 || stopLoss <= 0 || takeProfit <= 0 || margin <= 0) {
    return { riskUsdt: 0, rewardUsdt: 0, rrRatio: 0, isRrValid: false, estimatedPnlWin: 0, estimatedPnlLoss: 0, positionSizeCoin: 0, positionValueUsdt: 0 };
  }

  let priceRisk = 0;
  let priceReward = 0;

  if (type === 'Long') {
    priceRisk = entry - stopLoss;
    priceReward = takeProfit - entry;
  } else {
    priceRisk = stopLoss - entry;
    priceReward = entry - takeProfit;
  }

  if (priceRisk <= 0) {
    return { riskUsdt: 0, rewardUsdt: 0, rrRatio: 0, isRrValid: false, estimatedPnlWin: 0, estimatedPnlLoss: 0, positionSizeCoin: 0, positionValueUsdt: 0 };
  }

  const rrRatio = priceReward / priceRisk;

  // Calculate required position size to match the exactly risked margin
  const positionSizeCoin = margin / priceRisk;
  const positionValueUsdt = positionSizeCoin * entry;

  const riskUsdt = margin;
  const rewardUsdt = margin * rrRatio;

  return {
    riskUsdt: Math.round(riskUsdt * 100) / 100,
    rewardUsdt: Math.round(rewardUsdt * 100) / 100,
    rrRatio: Math.round(rrRatio * 100) / 100,
    isRrValid: rrRatio >= minRr,
    estimatedPnlWin: Math.round(rewardUsdt * 100) / 100,
    estimatedPnlLoss: -Math.round(riskUsdt * 100) / 100,
    positionSizeCoin: positionSizeCoin,
    positionValueUsdt: positionValueUsdt,
  };
}

export function getCurrentSessionStatus(config: TradingPlanConfig): {
  sessionName: string;
  status: 'morning' | 'afternoon' | 'off-hours' | 'close-time';
  description: string;
  badgeClass: string;
} {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const parseMins = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  const mStart = parseMins(config.morningSessionStart);
  const mEnd = parseMins(config.morningSessionEnd);
  const aStart = parseMins(config.afternoonSessionStart);
  const aEnd = parseMins(config.afternoonSessionEnd);
  const mandatoryClose = parseMins(config.mandatoryCloseTime);

  if (currentMinutes >= mStart && currentMinutes <= mEnd) {
    return {
      sessionName: 'Phiên Sáng (09:00 - 11:00)',
      status: 'morning',
      description: 'Trong khung giờ giao dịch hợp lệ. Giữ tập trung!',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }

  if (currentMinutes >= aStart && currentMinutes <= aEnd) {
    return {
      sessionName: 'Phiên Chiều (14:00 - 16:00)',
      status: 'afternoon',
      description: 'Trong khung giờ giao dịch hợp lệ. Giữ tập trung!',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }

  if (currentMinutes >= mandatoryClose) {
    return {
      sessionName: 'Hạn Đóng Toàn Bộ Lệnh (Sau 19:00)',
      status: 'close-time',
      description: 'Đã qua 19:00! Đã phải đóng hết toàn bộ lệnh, không giữ qua đêm.',
      badgeClass: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40',
    };
  }

  return {
    sessionName: 'Ngoại Giờ Giao Dịch',
    status: 'off-hours',
    description: 'Nghỉ ngơi, không mở lệnh mới để tránh giao dịch theo cảm xúc.',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  };
}

export function getTodayDisciplineStatus(trades: Trade[], config: TradingPlanConfig): {
  consecutiveLosses: number;
  todayLossUsdt: number;
  todayProfitUsdt: number;
  todayTradeCount: number;
  isBlocked: boolean;
  blockedReason?: string;
} {
  const todayStr = new Date().toLocaleDateString('vi-VN');

  // Filter trades for today or completed trades ordered by time
  const sorted = [...trades].sort((a, b) => b.createdAt - a.createdAt);

  let consecutiveLosses = 0;
  for (const t of sorted) {
    if (t.status === 'Open') continue;
    if (t.status === 'Loss') {
      consecutiveLosses++;
    } else {
      break;
    }
  }

  let todayLossUsdt = 0;
  let todayProfitUsdt = 0;
  let todayTradeCount = 0;

  trades.forEach((t) => {
    if (t.status !== 'Open') {
      todayTradeCount++;
      const pnl = t.pnl || 0;
      if (pnl < 0) todayLossUsdt += Math.abs(pnl);
      else todayProfitUsdt += pnl;
    }
  });

  let isBlocked = false;
  let blockedReason = '';

  if (consecutiveLosses >= config.maxConsecutiveLosses) {
    isBlocked = true;
    blockedReason = `Đã bị 2 lệnh thua liên tiếp trong phiên. Quy tắc yêu cầu DỪNG GIAO DỊCH!`;
  } else if (todayLossUsdt >= config.maxDailyLossUSDT) {
    isBlocked = true;
    blockedReason = `Đã chạm/vượt mức lỗ tối đa trong ngày (${todayLossUsdt.toFixed(1)} / ${config.maxDailyLossUSDT} USDT). Dừng giao dịch để bảo vệ vốn!`;
  } else if (todayTradeCount >= config.maxDailyTrades) {
    isBlocked = true;
    blockedReason = `Đã đạt giới hạn tối đa ${config.maxDailyTrades} lệnh trong ngày.`;
  }

  return {
    consecutiveLosses,
    todayLossUsdt: Math.round(todayLossUsdt * 100) / 100,
    todayProfitUsdt: Math.round(todayProfitUsdt * 100) / 100,
    todayTradeCount,
    isBlocked,
    blockedReason,
  };
}

export function formatCurrency(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`;
}

export function formatPrice(value: number): string {
  if (value >= 100) return value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  if (value >= 1) return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return value.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}
