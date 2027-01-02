import React, { useState } from 'react';
import { AnalysisHistoryEntry } from '../types';
import { Printer, TrendingUp, Trash2, Radio } from 'lucide-react';
import SectionWatermark from './SectionWatermark';

interface ProgressReportProps {
  history: AnalysisHistoryEntry[];
  onClearHistory: () => void;
}

export default function ProgressReport({ history, onClearHistory }: ProgressReportProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (history.length === 0) {
    return (
      <div
        id="progress-report-empty"
        className="bg-[#17171B] border border-white/10 rounded-2xl p-6 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <SectionWatermark variant="progress" />
        <div className="relative z-10 text-right space-y-1">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#FFD9A0]" />
            <span>کارنامه و نمودار پیشرفت صوتی</span>
          </h3>
          <p className="text-xs text-slate-400">
            پس از اولین ضبط و ارزیابی، نمودار روند پیشرفت شما در گام، ریتم، تلفظ و احساس اینجا رسم می‌شود و می‌توانید آن را چاپ کنید.
          </p>
        </div>
        <span className="relative z-10 text-xs text-slate-400 shrink-0">۰ تمرین ثبت‌شده</span>
      </div>
    );
  }

  // Chronological order (oldest -> newest) for chart
  const ordered = [...history].reverse();
  const totalCount = ordered.length;
  const bestScore = Math.max(...ordered.map((e) => e.score_overall));
  const avgScore = Math.round(ordered.reduce((sum, e) => sum + e.score_overall, 0) / totalCount);
  const firstScore = ordered[0].score_overall;
  const lastScore = ordered[ordered.length - 1].score_overall;
  const delta = lastScore - firstScore;

  // SVG chart coordinates
  const width = 680;
  const height = 210;
  const padX = 36;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const getX = (index: number) => {
    if (ordered.length === 1) return width / 2;
    return padX + (index / (ordered.length - 1)) * plotW;
  };
  const getY = (score: number) => {
    const clamped = Math.max(0, Math.min(100, score));
    return padTop + plotH - (clamped / 100) * plotH;
  };

  const overallPoints = ordered.map((item, idx) => `${getX(idx)},${getY(item.score_overall)}`).join(' ');
  const pitchPoints = ordered.map((item, idx) => `${getX(idx)},${getY(item.score_pitch)}`).join(' ');
  const articPoints = ordered.map((item, idx) => `${getX(idx)},${getY(item.score_articulation)}`).join(' ');

  const areaPath =
    ordered.length > 1
      ? `M ${getX(0)},${padTop + plotH} ` +
        ordered.map((item, idx) => `L ${getX(idx)},${getY(item.score_overall)}`).join(' ') +
        ` L ${getX(ordered.length - 1)},${padTop + plotH} Z`
      : '';

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      id="printable-progress-report"
      className="bg-[#17171B] border border-white/10 rounded-2xl p-6 space-y-6 relative overflow-hidden"
    >
      <SectionWatermark variant="progress" className="no-print" />

      {/* Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="text-right space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#FFD9A0]" />
            <span>کارنامه و نمودار پیشرفت هنرجو</span>
          </h3>
          <p className="text-xs text-slate-400 print-muted">
            گزارش تحلیلی روند رشد مهارت‌های صداسازی، گام، تلفظ و بیان در {totalCount} تمرین اخیر
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-full bg-[#101013] hover:bg-white/5 border border-white/10 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>پاک‌سازی تاریخچه</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-[#101013] border border-rose-500/40 rounded-full px-3 py-1 text-xs">
              <span className="text-rose-300">حذف شود؟</span>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="text-rose-400 font-bold hover:underline px-1.5 cursor-pointer"
              >
                بله
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-slate-400 hover:text-white px-1.5 cursor-pointer"
              >
                خیر
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold transition flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ / ذخیره PDF کارنامه</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 text-right">
        <div className="bg-[#101013] print-card border border-white/10 rounded-xl p-3.5">
          <span className="text-[11px] text-slate-400 print-muted block">تعداد ارزیابی‌ها</span>
          <span className="text-xl font-black text-white tabular-nums mt-1 block">{totalCount}</span>
        </div>
        <div className="bg-[#101013] print-card border border-white/10 rounded-xl p-3.5">
          <span className="text-[11px] text-slate-400 print-muted block">میانگین کل امتیازات</span>
          <span className="text-xl font-black text-[#FFD9A0] tabular-nums mt-1 block">{avgScore}%</span>
        </div>
        <div className="bg-[#101013] print-card border border-white/10 rounded-xl p-3.5">
          <span className="text-[11px] text-slate-400 print-muted block">بهترین امتیاز ثبت‌شده</span>
          <span className="text-xl font-black text-emerald-400 tabular-nums mt-1 block">{bestScore}%</span>
        </div>
        <div className="bg-[#101013] print-card border border-white/10 rounded-xl p-3.5">
          <span className="text-[11px] text-slate-400 print-muted block">رشد نسبت به اولین تمرین</span>
          <span
            className={`text-xl font-black tabular-nums mt-1 block ${
              delta >= 0 ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`}
          </span>
        </div>
      </div>

      {/* Interactive SVG Trend Chart */}
      <div className="relative z-10 bg-[#101013] print-card border border-white/10 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white">نمودار روند امتیازها (امتیاز کلی، گام/کوک و وضوح/تکنیک)</span>
          <div className="flex items-center gap-4 text-[11px] text-slate-300 print-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#F5B544] inline-block"></span>
              <span>امتیاز کلی</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-400 inline-block"></span>
              <span>گام / کوک</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block"></span>
              <span>تلفظ / تکنیک</span>
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[460px] h-52"
            role="img"
            aria-label="نمودار پیشرفت امتیاز ارزیابی صوتی"
          >
            <defs>
              <linearGradient id="navaChartArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5B544" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#F5B544" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines + 90 threshold */}
            {[25, 50, 75, 90, 100].map((val) => {
              const y = getY(val);
              const isRadioLine = val === 90;
              return (
                <g key={val}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke={isRadioLine ? '#FFD9A0' : '#94a3b8'}
                    strokeOpacity={isRadioLine ? 0.45 : 0.18}
                    strokeDasharray={isRadioLine ? '5 4' : undefined}
                    strokeWidth={1}
                  />
                  <text
                    x={padX - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill={isRadioLine ? '#FFD9A0' : '#94a3b8'}
                    className="font-mono"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#navaChartArea)" />}

            {ordered.length > 1 && (
              <>
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.75"
                  strokeOpacity="0.7"
                  points={pitchPoints}
                />
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.75"
                  strokeOpacity="0.7"
                  points={articPoints}
                />
                <polyline
                  fill="none"
                  stroke="#F5B544"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={overallPoints}
                />
              </>
            )}

            {ordered.map((item, idx) => {
              const cx = getX(idx);
              const cy = getY(item.score_overall);
              return (
                <g key={item.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={item.score_overall >= 90 ? 5.5 : 4.5}
                    fill={item.score_overall >= 90 ? '#10b981' : '#F5B544'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={cx}
                    y={cy - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#FFD9A0"
                    className="font-mono"
                  >
                    {item.score_overall}%
                  </text>
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#94a3b8"
                    className="font-mono"
                  >
                    #{idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Printable Session Table */}
      <div className="relative z-10 overflow-x-auto">
        <table className="w-full text-right text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 print-muted">
              <th className="py-2.5 px-2 font-semibold">ردیف</th>
              <th className="py-2.5 px-2 font-semibold">عنوان قطعه</th>
              <th className="py-2.5 px-2 font-semibold">گام/کوک</th>
              <th className="py-2.5 px-2 font-semibold">ریتم</th>
              <th className="py-2.5 px-2 font-semibold">تلفظ/تکنیک</th>
              <th className="py-2.5 px-2 font-semibold">احساس</th>
              <th className="py-2.5 px-2 font-semibold">امتیاز کل</th>
              <th className="py-2.5 px-2 font-semibold">تاریخ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {history.slice(0, 10).map((row, idx) => (
              <tr key={row.id}>
                <td className="py-2.5 px-2 font-mono tabular-nums text-slate-400 print-muted">
                  {idx + 1}
                </td>
                <td className="py-2.5 px-2 font-semibold text-white max-w-[190px] truncate">
                  <span className="inline-flex items-center gap-1.5">
                    <span>{row.title}</span>
                    {row.radioQualified && <Radio className="w-3 h-3 text-[#FFD9A0] shrink-0" />}
                  </span>
                </td>
                <td className="py-2.5 px-2 font-mono tabular-nums text-slate-300 print-muted">
                  {row.score_pitch}%
                </td>
                <td className="py-2.5 px-2 font-mono tabular-nums text-slate-300 print-muted">
                  {row.score_pacing}%
                </td>
                <td className="py-2.5 px-2 font-mono tabular-nums text-slate-300 print-muted">
                  {row.score_articulation}%
                </td>
                <td className="py-2.5 px-2 font-mono tabular-nums text-slate-300 print-muted">
                  {row.score_emotion}%
                </td>
                <td className="py-2.5 px-2 font-mono tabular-nums font-bold text-[#FFD9A0]">
                  {row.score_overall}%
                </td>
                <td className="py-2.5 px-2 text-slate-400 print-muted whitespace-nowrap">
                  {row.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
