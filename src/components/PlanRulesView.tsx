import React from 'react';
import { 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  Target, 
  TrendingUp, 
  AlertTriangle, 
  ListChecks, 
  XCircle,
  FileText
} from 'lucide-react';
import { TradingPlanConfig } from '../types';

interface PlanRulesViewProps {
  config: TradingPlanConfig;
}

export const PlanRulesView: React.FC<PlanRulesViewProps> = ({ config }) => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900/40 via-slate-900 to-teal-900/40 border border-emerald-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <FileText className="w-7 h-7 text-emerald-400" />
          <h2 className="text-2xl font-bold text-white tracking-wide">KẾ HOẠCH GIAO DỊCH (PLAN TRADE)</h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
          Bộ quy tắc tối thượng dành cho phong cách <strong>Scalping & Day Trading</strong> vốn <strong>{config.initialCapital} USDT</strong>. Kỷ luật bảo vệ vốn là ưu tiên hàng đầu. Một ngày không có lệnh cũng là một ngày thành công nếu thị trường không có cơ hội tốt.
        </p>
      </div>

      {/* Grid of Sections 1 to 4 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Mục tiêu giao dịch */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <Target className="w-5 h-5" />
            <span>1. Mục Tiêu Giao Dịch</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Tổng vốn ban đầu:</span>
              <span className="font-bold text-white">{config.initialCapital} USDT</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Mục tiêu lợi nhuận:</span>
              <span className="font-bold text-emerald-400">{config.targetProfitPct}% / chu kỳ</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Lợi nhuận mục tiêu:</span>
              <span className="font-bold text-emerald-400">{config.targetProfitUSDT} USDT</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Vốn mục tiêu hoàn thành:</span>
              <span className="font-bold text-teal-300">{config.initialCapital + config.targetProfitUSDT} USDT</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Phong cách giao dịch:</span>
              <span className="font-semibold text-slate-200">Scalping và Day Trading</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Thị trường ưu tiên:</span>
              <span className="font-semibold text-amber-300">BTC và đồng coin thanh khoản cao</span>
            </div>
          </div>
        </div>

        {/* Section 2 & 3: Khung thời gian & Thời gian giao dịch */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <Clock className="w-5 h-5" />
            <span>2 & 3. Khung Giờ & Thời Gian Giao Dịch</span>
          </div>
          <div className="space-y-3 text-xs">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="font-semibold text-slate-200 mb-1.5 text-xs">Khung Thời Gian Phân Tích</div>
              <ul className="space-y-1 text-slate-400 pl-2">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span><strong>15 Phút:</strong> Phân tích xu hướng chính.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                  <span><strong>5 Phút:</strong> Xác nhận tín hiệu vào lệnh.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                  <span><strong>1 Phút:</strong> Tìm điểm vào lệnh tối ưu.</span>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-950/40 border border-emerald-800/50 p-2.5 rounded-xl text-center">
                <div className="text-[11px] text-emerald-400 font-medium">Phiên Sáng</div>
                <div className="font-bold text-sm text-emerald-200">{config.morningSessionStart} – {config.morningSessionEnd}</div>
              </div>
              <div className="bg-teal-950/40 border border-teal-800/50 p-2.5 rounded-xl text-center">
                <div className="text-[11px] text-teal-400 font-medium">Phiên Chiều</div>
                <div className="font-bold text-sm text-teal-200">{config.afternoonSessionStart} – {config.afternoonSessionEnd}</div>
              </div>
            </div>

            <div className="text-[11px] text-rose-300 bg-rose-950/30 p-2.5 rounded-xl border border-rose-800/40 space-y-1">
              <div>• <strong>Ngừng giao dịch:</strong> Sau {config.stopTradingTime} không mở lệnh mới.</div>
              <div>• <strong>Hạn chót đóng lệnh:</strong> Trước {config.mandatoryCloseTime} đóng toàn bộ vị thế, không giữ qua đêm.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Quy tắc quản lý vốn */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
        <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
          <ShieldAlert className="w-5 h-5 text-amber-400" />
          <span>4. Quy Tắc Quản Lý Vốn (Bảo Vệ Vốn Tối Thượng)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <ul className="space-y-2 text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Tổng vốn:</strong> {config.initialCapital} USDT.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Ký quỹ tối đa cho mỗi lệnh:</strong> {config.maxMarginPerTrade} USDT.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Không mở quá {config.maxConcurrentTrades} lệnh cùng lúc.</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Không sử dụng toàn bộ vốn cho một giao dịch.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Khi đạt lợi nhuận mục tiêu trong ngày thì dừng giao dịch.</span>
            </li>
          </ul>

          <ul className="space-y-2 text-slate-300">
            <li className="flex items-start gap-2">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span><strong>Nghiêm cấm:</strong> Tăng ký quỹ để gỡ lỗ.</span>
            </li>
            <li className="flex items-start gap-2">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span><strong>Nghiêm cấm:</strong> Trung bình giá (DCA) khi lệnh đang đi ngược xu hướng.</span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span><strong>Quy tắc {config.maxConsecutiveLosses} lệnh thua:</strong> Sau {config.maxConsecutiveLosses} lệnh thua liên tiếp PHẢI DỪNG giao dịch trong phiên.</span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span><strong>Mức lỗ tối đa trong ngày:</strong> {config.maxDailyLossUSDT} USDT.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Section 5 & 6: Quy tắc vào lệnh & SL/TP */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 5: Quy tắc vào lệnh */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <ListChecks className="w-5 h-5" />
            <span>5. Quy Tắc Vào Lệnh</span>
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <p className="font-semibold text-slate-200">Chỉ vào lệnh khi đáp ứng ĐẦY ĐỦ các điều kiện:</p>
            <ul className="space-y-1.5 pl-2">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Xu hướng trên khung 15 phút rõ ràng.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Khung 5 phút xác nhận cùng xu hướng.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Khung 1 phút xuất hiện điểm vào lệnh phù hợp.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Giá đang ở vùng hỗ trợ, kháng cự hoặc vùng phản ứng rõ ràng.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">✗</span>
                <span><strong>Không vào lệnh</strong> khi giá đang tăng/giảm quá mạnh.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">✗</span>
                <span><strong>Không FOMO</strong> khi đã bỏ lỡ điểm vào đẹp.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">✗</span>
                <span><strong>Không vào lệnh</strong> khi chưa xác định được SL và TP.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">✗</span>
                <span><strong>Không giao dịch</strong> khi mệt mỏi, mất bình tĩnh hoặc muốn gỡ.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Section 6: Quy tắc chốt lời & cắt lỗ */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <TrendingUp className="w-5 h-5 text-teal-400" />
            <span>6. Chốt Lời & Cắt Lỗ (R:R Tối Thiểu 1:{config.minRiskReward})</span>
          </div>
          <div className="space-y-3 text-xs text-slate-300">
            <div className="bg-teal-950/40 border border-teal-800/60 p-3 rounded-xl">
              <div className="font-bold text-teal-300 text-sm mb-1">Tỷ lệ Risk / Reward ≥ 1:{config.minRiskReward}</div>
              <p className="text-slate-300 text-[11px]">
                Ví dụ: Chấp nhận rủi ro 1 USDT thì lợi nhuận kỳ vọng phải từ {config.minRiskReward} USDT trở lên.
              </p>
            </div>

            <ul className="space-y-1.5 pl-2">
              <li className="flex items-start gap-2">
                <span className="text-teal-400">•</span>
                <span><strong>Đặt Stop Loss ngay sau khi vào lệnh.</strong></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400">•</span>
                <span><strong>Tuyệt đối KHÔNG tự ý kéo Stop Loss xa hơn</strong> để giữ lệnh.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400">•</span>
                <span>Có thể dời Stop Loss về điểm hòa vốn (Breakeven) khi giá đã đi đúng hướng.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">•</span>
                <span>Chốt lời đúng kế hoạch, không tham lam giữ lệnh quá lâu.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-400">•</span>
                <span>Không đóng lệnh sớm chỉ vì xuất hiện dao động nhỏ trên khung 1m.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Section 7 & 8: Giới hạn ngày & Quy trình 4 bước */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 7: Bảng giới hạn ngày */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <ShieldAlert className="w-5 h-5" />
            <span>7. Giới Hạn Giao Dịch Mỗi Ngày</span>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="pb-2">Nội dung</th>
                <th className="pb-2 text-right">Giới hạn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              <tr>
                <td className="py-2 text-slate-400">Số lệnh tối đa mỗi ngày</td>
                <td className="py-2 font-semibold text-right">Tối đa {config.maxDailyTrades} lệnh</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-400">Số lệnh thua liên tiếp</td>
                <td className="py-2 font-semibold text-right text-rose-400">Tối đa {config.maxConsecutiveLosses} lệnh</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-400">Ký quỹ tối đa mỗi lệnh</td>
                <td className="py-2 font-semibold text-right text-emerald-400">{config.maxMarginPerTrade} USDT</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-400">Mức lỗ tối đa mỗi ngày</td>
                <td className="py-2 font-semibold text-right text-rose-400">{config.maxDailyLossUSDT} USDT</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-400">Mục tiêu lợi nhuận mỗi ngày</td>
                <td className="py-2 font-semibold text-right text-slate-300">Theo kế hoạch chu kỳ 5%</td>
              </tr>
              <tr>
                <td className="py-2 text-slate-400">Giữ lệnh qua đêm</td>
                <td className="py-2 font-bold text-right text-rose-400">KHÔNG</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section 8: Quy trình trước khi vào lệnh */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
          <div className="flex items-center gap-2 mb-4 text-emerald-400 font-bold text-base border-b border-slate-800 pb-2">
            <ListChecks className="w-5 h-5" />
            <span>8. Quy Trình 4 Bước Trước Khi Vào Lệnh</span>
          </div>
          <div className="space-y-3 text-xs">
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="font-bold text-emerald-400">Bước 1: Phân tích thị trường</span>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Xác định xu hướng chính → Đánh dấu Hỗ trợ/Kháng cự → Kiểm tra cấu trúc giá → Xác định vùng vào lệnh.
              </p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="font-bold text-teal-400">Bước 2: Lập kế hoạch lệnh</span>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Xác định Long/Short → Giá vào → Đặt SL/TP → Kiểm tra tỷ lệ R:R ≥ 1:{config.minRiskReward}.
              </p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="font-bold text-cyan-400">Bước 3: Thực hiện giao dịch</span>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Vào đúng khối lượng đã tính (≤5u) → Không đổi kế hoạch cảm xúc → Không liên tục soi khung 1m.
              </p>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="font-bold text-amber-400">Bước 4: Ghi nhật ký giao dịch</span>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Ghi lại coin, thời gian, loại lệnh, margin, Entry, SL, TP, PnL, lý do vào lệnh, lỗi mắc phải và bài học.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 10: 10 Điều Kỷ Luật Thép */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4 text-amber-400 font-bold text-lg border-b border-slate-800 pb-2">
          <ShieldAlert className="w-6 h-6 text-amber-400" />
          <span>10. Mười Điều Kỷ Luật Thép Của Trader</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">1.</span>
            <span>Không vào lệnh vì sợ bỏ lỡ cơ hội (FOMO).</span>
          </div>
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">2.</span>
            <span>Không giao dịch để trả thù thị trường.</span>
          </div>
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">3.</span>
            <span>Không tăng khối lượng / ký quỹ sau một lệnh thua.</span>
          </div>
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">4.</span>
            <span>Không phá vỡ giới hạn cắt lỗ trong ngày ({config.maxDailyLossUSDT} USDT).</span>
          </div>
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">5.</span>
            <span>Không giao dịch khi chưa có tín hiệu rõ ràng từ 15m/5m/1m.</span>
          </div>
          <div className="flex items-start gap-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="font-bold text-amber-400 text-sm">6.</span>
            <span>Ưu tiên bảo vệ vốn hơn tìm kiếm lợi nhuận.</span>
          </div>
          <div className="col-span-1 md:col-span-2 flex items-start gap-2 bg-amber-950/30 p-3 rounded-xl border border-amber-800/40 text-amber-200">
            <span className="font-bold text-amber-400 text-sm">7.</span>
            <span>
              <strong>Một ngày không có lệnh cũng là một ngày giao dịch thành công</strong> nếu thị trường không có cơ hội tốt phù hợp tiêu chuẩn.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
