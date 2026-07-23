import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { BingXConfig } from '../types';

export interface TickerData {
  symbol: string;
  lastPrice: number;
  highPrice: number;
  lowPrice: number;
  priceChangePercent: number;
  volume: number;
}

export interface PositionData {
  symbol: string;
  fullSymbol: string;
  positionSide: string;
  positionAmt: number;
  entryPrice: number;
  markPrice: number;
  unrealizedProfit: number;
  leverage: number;
  margin: number;
  liquidationPrice: number;
}

export function useBingXWorker(config: BingXConfig) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [tickers, setTickers] = useState<TickerData[]>([]);
  const [balance, setBalance] = useState({ balance: 0, availableMargin: 0, usedMargin: 0, unrealizedProfit: 0 });
  const [positions, setPositions] = useState<PositionData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Connect to backend socket
    const newSocket = io(window.location.origin);
    
    newSocket.on('connect', () => {
      setIsConnected(true);
      if (config.isConnected && config.apiKey && config.apiSecret) {
        newSocket.emit('start_bingx_worker', {
          apiKey: config.apiKey,
          apiSecret: config.apiSecret,
          env: config.env
        });
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('bingx_tickers', (data) => {
      if (data.tickers) setTickers(data.tickers);
    });

    newSocket.on('bingx_balance', (data) => {
      setBalance({
        balance: data.balance || 0,
        availableMargin: data.availableMargin || 0,
        usedMargin: data.usedMargin || 0,
        unrealizedProfit: data.unrealizedProfit || 0
      });
    });

    newSocket.on('bingx_positions', (data) => {
      if (data.positions) setPositions(data.positions);
    });

    newSocket.on('bingx_error', (data) => {
      setError(data.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [config.apiKey, config.apiSecret, config.env, config.isConnected]);

  return { tickers, balance, positions, isConnected, error };
}
