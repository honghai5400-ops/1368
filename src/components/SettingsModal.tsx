import React, { useState } from 'react';
import { 
  Settings, 
  RotateCcw, 
  Download, 
  Upload, 
  Trash2, 
  Save, 
  Check, 
  FileSpreadsheet,
  Key,
  ShieldCheck,
  Eye,
  EyeOff,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { TradingPlanConfig, Trade, BingXConfig } from '../types';

interface SettingsModalProps {
  config: TradingPlanConfig;
  onUpdateConfig: (newConfig: TradingPlanConfig) => void;
  trades: Trade[];
  onResetData: () => void;
  onImportData: (importedTrades: Trade[]) => void;
  bingxConfig: BingXConfig;
  onUpdateBingXConfig: (newBingxConfig: BingXConfig) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  config,
  onUpdateConfig,
  trades,
  onResetData,
  onImportData,
  bingxConfig,
  onUpdateBingXConfig,
}) => {
  const [initialCapital, setInitialCapital] = useState(config.initialCapital);
  const [targetPct, setTargetPct] = useState(config.targetProfitPct);
  const [maxMargin, setMaxMargin] = useState(config.maxMarginPerTrade);
  const [maxDailyLoss, setMaxDailyLoss] = useState(config.maxDailyLossUSDT);
  const [minRr, setMinRr] = useState(config.minRiskReward);
  const [saved, setSaved] = useState(false);

  // BingX API Key state for LocalStorage management
  const [apiKey, setApiKey] = useState(bingxConfig.apiKey || '');
  const [apiSecret, setApiSecret] = useState(bingxConfig.apiSecret || '');
  const [env, setEnv] = useState<'vst' | 'live'>(bingxConfig.env || 'vst');
  const [showSecret, setShowSecret] = useState(false);
  const [apiKeySaved, setApiKeySaved] = useState(false);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      ...config,
      initialCapital,
      targetProfitPct: targetPct,
      targetProfitUSDT: (initialCapital * targetPct) / 100,
      maxMarginPerTrade: maxMargin,
      maxDailyLossUSDT: maxDailyLoss,
      minRiskReward: minRr,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSaveApiKeyToLocalStorage = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: BingXConfig = {
      apiKey: apiKey.trim(),
      apiSecret: apiSecret.trim(),
      env,
      isConnected: apiKey.trim() !== '' && apiSecret.trim() !== '',
      lastSyncTime: new Date().toLocaleTimeString('vi-VN'),
    };
    onUpdateBingXConfig(updated);
    setApiKeySaved(true);
    setTimeout(() => setApiKeySaved(false), 2500);
  };

  const handleClearApiKeyLocalStorage = () => {
    if (confirm('Xóa thông tin BingX API Key khỏi LocalStorage?')) {
      onUpdateBingXConfig({
        apiKey: '',
        apiSecret: '',
        env: 'vst',
        isConnected: false,
      });
      setApiKey('');
      setApiSecret('');
    }
  };

  // Export JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(trades, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `plantrade_journal_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export CSV
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'STT,Ngay,ThoiGian,Coin,LoaiLenh,KyQuy,Entry,StopLoss,TakeProfit,LoiNhuan,TrangThai,LyDo\n';

    trades.forEach((t) => {
      csvContent += `"${t.stt}","${t.date}","${t.time}","${t.coin}","${t.type}","${t.margin}","${t.entry}","${t.stopLoss}","${t.takeProfit}","${t.pnl || 0}","${t.status}","${t.reason.replace(/"/g, '""')}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `plantrade_journal_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // Import JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImportData(parsed);
          alert(`Đã khôi phục thành công ${parsed.length} lệnh vào Nhật ký!`);
        } else {
          alert('Định dạng file JSON không hợp lệ!');
        }
      } catch (err) {
        alert('Lỗi khi đọc file JSON!');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-400" />
          <div>
            <h2 className="text-xl font-bold text-white">Cài Đặt Thông Số & Quản Lý Dữ Liệu</h2>
            <p className="text-xs text-slate-400">Tùy chỉnh thông số kế hoạch, sao lưu và khôi phục nhật ký giao dịch</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Form 1: Config Parameters */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-4">
          <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
            ⚙️ Cấu Hình Kế Hoạch Vốn
          </h3>

          <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Vốn Ban Đầu (USDT)</label>
              <input
                type="number"
                value={initialCapital}
                onChange={(e) => setInitialCapital(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Mục Tiêu Chu Kỳ (%)</label>
                <input
                  type="number"
                  value={targetPct}
                  onChange={(e) => setTargetPct(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-emerald-400 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Ký Quỹ Tối Đa / Lệnh (USDT)</label>
                <input
                  type="number"
                  value={maxMargin}
                  onChange={(e) => setMaxMargin(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Mức Lỗ Tối Đa / Ngày (USDT)</label>
                <input
                  type="number"
                  value={maxDailyLoss}
                  onChange={(e) => setMaxDailyLoss(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-rose-400 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Tỷ Lệ R:R Tối Thiểu (1:X)</label>
                <input
                  type="number"
                  step="0.1"
                  value={minRr}
                  onChange={(e) => setMinRr(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>Đã Lưu Cấu Hình!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Lưu Cấu Hình Mới</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Section 2: Backup & Restore */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-4">
          <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
            💾 Sao Lưu & Khôi Phục Nhật Ký
          </h3>

          <div className="space-y-3 text-xs">
            {/* Export Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleExportJSON}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2.5 rounded-xl font-semibold cursor-pointer transition-all"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                <span>Xuất File JSON</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2.5 rounded-xl font-semibold cursor-pointer transition-all"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Xuất File CSV</span>
              </button>
            </div>

            {/* Import Box */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
              <span className="font-semibold text-slate-300 block">Khôi Phục Nhập File JSON:</span>
              <label className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 py-2 px-3 rounded-xl cursor-pointer text-xs transition-all">
                <Upload className="w-4 h-4 text-amber-400" />
                <span>Chọn File JSON Để Nạp Lại</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </label>
            </div>

            {/* Reset to Initial Sample Data */}
            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  if (confirm('Khôi phục về dữ liệu mẫu ban đầu (Lệnh BTC mẫu #1)? Dữ liệu hiện tại sẽ được làm mới.')) {
                    onResetData();
                  }
                }}
                className="w-full py-2.5 bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800/60 rounded-xl font-medium transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Khôi Phục Lệnh Mẫu Ban Đầu (STT #1)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 3: API Key LocalStorage Management */}
        <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Key className="w-4 h-4 text-cyan-400" />
              🔑 Quản Lý API Key Trong LocalStorage
            </h3>
            {bingxConfig.apiKey ? (
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Đã Lưu Trong LocalStorage
              </span>
            ) : (
              <span className="bg-slate-800 text-slate-400 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                Chưa Có API Key Stored
              </span>
            )}
          </div>

          <form onSubmit={handleSaveApiKeyToLocalStorage} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Môi Trường BingX</label>
                <select
                  value={env}
                  onChange={(e) => setEnv(e.target.value as 'vst' | 'live')}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-semibold focus:outline-none focus:border-cyan-500"
                >
                  <option value="vst">VST Demo (Tiền Giả Demo)</option>
                  <option value="live">Real Live Account (Tài Khoản Thật)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">BingX API Key</label>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Nhập API Key..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">BingX API Secret</label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                    placeholder="Nhập API Secret..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500 pr-10"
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Toàn bộ API Key & Secret được lưu trực tiếp tại <strong>LocalStorage browser</strong> của bạn.</span>
              </div>

              <div className="flex items-center gap-2">
                {bingxConfig.apiKey && (
                  <button
                    type="button"
                    onClick={handleClearApiKeyLocalStorage}
                    className="px-3 py-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa API Key khỏi LocalStorage</span>
                  </button>
                )}

                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow transition-all cursor-pointer flex items-center gap-2"
                >
                  {apiKeySaved ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>Đã Lưu Vào LocalStorage!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Lưu API Key vào LocalStorage</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
