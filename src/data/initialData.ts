import { Trade, TradingPlanConfig } from '../types';

export const DEFAULT_PLAN_CONFIG: TradingPlanConfig = {
  initialCapital: 100,
  targetProfitPct: 5,
  targetProfitUSDT: 5,
  maxMarginPerTrade: 5,
  maxConcurrentTrades: 2,
  maxDailyLossUSDT: 5,
  maxDailyTrades: 5,
  maxConsecutiveLosses: 2,
  minRiskReward: 2, // 1:2
  morningSessionStart: '09:00',
  morningSessionEnd: '11:00',
  afternoonSessionStart: '14:00',
  afternoonSessionEnd: '16:00',
  stopTradingTime: '16:00',
  mandatoryCloseTime: '19:00',
};

export const INITIAL_TRADES: Trade[] = [
  {
    id: 'trade-sample-1',
    stt: 1,
    date: '23/07/2026',
    time: '08:30',
    coin: 'BTC',
    type: 'Short',
    margin: 5,
    entry: 65905.3,
    stopLoss: 66200.0,
    takeProfit: 65310.0,
    exitPrice: 65310.0,
    pnl: 10,
    status: 'Win',
    reason: 'Đúng xu hướng và có tín hiệu xác nhận',
    mistakes: 'Không',
    lessons: 'Tuân thủ đúng kỷ luật 15m/5m/1m giúp chốt lời chuẩn xác',
    createdAt: Date.now() - 3600000,
  },
];
