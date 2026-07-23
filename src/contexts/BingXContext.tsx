import React, { createContext, useContext } from 'react';
import { useBingXWorker, TickerData, PositionData } from '../hooks/useBingXWorker';
import { BingXConfig } from '../types';

interface BingXContextType {
  tickers: TickerData[];
  balance: { balance: number; availableMargin: number; usedMargin: number; unrealizedProfit: number };
  positions: PositionData[];
  isConnected: boolean;
  error: string | null;
}

const BingXContext = createContext<BingXContextType | null>(null);

export const BingXProvider: React.FC<{ config: BingXConfig; children: React.ReactNode }> = ({ config, children }) => {
  const workerData = useBingXWorker(config);
  return (
    <BingXContext.Provider value={workerData}>
      {children}
    </BingXContext.Provider>
  );
};

export const useBingXData = () => {
  const ctx = useContext(BingXContext);
  if (!ctx) throw new Error("useBingXData must be used within BingXProvider");
  return ctx;
};
