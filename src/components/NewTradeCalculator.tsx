import React, { useState, useEffect } from 'react';
import { 
  Calculator, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  PlusCircle, 
  Sparkles,
  DollarSign
} from 'lucide-react';
import { calculateRiskReward, getTodayDisciplineStatus, getCurrentSessionStatus } from '../utils/tradingUtils';
import { Trade, TradingPlanConfig, DisciplineCheckState, TradeType } from '../types';

interface NewTradeCalculatorProps {
  config: TradingPlanConfig;
  trades: Trade[];
  onAddTrade: (trade: Omit<Trade, 'id' | 'stt' | 'createdAt'>) => void;
  onNavigateJournal: () => void;
}

export const NewTradeCalculator: React.FC<NewTradeCalculatorProps> = ({
  config,
  trades,
  onAddTrade,
  onNavigateJournal,
}) => {
  const [coin, setCoin] = useState('BTC');
  const [type, setType] = useState<TradeType>('Short');
  const [margin, setMargin] = useState<number>(5);
  const [entry, setEntry] = useState<number | ''>(65905.3);
  const [stopLoss, setStopLoss] = useState<number | ''>(66200.0);
  const [takeProfit, setTakeProfit] = useState<number | ''>(65310.0);
  const [reason, setReason] = useState('Đúng xu hướng 15m/5m và có tín hiệu xác nhận tại vùng phản ứng');
  const [isOpenImmediate, setIsOpenImmediate] = useState<boolean>(true); // Open position vs completed
  const [exitPrice, setExitPrice] = useState<number | ''>('');
  const [mistakes, setMistakes] = useState('Không');
  const [lessons, setLessons] = useState('Tuân thủ đúng kỷ luật 15m/5m/1m');

  const [checklist, setChecklist] = useState<DisciplineCheckState>({
    trend15mClear: true,
    signal5mConfirmed: true,
    entry1mValid: true,
    srZoneValid: true,
    notChasingPumpDump: true,
    noFOMO: true,
    slTpDefined: true,
    calmState: true,
  });

  const [overrideBlock, setOverrideBlock] = useState(false);

  const discipline = getTodayDisciplineStatus(trades, config);
  const session = getCurrentSessionStatus(config);

  const rrCalc = calculateRiskReward(
    type,
    Number(entry) || 0,
    Number(stopLoss) || 0,
    Number(takeProfit) || 0,
    margin,
    config.minRiskReward
  );

  const allChecklistPassed = Object.values(checklist).every(Boolean);

  // Auto set preset entry/sl/tp if BTC selected
  const handlePresetBTC = () => {
    setCoin('BTC');
    setEntry(65000);
    if (type === 'Long') {
      setStopLoss(64750);
      setTakeProfit(65600);
    } else {
      setStopLoss(65250);
      setTakeProfit(64400);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!coin || !entry || !stopLoss || !takeProfit) {
      alert('Vui lòng điền đầy đủ Tên Coin, Entry, Stop Loss và Take Profit!');
      return;
    }

    if (margin > config.maxMarginPerTrade) {
      if (!confirm(`Ký quỹ ${margin} USDT vượt quá giới hạn tối đa ${config.maxMarginPerTrade} USDT. Bạn có chắc chắn muốn tiếp tục?`)) {
        return;
      }
    }

    if (!rrCalc.isRrValid) {
      if (!confirm(`Tỷ lệ R:R hiện tại là 1:${rrCalc.rrRatio} (nhỏ hơn quy tắc tối thiểu 1:${config.minRiskReward}). Bạn có thực sự muốn lưu lệnh này?`)) {
        return;
      }
    }

    let finalStatus: Trade['status'] = 'Open';
    let pnl: number | undefined = undefined;

    if (!isOpenImmediate && exitPrice !== '') {
      const exitNum = Number(exitPrice);
      const entryNum = Number(entry);
      if (type === 'Long') {
        const ratio = (exitNum - entryNum) / (entryNum - Number(stopLoss));
        pnl = margin * ratio;
      } else {
        const ratio = (entryNum - exitNum) / (Number(stopLoss) - entryNum);
        pnl = margin * ratio;
      }
      pnl = Math.round(pnl * 100) / 100;

      if (pnl > 0.05) finalStatus = 'Win';
      else if (pnl < -0.05) finalStatus = 'Loss';
      else finalStatus = 'Breakeven';
    }

    const todayStr = new Date().toLocaleDateString('vi-VN');
    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    onAddTrade({
      date: todayStr,
      time: timeStr,
      coin: coin.toUpperCase().trim(),
      type,
      margin,
      entry: Number(entry),
      stopLoss: Number(stopLoss),
      takeProfit: Number(takeProfit),
      exitPrice: exitPrice !== '' ? Number(exitPrice) : undefined,
      pnl,
      status: finalStatus,
      reason,
      mistakes,
      lessons,
    });

    alert('Đã thêm lệnh mới vào Nhật ký thành công!');
    onNavigateJournal();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-6 h-6 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">Lên Kế Hoạch Lệnh & Tính Tỷ Lệ R:R</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Quy trình Bước 2 & 3: Tính toán rủi ro, lợi nhuận và kiểm tra kỷ luật trước khi click vào sàn
          </p>
        </div>

        <button
          onClick={handlePresetBTC}
          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-2 rounded-xl border border-slate-700 transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Tải thông số BTC tham khảo</span>
        </button>
      </div>

      {/* Discipline Blocking Alert if rules violated today */}
      {discipline.isBlocked && !overrideBlock && (
        <div className="bg-rose-950/80 border-2 border-rose-600 rounded-2xl p-5 text-rose-200 shadow-xl space-y-3">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-7 h-7 text-rose-400 shrink-0" />
            <div>
              <h3 className="font-bold text-lg text-white">HỆ THỐNG ĐÃ KHÓA TẠO LỆNH TỰ ĐỘNG!</h3>
              <p className="text-xs text-rose-300 mt-0.5">{discipline.blockedReason}</p>
            </div>
          </div>
          <div className="text-xs bg-slate-950/60 p-3 rounded-xl border border-rose-900/60 leading-relaxed text-slate-300">
            Theo Quy tắc 4 & 7: Bạn phải dừng giao dịch lập tức trong phiên hôm nay để bảo vệ vốn {config.initialCapital} USDT. Tiếp tục vào lệnh lúc này là giao dịch trả thù (Revenge Trading).
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => setOverrideBlock(true)}
              className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
            >
              Tôi hiểu rủi ro và muốn xem lại máy tính (Mở khóa tạm thời)
            </button>
          </div>
        </div>
      )}

      {/* Calculator Grid Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Order Parameters */}
        <div className="lg:col-span-2 space-y-5">
          {/* Main Input Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-4">
            <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>1. Thông Số Lệnh Giao Dịch</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Coin */}
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-medium">Tên Coin</label>
                <input
                  type="text"
                  value={coin}
                  onChange={(e) => setCoin(e.target.value)}
                  placeholder="BTC, ETH, SOL..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-bold tracking-wider focus:outline-none focus:border-emerald-500 uppercase"
                  required
                />
              </div>

              {/* Order Type */}
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-medium">Loại Lệnh</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setType('Long')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      type === 'Long'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    LONG
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('Short')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      type === 'Short'
                        ? 'bg-rose-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    SHORT
                  </button>
                </div>
              </div>

              {/* Margin */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-slate-400 font-medium">Ký Quỹ (Margin)</label>
                  <span className="text-[10px] text-emerald-400 font-semibold">Tối đa {config.maxMarginPerTrade} USDT</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="100"
                    value={margin}
                    onChange={(e) => setMargin(Number(e.target.value))}
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none ${
                      margin > config.maxMarginPerTrade
                        ? 'border-rose-500 text-rose-300'
                        : 'border-slate-700 focus:border-emerald-500'
                    }`}
                    required
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-medium">USDT</span>
                </div>
                {margin > config.maxMarginPerTrade && (
                  <p className="text-[10px] text-rose-400 mt-1">⚠️ Vượt quá giới hạn 5 USDT/lệnh!</p>
                )}
              </div>
            </div>

            {/* Price Levels Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {/* Entry */}
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-medium">Giá Vào Lệnh (Entry)</label>
                <input
                  type="number"
                  step="any"
                  value={entry}
                  onChange={(e) => setEntry(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-slate-100 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              {/* Stop Loss */}
              <div>
                <label className="block text-xs text-rose-400 mb-1 font-semibold flex items-center justify-between">
                  <span>Giá Cắt Lỗ (Stop Loss)</span>
                  <span className="text-[10px] text-rose-500 font-normal">Cố định SL</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-rose-800/80 rounded-xl px-3 py-2 text-sm font-bold text-rose-200 focus:outline-none focus:border-rose-500"
                  required
                />
              </div>

              {/* Take Profit */}
              <div>
                <label className="block text-xs text-emerald-400 mb-1 font-semibold flex items-center justify-between">
                  <span>Giá Chốt Lời (Take Profit)</span>
                  <span className="text-[10px] text-emerald-500 font-normal">Min R:R 1:{config.minRiskReward}</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={takeProfit}
                  onChange={(e) => setTakeProfit(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-emerald-800/80 rounded-xl px-3 py-2 text-sm font-bold text-emerald-200 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Reason */}
            <div className="pt-2">
              <label className="block text-xs text-slate-400 mb-1 font-medium">Lý Do Vào Lệnh (Mô tả tín hiệu 15m/5m/1m)</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Ví dụ: Xu hướng 15m tăng, 5m vừa retest vùng hỗ trợ 65900, 1m xuất hiện nến rút chân xác nhận..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
                required
              />
            </div>

            {/* Status Option: Is this Open position or already completed? */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Trạng Thái Khi Lưu:</span>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      name="openStatus"
                      checked={isOpenImmediate}
                      onChange={() => setIsOpenImmediate(true)}
                      className="accent-emerald-500"
                    />
                    <span>Đang Mở (Open Position)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      name="openStatus"
                      checked={!isOpenImmediate}
                      onChange={() => setIsOpenImmediate(false)}
                      className="accent-emerald-500"
                    />
                    <span>Đã Đóng (Đã Chốt/Cắt Lỗ)</span>
                  </label>
                </div>
              </div>

              {!isOpenImmediate && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Giá Thoát Lệnh (Exit Price)</label>
                    <input
                      type="number"
                      step="any"
                      value={exitPrice}
                      onChange={(e) => setExitPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      required={!isOpenImmediate}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Lỗi Mắc Phải (Nếu có)</label>
                    <input
                      type="text"
                      value={mistakes}
                      onChange={(e) => setMistakes(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Bài Học Rút Ra</label>
                    <input
                      type="text"
                      value={lessons}
                      onChange={(e) => setLessons(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Discipline Checklist Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>2. Bảng Kiểm Tra Kỷ Luật (Checklist Tín Hiệu)</span>
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                allChecklistPassed
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                {allChecklistPassed ? 'Đủ 8/8 Điều Kiện' : 'Chưa Đạt Tất Cả Tín Hiệu'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.trend15mClear}
                  onChange={(e) => setChecklist({ ...checklist, trend15mClear: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Xu hướng khung 15 phút rõ ràng</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.signal5mConfirmed}
                  onChange={(e) => setChecklist({ ...checklist, signal5mConfirmed: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Khung 5 phút xác nhận cùng xu hướng</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.entry1mValid}
                  onChange={(e) => setChecklist({ ...checklist, entry1mValid: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Khung 1 phút có điểm vào lệnh chuẩn</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.srZoneValid}
                  onChange={(e) => setChecklist({ ...checklist, srZoneValid: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Giá đang ở vùng Hỗ trợ / Kháng cự</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.notChasingPumpDump}
                  onChange={(e) => setChecklist({ ...checklist, notChasingPumpDump: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Không đuổi theo nến tăng/giảm quá mạnh</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.noFOMO}
                  onChange={(e) => setChecklist({ ...checklist, noFOMO: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Hoàn toàn KHÔNG bị tâm lý FOMO</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.slTpDefined}
                  onChange={(e) => setChecklist({ ...checklist, slTpDefined: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Đã xác định rõ điểm SL & TP trước</span>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={checklist.calmState}
                  onChange={(e) => setChecklist({ ...checklist, calmState: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>Tâm lý bình tĩnh, không mệt mỏi</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Live R:R Calculation & Action Box */}
        <div className="space-y-5">
          {/* R:R Live Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 sticky top-20">
            <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
              📊 Phân Tích Risk / Reward (R:R)
            </h3>

            {/* RR Score Display */}
            <div className={`p-4 rounded-2xl border text-center space-y-1 ${
              rrCalc.isRrValid
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
            }`}>
              <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">Tỷ Lệ R:R Báo Cáo</div>
              <div className="text-3xl font-black tracking-tight">
                1 : {rrCalc.rrRatio > 0 ? rrCalc.rrRatio : '0'}
              </div>
              <div className="text-xs font-semibold">
                {rrCalc.isRrValid ? (
                  <span className="text-emerald-400 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đạt Tiêu Chuẩn (≥ 1:{config.minRiskReward})
                  </span>
                ) : (
                  <span className="text-rose-400 flex items-center justify-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Vi Phạm Quy Tắc R:R (&lt; 1:{config.minRiskReward})
                  </span>
                )}
              </div>
            </div>

            {/* Estimated Risk vs Reward */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Rủi ro (Khi chạm SL):</span>
                <span className="font-bold text-rose-400">-{rrCalc.riskUsdt} USDT</span>
              </div>
              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Lợi nhuận kỳ vọng (TP):</span>
                <span className="font-bold text-emerald-400">+{rrCalc.rewardUsdt} USDT</span>
              </div>
              
              <div className="flex justify-between items-center bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-900/50">
                <span className="text-emerald-400 font-semibold">Khối lượng vào lệnh (BingX):</span>
                <div className="text-right">
                  <div className="font-black text-emerald-300">{rrCalc.positionSizeCoin > 0 ? (rrCalc.positionSizeCoin).toFixed(4) : '0.00'} {coin}</div>
                  <div className="text-[10px] text-emerald-500 font-bold">~ {rrCalc.positionValueUsdt > 0 ? (rrCalc.positionValueUsdt).toFixed(2) : '0.00'} USDT Giá Trị</div>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Khung giờ giao dịch:</span>
                <span className={`font-semibold ${session.badgeClass} px-2 py-0.5 rounded text-[11px]`}>
                  {session.sessionName.split(' (')[0]}
                </span>
              </div>
            </div>

            {/* Action Submit Button */}
            <button
              type="submit"
              disabled={discipline.isBlocked && !overrideBlock}
              className={`w-full py-3 px-4 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                discipline.isBlocked && !overrideBlock
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
              }`}
            >
              <PlusCircle className="w-5 h-5" />
              <span>Xác Nhận & Lưu Vào Nhật Ký</span>
            </button>

            {discipline.isBlocked && !overrideBlock && (
              <p className="text-[11px] text-center text-rose-400">
                Nút tạo lệnh bị khóa do hôm nay đã vi phạm giới hạn kỷ luật.
              </p>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
