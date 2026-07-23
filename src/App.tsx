import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { NewTradeCalculator } from './components/NewTradeCalculator';
import { TradingJournalTable } from './components/TradingJournalTable';
import { PlanRulesView } from './components/PlanRulesView';
import { SettingsModal } from './components/SettingsModal';
import { BingXIntegration } from './components/BingXIntegration';
import { DEFAULT_PLAN_CONFIG, INITIAL_TRADES } from './data/initialData';
import { calculateSummaryStats } from './utils/tradingUtils';
import { Trade, TradingPlanConfig, BingXConfig } from './types';
import { BingXProvider } from './contexts/BingXContext';

const TRADES_STORAGE_KEY = 'plantrade_trades_v2';
const CONFIG_STORAGE_KEY = 'plantrade_config_v2';
const BINGX_STORAGE_KEY = 'plantrade_bingx_v1';

export default function App() {
  const navigate = useNavigate();

  // Load Config from LocalStorage
  const [config, setConfig] = useState<TradingPlanConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_PLAN_CONFIG;
    } catch {
      return DEFAULT_PLAN_CONFIG;
    }
  });

  // Load Trades from LocalStorage
  const [trades, setTrades] = useState<Trade[]>(() => {
    try {
      const saved = localStorage.getItem(TRADES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_TRADES;
    } catch {
      return INITIAL_TRADES;
    }
  });

  // Load BingX Config from LocalStorage
  const [bingxConfig, setBingxConfig] = useState<BingXConfig>(() => {
    try {
      const saved = localStorage.getItem(BINGX_STORAGE_KEY);
      return saved
        ? JSON.parse(saved)
        : { apiKey: '', apiSecret: '', env: 'vst', isConnected: false };
    } catch {
      return { apiKey: '', apiSecret: '', env: 'vst', isConnected: false };
    }
  });

  // Live Time clock
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(trades));
    } catch (e) {
      console.error('Lỗi khi lưu trades:', e);
    }
  }, [trades]);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch (e) {
      console.error('Lỗi khi lưu config:', e);
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(BINGX_STORAGE_KEY, JSON.stringify(bingxConfig));
    } catch (e) {
      console.error('Lỗi khi lưu bingxConfig:', e);
    }
  }, [bingxConfig]);

  // Derived Stats
  const stats = calculateSummaryStats(trades, config.initialCapital);

  // Trade Handlers
  const handleAddTrade = (newTradeData: Omit<Trade, 'id' | 'stt' | 'createdAt'>) => {
    const nextStt = trades.length > 0 ? Math.max(...trades.map((t) => t.stt)) + 1 : 1;
    const newTrade: Trade = {
      ...newTradeData,
      id: `trade-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      stt: nextStt,
      createdAt: Date.now(),
    };
    setTrades([newTrade, ...trades]);
  };

  const handleUpdateTrade = (updated: Trade) => {
    setTrades(trades.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleDeleteTrade = (id: string) => {
    setTrades(trades.filter((t) => t.id !== id));
  };

  const handleResetData = () => {
    setTrades(INITIAL_TRADES);
    setConfig(DEFAULT_PLAN_CONFIG);
  };

  const handleImportData = (importedTrades: Trade[]) => {
    setTrades(importedTrades);
  };

  return (
    <BingXProvider config={bingxConfig}>
      <Routes>
        <Route element={<Layout trades={trades} config={config} stats={stats} currentTime={currentTime} bingxConfig={bingxConfig} />}>
          <Route path="/" element={<Dashboard stats={stats} trades={trades} config={config} />} />
          <Route path="/calculator" element={<NewTradeCalculator config={config} trades={trades} onAddTrade={handleAddTrade} onNavigateJournal={() => navigate('/journal')} />} />
          <Route path="/journal" element={<TradingJournalTable trades={trades} onUpdateTrade={handleUpdateTrade} onDeleteTrade={handleDeleteTrade} onNavigateCalculator={() => navigate('/calculator')} bingxConfig={bingxConfig} onImportTrades={setTrades} planConfig={config} />} />
          <Route path="/rules" element={<PlanRulesView config={config} />} />
          <Route path="/bingx" element={<BingXIntegration config={bingxConfig} onUpdateBingXConfig={setBingxConfig} planConfig={config} onUpdatePlanConfig={setConfig} trades={trades} onImportTrades={setTrades} />} />
          <Route path="/settings" element={<SettingsModal config={config} onUpdateConfig={setConfig} trades={trades} onResetData={handleResetData} onImportData={handleImportData} bingxConfig={bingxConfig} onUpdateBingXConfig={setBingxConfig} />} />
        </Route>
      </Routes>
    </BingXProvider>
  );
}

