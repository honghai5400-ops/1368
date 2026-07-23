import React, { useState, useEffect } from 'react';
import { 
  Key, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  Zap, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  TrendingUp, 
  Wallet, 
  Layers, 
  Activity, 
  Download, 
  AlertCircle,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { 
  BingXConfig, 
  BingXAccountBalance, 
  BingXPosition, 
  BingXTicker, 
  Trade, 
  TradingPlanConfig 
} from '../types';
import { useBingXData } from '../contexts/BingXContext';

interface BingXIntegrationProps {
  config: BingXConfig;
  onUpdateBingXConfig: (newConfig: BingXConfig) => void;
  planConfig: TradingPlanConfig;
  onUpdatePlanConfig: (newPlanConfig: TradingPlanConfig) => void;
  trades: Trade[];
  onImportTrades: (importedTrades: Trade[]) => void;
}

export const BingXIntegration: React.FC<BingXIntegrationProps> = ({
  config,
  onUpdateBingXConfig,
  planConfig,
  onUpdatePlanConfig,
  trades,
  onImportTrades,
}) => {
  const [apiKey, setApiKey] = useState(config.apiKey || '');
  const [apiSecret, setApiSecret] = useState(config.apiSecret || '');
  const [env, setEnv] = useState<'vst' | 'live'>(config.env || 'vst');
  const [showSecret, setShowSecret] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const { tickers, balance, positions, isConnected: socketConnected, error: socketError } = useBingXData();
  const [loadingData, setLoadingData] = useState(false);
  const [syncingOrders, setSyncingOrders] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [justSavedLocal, setJustSavedLocal] = useState(false);

  // Sync state if config changes externally (e.g., from SettingsModal)
  useEffect(() => {
    if (config.apiKey !== apiKey) setApiKey(config.apiKey || '');
    if (config.apiSecret !== apiSecret) setApiSecret(config.apiSecret || '');
    if (config.env !== env) setEnv(config.env || 'vst');
  }, [config.apiKey, config.apiSecret, config.env]);

  const handleSaveToLocalStorageOnly = () => {
    const updatedConfig: BingXConfig = {
      apiKey: apiKey.trim(),
      apiSecret: apiSecret.trim(),
      env,
      isConnected: apiKey.trim() !== '' && apiSecret.trim() !== '',
      lastSyncTime: new Date().toLocaleTimeString('vi-VN'),
    };
    onUpdateBingXConfig(updatedConfig);
    setJustSavedLocal(true);
    setTimeout(() => setJustSavedLocal(false), 2500);
  };

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim() || !apiSecret.trim()) {
      setTestResult({
        success: false,
        message: 'Vui lòng điền cả API Key và API Secret.',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/bingx/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, apiSecret, env }),
      });

      const data = await res.json();

      if (data.success) {
        setTestResult({
          success: true,
          message: data.message || 'Kết nối thành công!',
        });
        const updatedConfig: BingXConfig = {
          apiKey,
          apiSecret,
          env,
          isConnected: true,
          lastSyncTime: new Date().toLocaleTimeString('vi-VN'),
        };
        onUpdateBingXConfig(updatedConfig);
      } else {
        setTestResult({
          success: false,
          message: data.error || data.msg || 'Không thể xác thực API Key với BingX.',
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Không thể kết nối đến máy chủ API BingX.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleDisconnect = () => {
    onUpdateBingXConfig({
      apiKey: '',
      apiSecret: '',
      env: 'vst',
      isConnected: false,
    });
    setApiKey('');
    setApiSecret('');
    setTestResult(null);
  };

  const handleSyncCapitalToPlan = () => {
    if (balance && balance.balance > 0) {
      const roundedBal = Math.round(balance.balance * 100) / 100;
      onUpdatePlanConfig({
        ...planConfig,
        initialCapital: roundedBal,
        targetProfitUSDT: Math.round((roundedBal * planConfig.targetProfitPct) / 100 * 100) / 100,
      });
      alert(`Đã đồng bộ vốn từ BingX (${roundedBal} USDT) vào Kế Hoạch Trade!`);
    }
  };

  const handleSyncOrdersFromBingX = async (symbol: string = 'BTC-USDT') => {
    if (!config.isConnected) {
      alert('Vui lòng kết nối BingX API trước khi đồng bộ lệnh.');
      return;
    }

    setSyncingOrders(true);
    setSyncMsg(null);

    try {
      const res = await fetch('/api/bingx/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: config.apiKey,
          apiSecret: config.apiSecret,
          env: config.env,
          symbol,
        }),
      });

      const data = await res.json();

      if (data.error) {
        setSyncMsg(`Lỗi đồng bộ: ${data.error}`);
        return;
      }

      const bingxOrders = data.orders || [];
      if (bingxOrders.length === 0) {
        setSyncMsg(`Không tìm thấy lịch sử lệnh đã đóng cho cặp ${symbol} gần đây.`);
        return;
      }

      // Convert BingX filled orders to Trade objects
      let newTradesAdded = 0;
      const existingIds = new Set(trades.map((t) => t.id));

      const importedList: Trade[] = [...trades];
      let currentStt = trades.length > 0 ? Math.max(...trades.map((t) => t.stt)) : 0;

      bingxOrders.forEach((order: any) => {
        const tradeId = `bingx-${order.orderId}`;
        
        // We only want to sync closed trades into the journal.
        // A closing order will typically have a non-zero realized profit or specific side combinations.
        const isClosingOrder = 
          (order.positionSide === 'LONG' && order.side === 'SELL') || 
          (order.positionSide === 'SHORT' && order.side === 'BUY') ||
          (order.profit !== undefined && order.profit !== 0);

        if (!existingIds.has(tradeId) && order.status === 'FILLED' && isClosingOrder) {
          currentStt += 1;
          const orderDate = new Date(order.time || order.updateTime || Date.now());
          const dateStr = orderDate.toLocaleDateString('vi-VN');
          const timeStr = orderDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

          let pnl = parseFloat(order.profit || "0");
          const hasRealProfit = order.profit !== undefined;
          const executionPrice = parseFloat(order.avgPrice || order.price || "0");
          const coinSymbol = (order.symbol || 'BTC').replace('-USDT', '');
          const side = order.positionSide === 'SHORT' ? 'Short' : 'Long';
          
          // Try to find an existing Open trade in the journal to close it automatically
          const existingOpenIndex = importedList.findIndex(t => t.status === 'Open' && t.coin === coinSymbol && t.type === side);
          
          // If API didn't return profit, and we have an existing open trade, we can estimate PnL
          if (!hasRealProfit && existingOpenIndex >= 0) {
              const openTrade = importedList[existingOpenIndex];
              if (openTrade.entry > 0 && openTrade.stopLoss > 0) {
                  if (openTrade.type === 'Long') {
                      const priceRisk = openTrade.entry - openTrade.stopLoss;
                      const ratio = priceRisk !== 0 ? (executionPrice - openTrade.entry) / priceRisk : 0;
                      pnl = openTrade.margin * ratio;
                  } else {
                      const priceRisk = openTrade.stopLoss - openTrade.entry;
                      const ratio = priceRisk !== 0 ? (openTrade.entry - executionPrice) / priceRisk : 0;
                      pnl = openTrade.margin * ratio;
                  }
                  pnl = Math.round(pnl * 100) / 100;
              }
          }

          let status: 'Win' | 'Loss' | 'Breakeven' = 'Breakeven';
          if (pnl > 0.05) status = 'Win';
          else if (pnl < -0.05) status = 'Loss';

          if (existingOpenIndex >= 0) {
            importedList[existingOpenIndex] = {
              ...importedList[existingOpenIndex],
              exitPrice: executionPrice,
              pnl,
              status,
              reason: importedList[existingOpenIndex].reason + ' (Đã đóng tự động từ BingX)'
            };
            newTradesAdded += 1;
          } else if (!existingIds.has(tradeId)) {
            currentStt += 1;
            const newTrade: Trade = {
              id: tradeId,
              stt: currentStt,
              date: dateStr,
              time: timeStr,
              coin: coinSymbol,
              type: side,
              margin: planConfig.maxMarginPerTrade || 5, 
              entry: executionPrice, // Cannot fetch original entry from order history easily, needs manual edit
              stopLoss: 0, // Should be manually filled
              takeProfit: 0, // Should be manually filled
              exitPrice: executionPrice,
              pnl,
              status,
              reason: `Đồng bộ lệnh đóng từ BingX - Cần cập nhật Entry`,
              createdAt: order.time || order.updateTime || Date.now(),
            };

            importedList.unshift(newTrade);
            newTradesAdded += 1;
          }
        }
      });

      if (newTradesAdded > 0) {
        onImportTrades(importedList);
        setSyncMsg(`Đã nhập thành công ${newTradesAdded} lệnh mới từ BingX vào Nhật Ký!`);
      } else {
        setSyncMsg('Các lệnh từ BingX đã tồn tại trong Nhật Ký (Không có lệnh mới).');
      }
    } catch (err: any) {
      setSyncMsg(`Lỗi kết nối: ${err.message}`);
    } finally {
      setSyncingOrders(false);
    }
  };

  const handleSyncSinglePosition = (pos: BingXPosition) => {
    const importedList = [...trades];
    let currentStt = trades.length > 0 ? Math.max(...trades.map((t) => t.stt)) : 0;
    const coinSymbol = pos.symbol.replace('-USDT', '');
    const side = pos.positionSide === 'SHORT' ? 'Short' : 'Long';
    const tradeId = `bingx-live-${coinSymbol}-${side}`;
    
    const existingIndex = importedList.findIndex(t => (t.id === tradeId) || (t.status === 'Open' && t.coin === coinSymbol && t.type === side));

    if (existingIndex >= 0) {
      importedList[existingIndex] = {
        ...importedList[existingIndex],
        entry: pos.entryPrice,
      };
      setSyncMsg(`Đã cập nhật Entry cho vị thế ${side} ${coinSymbol}`);
    } else {
      currentStt++;
      const newTrade: Trade = {
        id: tradeId,
        stt: currentStt,
        date: new Date().toLocaleDateString('vi-VN'),
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        coin: coinSymbol,
        type: side,
        margin: planConfig.maxMarginPerTrade || 5,
        entry: pos.entryPrice,
        stopLoss: 0,
        takeProfit: 0,
        status: 'Open',
        reason: 'Đồng bộ Vị thế Live từ BingX',
        createdAt: Date.now(),
      };
      importedList.unshift(newTrade);
      setSyncMsg(`Đã thêm vị thế ${side} ${coinSymbol} vào Sổ Nhật Ký`);
    }
    
    onImportTrades(importedList);
    // Clear message after 3 seconds
    setTimeout(() => setSyncMsg(null), 3000);
  };

  const handleSyncOpenPositions = () => {
    if (positions.length === 0) {
      setSyncMsg('Không có vị thế nào đang mở trên BingX để đồng bộ.');
      return;
    }

    const importedList = [...trades];
    let newPositionsAdded = 0;
    let updatedPositions = 0;
    let currentStt = trades.length > 0 ? Math.max(...trades.map((t) => t.stt)) : 0;

    positions.forEach((pos) => {
      const coinSymbol = pos.symbol.replace('-USDT', '');
      const side = pos.positionSide === 'SHORT' ? 'Short' : 'Long';
      const tradeId = `bingx-live-${coinSymbol}-${side}`;
      
      const existingIndex = importedList.findIndex(t => (t.id === tradeId) || (t.status === 'Open' && t.coin === coinSymbol && t.type === side));

      if (existingIndex >= 0) {
        // Update existing open position - DO NOT overwrite user's margin/SL/TP
        importedList[existingIndex] = {
          ...importedList[existingIndex],
          entry: pos.entryPrice,
        };
        updatedPositions++;
      } else {
        // Add new open position
        currentStt++;
        const newTrade: Trade = {
          id: tradeId,
          stt: currentStt,
          date: new Date().toLocaleDateString('vi-VN'),
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          coin: coinSymbol,
          type: side,
          margin: planConfig.maxMarginPerTrade || 5,
          entry: pos.entryPrice,
          stopLoss: 0,
          takeProfit: 0,
          status: 'Open',
          reason: 'Đồng bộ Vị thế Live từ BingX',
          createdAt: Date.now(),
        };
        importedList.unshift(newTrade);
        newPositionsAdded++;
      }
    });

    if (newPositionsAdded > 0 || updatedPositions > 0) {
      onImportTrades(importedList);
      setSyncMsg(`Đã thêm ${newPositionsAdded} và cập nhật ${updatedPositions} vị thế mở vào Nhật Ký!`);
    } else {
      setSyncMsg('Tất cả vị thế mở đã có trong Nhật Ký.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Title Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 flex items-center justify-center text-white font-bold shadow-md shadow-cyan-900/30">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">Kết Nối BingX API</h2>
              {config.isConnected ? (
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Đã Kết Nối ({config.env === 'live' ? 'Real Live' : 'VST Demo'})
                </span>
              ) : (
                <span className="bg-slate-800 text-slate-400 border border-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" />
                  Chưa Kết Nối
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Kết nối trực tiếp tài khoản BingX Perpetual Futures (hoặc VST Demo) để xem số dư, vị thế live & tự động đồng bộ lệnh.
            </p>
          </div>
        </div>

        {config.isConnected && (
          <div className="flex items-center gap-2">
            {/* realtime updates don't need manual refresh, removed refresh btn */}
            <button
              onClick={handleDisconnect}
              className="px-3 py-2 bg-rose-950/60 hover:bg-rose-900 text-xs font-medium text-rose-300 border border-rose-800/50 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Ngắt kết nối</span>
            </button>
          </div>
        )}
      </div>

      {/* Live Market Tickers Header Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-cyan-400" />
            Giá Live Thị Trường (BingX Futures)
          </span>
          <a
            href="https://bingx.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1"
          >
            Mở BingX Exchange <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {tickers.map((t) => (
            <div
              key={t.symbol}
              className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between"
            >
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-white">{t.symbol}/USDT</span>
                <span
                  className={`font-semibold text-[10px] px-1.5 py-0.2 rounded ${
                    t.priceChangePercent >= 0
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-rose-500/10 text-rose-400'
                  }`}
                >
                  {t.priceChangePercent >= 0 ? '+' : ''}
                  {t.priceChangePercent.toFixed(2)}%
                </span>
              </div>
              <div className="text-sm font-mono font-bold text-slate-100 mt-1">
                ${t.lastPrice.toLocaleString('en-US', { minimumFractionDigits: 1 })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: API Configuration Form */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2 mb-4 flex items-center gap-2">
              <Key className="w-4 h-4 text-cyan-400" />
              Cấu Hình BingX API Key
            </h3>

            <form onSubmit={handleTestConnection} className="space-y-4 text-xs">
              {/* Environment Choice */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-medium">Môi Trường Tài Khoản</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEnv('vst')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      env === 'vst'
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>VST Demo (Tiền Giả)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnv('live')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      env === 'live'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>Real Live Account</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  * Chế độ VST Demo cho phép thử nghiệm an toàn với tài khoản VST demo của BingX.
                </p>
              </div>

              {/* API Key Input */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">BingX API Key</label>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Nhập API Key từ BingX Center..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              {/* API Secret Input */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">BingX API Secret</label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                    placeholder="Nhập API Secret..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Security Note */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-cyan-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Bảo mật tuyệt đối:</span>
                </div>
                <p>
                  API Key được gửi mã hóa qua server proxy backend bảo mật. Khuyên dùng API Key chỉ có quyền <strong>Read-Only (Đọc vị thế & số dư)</strong>.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={testing}
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl shadow transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {testing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang kiểm tra kết nối...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>{config.isConnected ? 'Cập Nhật & Kết Nối Lại' : 'Kiểm Tra & Kết Nối BingX'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveToLocalStorageOnly}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {justSavedLocal ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">Đã Lưu API Key Vào LocalStorage!</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      <span>Lưu API Key Vào LocalStorage</span>
                    </>
                  )}
                </button>
              </div>

              {/* Feedback Alert */}
              {testResult && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    testResult.success
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">{testResult.success ? 'Thành công!' : 'Thất bại!'}</p>
                    <p className="mt-0.5 text-[11px]">{testResult.message}</p>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right Column: Account Stats, Positions & Sync */}
        <div className="lg:col-span-7 space-y-4">
          {/* Account Balance Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                Số Dư Tài Khoản BingX ({env === 'live' ? 'Live Futures' : 'VST Demo'})
              </h3>
              {balance && (
                <button
                  onClick={handleSyncCapitalToPlan}
                  className="text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-xl font-semibold transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span>Cập Nhật Vào Kế Hoạch ({balance.balance.toFixed(2)}u)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {balance ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Tổng Số Dư</span>
                  <span className="text-lg font-mono font-bold text-white">
                    {balance.balance.toFixed(2)} USDT
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Margin Khả Dụng</span>
                  <span className="text-lg font-mono font-bold text-emerald-400">
                    {balance.availableMargin.toFixed(2)} USDT
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Margin Đã Dùng</span>
                  <span className="text-lg font-mono font-bold text-amber-400">
                    {balance.usedMargin.toFixed(2)} USDT
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">PnL Chưa Thực Hiện</span>
                  <span
                    className={`text-lg font-mono font-bold ${
                      balance.unrealizedProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {balance.unrealizedProfit >= 0 ? '+' : ''}
                    {balance.unrealizedProfit.toFixed(2)} USDT
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500 text-xs bg-slate-950/50 rounded-xl border border-dashed border-slate-800">
                Chưa có dữ liệu số dư. Vui lòng nhập API Key & Secret rồi nhấn "Kiểm Tra & Kết Nối".
              </div>
            )}
          </div>

          {/* Active Open Positions Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-3 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Vị Thế Đang Mở Live (BingX)
              </span>
              <span className="text-xs text-slate-400 font-normal">
                {positions.length} vị thế active
              </span>
            </h3>

            {positions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase">
                      <th className="py-2 px-3">Coin</th>
                      <th className="py-2 px-3">Phe</th>
                      <th className="py-2 px-3">Đòn Bẩy</th>
                      <th className="py-2 px-3">Ký Quỹ / Khối Lượng</th>
                      <th className="py-2 px-3">Giá Vào (Entry)</th>
                      <th className="py-2 px-3">Giá Hiện Tại</th>
                      <th className="py-2 px-3 text-right">PnL Chưa Thực Hiện</th>
                      <th className="py-2 px-3 text-center">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {positions.map((pos, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-bold text-white">{pos.symbol}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pos.positionSide === 'LONG'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {pos.positionSide}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-300 font-semibold">{pos.leverage}x</td>
                        <td className="py-2.5 px-3 text-slate-200">
                          {pos.margin > 0 ? `${pos.margin.toFixed(2)} USDT` : `${pos.positionAmt} ${pos.symbol}`}
                        </td>
                        <td className="py-2.5 px-3 text-slate-200">${pos.entryPrice.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-slate-200">${pos.markPrice.toLocaleString()}</td>
                        <td className={`py-2.5 px-3 text-right font-bold ${pos.unrealizedProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {pos.unrealizedProfit >= 0 ? '+' : ''}{pos.unrealizedProfit.toFixed(2)} USDT
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => handleSyncSinglePosition(pos)}
                            className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 px-2 py-1 rounded shadow cursor-pointer text-[10px] font-bold"
                          >
                            Thêm vào Sổ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 text-center text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60">
                Hiện không có vị thế nào đang mở trên tài khoản BingX.
              </div>
            )}
          </div>

          {/* Auto Sync BingX Orders into Journal */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-3">
            <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400" />
                Đồng Bộ Lệnh Từ BingX Vào Nhật Ký
              </span>
            </h3>

            <p className="text-xs text-slate-400">
              Tự động nạp danh sách lệnh đã đóng gần nhất từ BingX Perpetual Futures và chuyển thành bản ghi trong Nhật Ký Giao Dịch của bạn.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={handleSyncOpenPositions}
                disabled={positions.length === 0}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-2"
              >
                <Layers className="w-4 h-4" />
                <span>Đồng Bộ {positions.length} Vị Thế Đang Mở</span>
              </button>

              <button
                onClick={() => handleSyncOrdersFromBingX('BTC-USDT')}
                disabled={syncingOrders || !config.isConnected}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-2"
              >
                {syncingOrders ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Lấy Lịch sử Lệnh BTC</span>
              </button>

              <button
                onClick={() => handleSyncOrdersFromBingX('SOL-USDT')}
                disabled={syncingOrders || !config.isConnected}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-slate-200 font-bold rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-2"
              >
                <span>Lấy Lịch sử Lệnh SOL</span>
              </button>

              <button
                onClick={() => handleSyncOrdersFromBingX('ETH-USDT')}
                disabled={syncingOrders || !config.isConnected}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-slate-200 font-bold rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-2"
              >
                <span>Lấy Lịch sử Lệnh ETH</span>
              </button>
            </div>

            {syncMsg && (
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-medium text-cyan-300">
                {syncMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
