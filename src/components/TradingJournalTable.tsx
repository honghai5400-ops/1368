import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Filter, 
  PlusCircle, 
  CheckCircle2, 
  XCircle, 
  MinusCircle, 
  Clock, 
  Trash2, 
  Edit, 
  X,
  Check,
  RefreshCw
} from 'lucide-react';
import { Trade, TradeStatus, BingXConfig, TradingPlanConfig } from '../types';
import { formatPrice } from '../utils/tradingUtils';

interface TradingJournalTableProps {
  trades: Trade[];
  onUpdateTrade: (trade: Trade) => void;
  onDeleteTrade: (id: string) => void;
  onNavigateCalculator: () => void;
  bingxConfig?: BingXConfig;
  onImportTrades?: (trades: Trade[]) => void;
  planConfig?: TradingPlanConfig;
}

export const TradingJournalTable: React.FC<TradingJournalTableProps> = ({
  trades,
  onUpdateTrade,
  onDeleteTrade,
  onNavigateCalculator,
  bingxConfig,
  onImportTrades,
  planConfig,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal State for Closing Open Position
  const [closingTrade, setClosingTrade] = useState<Trade | null>(null);
  const [closeExitPrice, setCloseExitPrice] = useState<number | ''>('');
  const [closePnl, setClosePnl] = useState<number | ''>('');
  const [closeMistakes, setCloseMistakes] = useState('Không');
  const [closeLessons, setCloseLessons] = useState('Tuân thủ kế hoạch');

  // Modal State for Editing Trade
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);

  // Filtered Trades
  const [syncing, setSyncing] = useState(false);

  const handleQuickSyncBingX = async () => {
    if (!bingxConfig || !bingxConfig.isConnected || !onImportTrades || !planConfig) {
      alert('Vui lòng kết nối BingX API trước khi đồng bộ.');
      return;
    }

    setSyncing(true);
    let newTradesAdded = 0;
    let updatedPositions = 0;
    const importedList = [...trades];
    let currentStt = trades.length > 0 ? Math.max(...trades.map((t) => t.stt)) : 0;
    const existingIds = new Set(trades.map((t) => t.id));

    try {
      // 1. Sync Open Positions
      const posRes = await fetch('/api/bingx/positions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: bingxConfig.apiKey,
          apiSecret: bingxConfig.apiSecret,
          env: bingxConfig.env
        }),
      });
      const posData = await posRes.json();
      const positions = posData.positions || [];

      positions.forEach((pos: any) => {
        const coinSymbol = pos.symbol.replace('-USDT', '');
        const side = pos.positionSide === 'SHORT' ? 'Short' : 'Long';
        const tradeId = `bingx-live-${coinSymbol}-${side}`;
        
        const existingIndex = importedList.findIndex(t => (t.id === tradeId) || (t.status === 'Open' && t.coin === coinSymbol && t.type === side));

        if (existingIndex >= 0) {
          importedList[existingIndex] = {
            ...importedList[existingIndex],
            entry: pos.entryPrice,
          };
          updatedPositions++;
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
            reason: `Vị thế đang mở từ BingX`,
            createdAt: Date.now(),
          };
          importedList.unshift(newTrade);
          newTradesAdded++;
          existingIds.add(tradeId);
        }
      });

      // 2. Sync Closed Orders for top pairs
      const symbolsToSync = ['BTC-USDT', 'ETH-USDT', 'SOL-USDT'];
      
      for (const symbol of symbolsToSync) {
        const res = await fetch('/api/bingx/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            apiKey: bingxConfig.apiKey,
            apiSecret: bingxConfig.apiSecret,
            env: bingxConfig.env,
            symbol,
          }),
        });
        const data = await res.json();
        const bingxOrders = data.orders || [];

        bingxOrders.forEach((order: any) => {
          const tradeId = `bingx-${order.orderId}`;
          const isClosingOrder = 
            (order.positionSide === 'LONG' && order.side === 'SELL') || 
            (order.positionSide === 'SHORT' && order.side === 'BUY') ||
            (order.profit !== undefined && order.profit !== 0);

          if (!existingIds.has(tradeId) && order.status === 'FILLED' && isClosingOrder) {
            const orderDate = new Date(order.time || order.updateTime || Date.now());
            let pnl = parseFloat(order.profit || "0");
            const hasRealProfit = order.profit !== undefined;
            const executionPrice = parseFloat(order.avgPrice || order.price || "0");
            const coinSymbol = (order.symbol || 'BTC').replace('-USDT', '');
            const side = order.positionSide === 'SHORT' ? 'Short' : 'Long';
            
            const existingOpenIndex = importedList.findIndex(t => t.status === 'Open' && t.coin === coinSymbol && t.type === side);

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
              updatedPositions++;
            } else {
              currentStt += 1;
              const newTrade: Trade = {
                id: tradeId,
                stt: currentStt,
                date: orderDate.toLocaleDateString('vi-VN'),
                time: orderDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                coin: coinSymbol,
                type: side,
                margin: planConfig.maxMarginPerTrade || 5, 
                entry: executionPrice, 
                stopLoss: 0, 
                takeProfit: 0, 
                exitPrice: executionPrice,
                pnl,
                status,
                reason: `Đồng bộ lệnh đóng từ BingX - Cần cập nhật Entry`,
                createdAt: order.time || order.updateTime || Date.now(),
              };
              importedList.unshift(newTrade);
              newTradesAdded += 1;
              existingIds.add(tradeId);
            }
          }
        });
      }

      if (newTradesAdded > 0 || updatedPositions > 0) {
        onImportTrades(importedList);
        alert(`Đã cập nhật ${updatedPositions} lệnh cũ và thêm ${newTradesAdded} lệnh mới từ BingX!`);
      } else {
        alert('Không có lệnh mới hoặc cập nhật nào từ BingX.');
      }
    } catch (err: any) {
      alert(`Lỗi đồng bộ: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const filteredTrades = trades.filter((t) => {
    const matchesCoin = t.coin.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    return matchesCoin && matchesStatus;
  });

  // Handle closing trade logic
  const handleConfirmCloseTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingTrade || closeExitPrice === '') return;

    const exitNum = Number(closeExitPrice);
    const entryNum = closingTrade.entry;
    const slNum = closingTrade.stopLoss;

    let pnl = 0;
    if (closePnl !== '') {
        pnl = Number(closePnl);
    } else {
        if (closingTrade.type === 'Long') {
          const priceRisk = entryNum - slNum;
          const ratio = priceRisk !== 0 ? (exitNum - entryNum) / priceRisk : 0;
          pnl = closingTrade.margin * ratio;
        } else {
          const priceRisk = slNum - entryNum;
          const ratio = priceRisk !== 0 ? (entryNum - exitNum) / priceRisk : 0;
          pnl = closingTrade.margin * ratio;
        }
        pnl = Math.round(pnl * 100) / 100;
    }

    let finalStatus: TradeStatus = 'Breakeven';
    if (pnl > 0.05) finalStatus = 'Win';
    else if (pnl < -0.05) finalStatus = 'Loss';

    const updated: Trade = {
      ...closingTrade,
      exitPrice: exitNum,
      pnl,
      status: finalStatus,
      mistakes: closeMistakes,
      lessons: closeLessons,
    };

    onUpdateTrade(updated);
    setClosingTrade(null);
    setCloseExitPrice('');
    setClosePnl('');
  };

  // Handle save edit
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrade) return;
    onUpdateTrade(editingTrade);
    setEditingTrade(null);
  };

  return (
    <div className="space-y-6">
      {/* Table Header & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" />
            <div>
              <h2 className="text-xl font-bold text-white">11. Nhật Ký Giao Dịch Chi Tiết</h2>
              <p className="text-xs text-slate-400">Ghi chép đầy đủ lịch sử giao dịch, lý do vào lệnh và bài học kinh nghiệm</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleQuickSyncBingX}
              disabled={syncing}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>Đồng Bộ Từ BingX</span>
            </button>
            <button
              onClick={onNavigateCalculator}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tạo Lệnh Mới</span>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-slate-800">
          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Tìm theo coin (BTC, ETH...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full sm:w-auto overflow-x-auto text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'Open', label: 'Đang mở' },
              { id: 'Win', label: 'Win' },
              { id: 'Loss', label: 'Loss' },
              { id: 'Breakeven', label: 'Hòa' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === f.id
                    ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Journal Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-3">STT</th>
                <th className="py-3 px-3">Ngày / Giờ</th>
                <th className="py-3 px-3">Coin</th>
                <th className="py-3 px-3">Lệnh</th>
                <th className="py-3 px-3 text-right">Ký quỹ</th>
                <th className="py-3 px-3 text-right">Entry</th>
                <th className="py-3 px-3 text-right">Stop Loss</th>
                <th className="py-3 px-3 text-right">Take Profit</th>
                <th className="py-3 px-3 text-right">Lợi Nhuận</th>
                <th className="py-3 px-3 text-center">Trạng Thái</th>
                <th className="py-3 px-4">Lý Do / Bài Học</th>
                <th className="py-3 px-3 text-center">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-500">
                    Chưa có lệnh nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredTrades.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-semibold text-slate-400">#{t.stt}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-200">{t.date}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{t.time}</div>
                    </td>
                    <td className="py-3 px-3 font-bold text-white tracking-wider">{t.coin}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase border ${
                          t.type === 'Long'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-right text-slate-200">{t.margin} u</td>
                    <td className="py-3 px-3 font-mono text-right">{formatPrice(t.entry)}</td>
                    <td className="py-3 px-3 font-mono text-right text-rose-400">{formatPrice(t.stopLoss)}</td>
                    <td className="py-3 px-3 font-mono text-right text-emerald-400">{formatPrice(t.takeProfit)}</td>
                    <td className="py-3 px-3 font-mono text-right font-bold">
                      {t.status === 'Open' ? (
                        <span className="text-amber-400 font-normal italic">Đang chạy</span>
                      ) : (
                        <span className={(t.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {(t.pnl || 0) >= 0 ? '+' : ''}{(t.pnl || 0).toFixed(2)} u
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {t.status === 'Open' && (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Đang Mở
                        </span>
                      )}
                      {t.status === 'Win' && (
                        <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Win
                        </span>
                      )}
                      {t.status === 'Loss' && (
                        <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Loss
                        </span>
                      )}
                      {t.status === 'Breakeven' && (
                        <span className="bg-slate-700 text-slate-300 border border-slate-600 px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                          <MinusCircle className="w-3 h-3" /> Hòa
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-slate-300 line-clamp-2">{t.reason}</p>
                      {t.lessons && t.lessons !== 'Không' && (
                        <p className="text-[10px] text-teal-400 mt-0.5 italic">💡 Bài học: {t.lessons}</p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {t.status === 'Open' && (
                          <button
                            onClick={() => {
                              setClosingTrade(t);
                              setCloseExitPrice(t.takeProfit);
                              // Auto calculate initial PnL
                              if (t.takeProfit && t.entry && t.stopLoss) {
                                  const exitNum = t.takeProfit;
                                  let calcPnl = 0;
                                  if (t.type === 'Long') {
                                    const priceRisk = t.entry - t.stopLoss;
                                    calcPnl = priceRisk !== 0 ? t.margin * ((exitNum - t.entry) / priceRisk) : 0;
                                  } else {
                                    const priceRisk = t.stopLoss - t.entry;
                                    calcPnl = priceRisk !== 0 ? t.margin * ((t.entry - exitNum) / priceRisk) : 0;
                                  }
                                  setClosePnl(Math.round(calcPnl * 100) / 100);
                              } else {
                                  setClosePnl('');
                              }
                            }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow cursor-pointer whitespace-nowrap"
                          >
                            Đóng Lệnh
                          </button>
                        )}
                        <button
                          onClick={() => setEditingTrade(t)}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded cursor-pointer"
                          title="Chỉnh sửa"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Xác nhận xóa lệnh #${t.stt} (${t.coin})?`)) {
                              onDeleteTrade(t.id);
                            }
                          }}
                          className="p-1 hover:bg-rose-950 text-slate-500 hover:text-rose-400 rounded cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Close Trade Modal */}
      {closingTrade && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">
                Chốt / Thoát Lệnh #{closingTrade.stt} ({closingTrade.coin})
              </h3>
              <button
                onClick={() => setClosingTrade(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCloseTrade} className="space-y-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span>Loại lệnh:</span>
                  <strong className={closingTrade.type === 'Long' ? 'text-emerald-400' : 'text-rose-400'}>
                    {closingTrade.type}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Entry:</span>
                  <strong>{closingTrade.entry}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Ký quỹ:</span>
                  <strong>{closingTrade.margin} USDT</strong>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Giá Khớp Lệnh Thực Tế (Exit Price)</label>
                <input
                  type="number"
                  step="any"
                  value={closeExitPrice}
                  onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setCloseExitPrice(val);
                      if (val !== '' && closingTrade) {
                          let calcPnl = 0;
                          const exitNum = val;
                          const t = closingTrade;
                          if (t.type === 'Long') {
                            const priceRisk = t.entry - t.stopLoss;
                            calcPnl = priceRisk !== 0 ? t.margin * ((exitNum - t.entry) / priceRisk) : 0;
                          } else {
                            const priceRisk = t.stopLoss - t.entry;
                            calcPnl = priceRisk !== 0 ? t.margin * ((t.entry - exitNum) / priceRisk) : 0;
                          }
                          setClosePnl(Math.round(calcPnl * 100) / 100);
                      }
                  }}
                  placeholder="Giá thoát thực tế..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-sm text-white font-bold focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Lợi Nhuận Thực Tế (PnL USDT)</label>
                <input
                  type="number"
                  step="any"
                  value={closePnl}
                  onChange={(e) => setClosePnl(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Ví dụ: 10.5 hoặc -5.0"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-sm text-white font-bold focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Lỗi Mắc Phải (Nếu có)</label>
                <input
                  type="text"
                  value={closeMistakes}
                  onChange={(e) => setCloseMistakes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Bài Học Rút Ra</label>
                <textarea
                  value={closeLessons}
                  onChange={(e) => setCloseLessons(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClosingTrade(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Xác Nhận Đóng Lệnh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Trade Modal */}
      {editingTrade && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Chỉnh Sửa Lệnh #{editingTrade.stt}</h3>
              <button
                onClick={() => setEditingTrade(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Tên Coin</label>
                  <input
                    type="text"
                    value={editingTrade.coin}
                    onChange={(e) => setEditingTrade({ ...editingTrade, coin: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-bold uppercase"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Ký Quỹ (USDT)</label>
                  <input
                    type="number"
                    value={editingTrade.margin}
                    onChange={(e) => setEditingTrade({ ...editingTrade, margin: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Entry</label>
                  <input
                    type="number"
                    step="any"
                    value={editingTrade.entry}
                    onChange={(e) => setEditingTrade({ ...editingTrade, entry: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-rose-400 mb-1">Stop Loss</label>
                  <input
                    type="number"
                    step="any"
                    value={editingTrade.stopLoss}
                    onChange={(e) => setEditingTrade({ ...editingTrade, stopLoss: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-rose-900 rounded-xl p-2 text-rose-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-emerald-400 mb-1">Take Profit</label>
                  <input
                    type="number"
                    step="any"
                    value={editingTrade.takeProfit}
                    onChange={(e) => setEditingTrade({ ...editingTrade, takeProfit: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-emerald-900 rounded-xl p-2 text-emerald-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Lợi Nhuận PnL (USDT)</label>
                  <input
                    type="number"
                    step="any"
                    value={editingTrade.pnl ?? ''}
                    onChange={(e) => setEditingTrade({ ...editingTrade, pnl: e.target.value === '' ? undefined : Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Trạng Thái</label>
                  <select
                    value={editingTrade.status}
                    onChange={(e) => setEditingTrade({ ...editingTrade, status: e.target.value as TradeStatus })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                  >
                    <option value="Open">Đang Mở</option>
                    <option value="Win">Win</option>
                    <option value="Loss">Loss</option>
                    <option value="Breakeven">Hòa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Lý Do Vào Lệnh</label>
                <textarea
                  value={editingTrade.reason}
                  onChange={(e) => setEditingTrade({ ...editingTrade, reason: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-slate-200 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTrade(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
