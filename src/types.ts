export type TradeType = 'Long' | 'Short';
export type TradeStatus = 'Win' | 'Loss' | 'Breakeven' | 'Open';

export interface Trade {
  id: string;
  stt: number;
  date: string; // YYYY-MM-DD or DD/MM/YYYY
  time: string; // HH:mm
  coin: string;
  type: TradeType;
  margin: number; // USDT
  entry: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice?: number;
  pnl?: number; // USDT
  status: TradeStatus;
  reason: string;
  mistakes?: string;
  lessons?: string;
  createdAt: number;
}

export interface TradingPlanConfig {
  initialCapital: number; // 100 USDT
  targetProfitPct: number; // 5%
  targetProfitUSDT: number; // 5 USDT
  maxMarginPerTrade: number; // 5 USDT
  maxConcurrentTrades: number; // 2
  maxDailyLossUSDT: number; // 3-5 USDT (5)
  maxDailyTrades: number; // 5
  maxConsecutiveLosses: number; // 2
  minRiskReward: number; // 1:2 -> 2
  morningSessionStart: string; // '09:00'
  morningSessionEnd: string; // '11:00'
  afternoonSessionStart: string; // '14:00'
  afternoonSessionEnd: string; // '16:00'
  stopTradingTime: string; // '16:00'
  mandatoryCloseTime: string; // '19:00'
}

export interface DisciplineCheckState {
  trend15mClear: boolean;
  signal5mConfirmed: boolean;
  entry1mValid: boolean;
  srZoneValid: boolean;
  notChasingPumpDump: boolean;
  noFOMO: boolean;
  slTpDefined: boolean;
  calmState: boolean;
}

export interface JournalSummaryStats {
  initialCapital: number;
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  openTrades: number;
  winRate: number; // %
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  finalCapital: number;
  roiPct: number;
}

export type BingXEnv = 'vst' | 'live';

export interface BingXConfig {
  apiKey: string;
  apiSecret: string;
  env: BingXEnv;
  isConnected: boolean;
  lastSyncTime?: string;
  autoSyncBalance?: boolean;
}

export interface BingXAccountBalance {
  balance: number;
  availableMargin: number;
  usedMargin: number;
  unrealizedProfit: number;
  currency: string;
}

export interface BingXPosition {
  symbol: string;
  positionSide: 'LONG' | 'SHORT' | 'BOTH';
  positionAmt: number;
  entryPrice: number;
  markPrice: number;
  unrealizedProfit: number;
  leverage: number;
  margin: number;
  liquidationPrice?: number;
}

export interface BingXOrder {
  orderId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  positionSide: 'LONG' | 'SHORT';
  price: number;
  avgPrice: number;
  executedQty: number;
  profit?: number;
  status: string;
  time: number;
}

export interface BingXTicker {
  symbol: string;
  lastPrice: number;
  highPrice: number;
  lowPrice: number;
  priceChangePercent: number;
  volume: number;
}

