import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { NewTradeCalculator } from './components/NewTradeCalculator';
import { TradingJournalTable } from './components/TradingJournalTable';
import { PlanRulesView } from './components/PlanRulesView';
import { SettingsModal } from './components/SettingsModal';
import { BingXIntegration } from './components/BingXIntegration';
import { DEFAULT_PLAN_CONFIG, INITIAL_TRADES } from './data/initialData';
import { calculateSummaryStats } from './utils/tradingUtils';
import { Trade, TradingPlanConfig, BingXConfig } from './types';

const TRADES_STORAGE_KEY = 'plantrade_trades_v2';
const CONFIG_STORAGE_KEY = 'plantrade_config_v2';
const BINGX_STORAGE_KEY = 'plantrade_bingx_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');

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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Header Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        trades={trades}
        config={config}
        stats={stats}
        currentTime={currentTime}
        bingxConfig={bingxConfig}
      />

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            stats={stats}
            trades={trades}
            config={config}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'calculator' && (
          <NewTradeCalculator
            config={config}
            trades={trades}
            onAddTrade={handleAddTrade}
            onNavigateJournal={() => setActiveTab('journal')}
          />
        )}

        {activeTab === 'journal' && (
          <TradingJournalTable
            trades={trades}
            onUpdateTrade={handleUpdateTrade}
            onDeleteTrade={handleDeleteTrade}
            onNavigateCalculator={() => setActiveTab('calculator')}
          />
        )}

        {activeTab === 'rules' && <PlanRulesView config={config} />}

        {activeTab === 'bingx' && (
          <BingXIntegration
            config={bingxConfig}
            onUpdateBingXConfig={setBingxConfig}
            planConfig={config}
            onUpdatePlanConfig={setConfig}
            trades={trades}
            onImportTrades={setTrades}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsModal
            config={config}
            onUpdateConfig={setConfig}
            trades={trades}
            onResetData={handleResetData}
            onImportData={handleImportData}
            bingxConfig={bingxConfig}
            onUpdateBingXConfig={setBingxConfig}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900/80 border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>PLAN TRADE Scalp 100 USDT</strong> • Kỷ luật kỷ nguyên mới
          </div>
          <div>
            Một ngày không có lệnh cũng là một ngày giao dịch thành công nếu thị trường không có cơ hội tốt.
          </div>
        </div>
      </footer>
    </div>
  );
}

