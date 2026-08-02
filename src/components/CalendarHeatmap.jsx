// src/components/CalendarHeatmap.jsx
import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  Percent,
  Zap
} from 'lucide-react';
import {
  getCalendarData,
  calculateSharpeRatio,
  calculateNetPnL,
  calculateTradingDays,
  calculateBestWorstDay
} from '../utils/calculations';
import { formatCurrency, formatPercent, getMonthName, getShortDayName, getFirstDayOfMonth, getDaysInMonth } from '../utils/helpers';

export default function CalendarHeatmap({ trades, account }) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);

  const calendarData = useMemo(() => {
    return getCalendarData(trades, currentYear, currentMonth);
  }, [trades, currentYear, currentMonth]);

  const monthStats = useMemo(() => {
    const monthTrades = trades.filter((t) => {
      const [year, month] = t.date.split('-').map(Number);
      return year === currentYear && month === currentMonth;
    });

    if (monthTrades.length === 0) {
      return {
        activeDays: 0,
        avgDailyPnL: 0,
        tradedAvgPnL: 0,
        sharpeRatio: 0,
        gainToPnL: 0,
        netPortfolioYield: 0
      };
    }

    const dailyPnL = {};
    monthTrades.forEach((t) => {
      if (!dailyPnL[t.date]) dailyPnL[t.date] = 0;
      dailyPnL[t.date] += t.pnl || 0;
    });

    const activeDays = Object.keys(dailyPnL).length;
    const dailyValues = Object.values(dailyPnL);
    const totalPnL = dailyValues.reduce((sum, v) => sum + v, 0);
    const avgDailyPnL = totalPnL / (getDaysInMonth(currentYear, currentMonth) || 30);
    const tradedAvgPnL = totalPnL / activeDays;

    const sharpe = calculateSharpeRatio(monthTrades, account?.initialCapital || 0);

    const grossProfit = dailyValues.filter((v) => v > 0).reduce((sum, v) => sum + v, 0);
    const grossLoss = Math.abs(dailyValues.filter((v) => v < 0).reduce((sum, v) => sum + v, 0));
    const gainToPnL = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

    const initialCapital = account?.initialCapital || 1;
    const netPortfolioYield = (totalPnL / initialCapital) * 100;

    return {
      activeDays,
      avgDailyPnL,
      tradedAvgPnL,
      sharpeRatio: sharpe,
      gainToPnL: gainToPnL === Infinity ? '∞' : gainToPnL,
      netPortfolioYield
    };
  }, [trades, currentYear, currentMonth, account]);

  const maxAbsPnL = useMemo(() => {
    const values = Object.values(calendarData).map((d) => Math.abs(d.pnl));
    return values.length > 0 ? Math.max(...values) : 0;
  }, [calendarData]);

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const getDayColor = (pnl) => {
    if (pnl === 0) return 'heatmap-day neutral';
    if (pnl > 0) return 'heatmap-day profit';
    return 'heatmap-day loss';
  };

  const getDayIntensity = (pnl) => {
    if (maxAbsPnL === 0) return {};
    const intensity = Math.min(1, Math.abs(pnl) / maxAbsPnL);
    if (pnl > 0) {
      return { backgroundColor: `rgba(14, 203, 129, ${0.1 + intensity * 0.5})` };
    }
    return { backgroundColor: `rgba(246, 70, 93, ${0.1 + intensity * 0.5})` };
  };

  // Build calendar grid
  const weeks = [];
  let currentWeek = [];

  // Empty cells for days before the 1st
  for (let i = 0; i < firstDay; i++) {
    currentWeek.push(null);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push(null);
    }
    weeks.push(currentWeek);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#e2e8f0] flex items-center gap-2">
          <CalendarDays size={20} className="text-[#d4af37]" />
          Performance Calendar
        </h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-lg border border-[#1f2937] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-[#374151] transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="text-center min-w-[140px]">
            <p className="text-sm font-bold text-[#e2e8f0]">
              {getMonthName(currentMonth)} {currentYear}
            </p>
          </div>
          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg border border-[#1f2937] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-[#374151] transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="card">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div key={day} className="text-center text-xs font-semibold text-[#64748b] uppercase tracking-wider py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Weeks */}
        <div className="space-y-1">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-cols-7 gap-1">
              {week.map((day, dayIdx) => {
                if (day === null) {
                  return <div key={dayIdx} className="aspect-square" />;
                }

                const dayData = calendarData[day];
                const pnl = dayData?.pnl || 0;
                const isToday =
                  today.getDate() === day &&
                  today.getMonth() + 1 === currentMonth &&
                  today.getFullYear() === currentYear;

                return (
                  <div
                    key={dayIdx}
                    className={`${getDayColor(pnl)} relative`}
                    style={getDayIntensity(pnl)}
                  >
                    {/* Day number */}
                    <span
                      className={`absolute top-1 left-1.5 text-[10px] font-bold ${
                        isToday ? 'text-[#d4af37]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {day}
                    </span>

                    {/* Today indicator */}
                    {isToday && (
                      <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
                    )}

                    {/* Day content */}
                    {dayData && (
                      <div className="flex flex-col items-center justify-center h-full pt-4 pb-1 px-1">
                        <span
                          className={`text-xs font-bold ${
                            pnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                          }`}
                        >
                          {pnl >= 0 ? '+' : ''}
                          {formatCurrency(pnl, 0)}
                        </span>
                        <span className="text-[9px] text-[#64748b] mt-0.5">
                          {dayData.trades} trade{dayData.trades !== 1 ? 's' : ''}
                        </span>
                        <span className="text-[9px] text-[#64748b]">
                          {dayData.symbolCount} sym
                        </span>
                        <span className="text-[9px] text-[#64748b]">
                          {dayData.winRate.toFixed(0)}% WR
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-[#1f2937]">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-[rgba(14,203,129,0.3)] border border-[rgba(14,203,129,0.5)]" />
            <span className="text-xs text-[#64748b]">Profit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-[#111827] border border-[#1f2937]" />
            <span className="text-xs text-[#64748b]">No Trades</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-[rgba(246,70,93,0.3)] border border-[rgba(246,70,93,0.5)]" />
            <span className="text-xs text-[#64748b]">Loss</span>
          </div>
        </div>
      </div>

      {/* Bottom Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Active Days</p>
          <p className="text-lg font-bold text-[#e2e8f0] mt-1">{monthStats.activeDays}</p>
        </div>
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Avg Daily PnL</p>
          <p className={`text-lg font-bold mt-1 ${monthStats.avgDailyPnL >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
            {formatCurrency(monthStats.avgDailyPnL)}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Traded Avg PnL</p>
          <p className={`text-lg font-bold mt-1 ${monthStats.tradedAvgPnL >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
            {formatCurrency(monthStats.tradedAvgPnL)}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Sharpe Ratio</p>
          <p className="text-lg font-bold text-[#d4af37] mt-1">{monthStats.sharpeRatio.toFixed(2)}</p>
        </div>
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Gain-to-PnL</p>
          <p className="text-lg font-bold text-[#3b82f6] mt-1">
            {monthStats.gainToPnL === '∞' ? '∞' : typeof monthStats.gainToPnL === 'number' ? monthStats.gainToPnL.toFixed(2) : '0.00'}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-[10px] text-[#64748b] uppercase tracking-wider font-semibold">Net Yield</p>
          <p className={`text-lg font-bold mt-1 ${monthStats.netPortfolioYield >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
            {formatPercent(monthStats.netPortfolioYield)}
          </p>
        </div>
      </div>
    </div>
  );
}
