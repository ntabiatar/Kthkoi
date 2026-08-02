// src/components/PropTracker.jsx
import React, { useState, useMemo, useContext, useCallback } from 'react';
import {
  Trophy,
  ShieldAlert,
  Target,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Percent,
  DollarSign,
  Activity,
  AlertTriangle,
  Zap,
  Loader2,
  BarChart3
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import {
  calculateProfitTargetProgress,
  calculateConsistencyScore,
  calculateTradingDays,
  calculateNetPnL,
  calculateBestWorstDay,
  calculateDaysBreached,
  calculateDrawdown
} from '../utils/calculations';
import { runMonteCarloSimulation, quickRiskAssessment } from '../utils/monteCarlo';
import { formatCurrency, formatPercent, formatDate } from '../utils/helpers';

export default function PropTracker({ trades, account }) {
  const { addToast } = useContext(AppContext);
  const [mcRunning, setMcRunning] = useState(false);
  const [mcProgress, setMcProgress] = useState(0);
  const [mcResults, setMcResults] = useState(null);

  const stats = useMemo(() => {
    if (!account) return null;

    const netPnL = calculateNetPnL(trades);
    const tradingDays = calculateTradingDays(trades);
    const bestWorstDay = calculateBestWorstDay(trades);
    const daysBreached = calculateDaysBreached(trades, account.dailyLossLimit);
    const { maxDrawdownPercent } = calculateDrawdown(trades, account.initialCapital || 0);

    const profitProgress = calculateProfitTargetProgress(
      account.currentEquity || account.initialCapital || 0,
      account.initialCapital || 0,
      account.profitTarget || 0
    );

    const consistencyScore = calculateConsistencyScore(trades, account.consistencyRuleCap || 30);

    const dailyLimitUsed = account.dailyLossLimit > 0
      ? Math.min(100, (Math.abs(bestWorstDay.worst) / account.dailyLossLimit) * 100)
      : 0;

    const drawdownProgress = account.maxTotalLoss > 0
      ? Math.min(100, (maxDrawdownPercent / account.maxTotalLoss) * 100)
      : 0;

    return {
      netPnL,
      tradingDays,
      bestWorstDay,
      daysBreached,
      maxDrawdownPercent,
      profitProgress,
      consistencyScore,
      dailyLimitUsed,
      drawdownProgress,
      minTradingDays: account.minTradingDays || 0,
      profitTarget: account.profitTarget || 0,
      maxDailyLoss: account.maxDailyLoss || 0,
      maxTotalLoss: account.maxTotalLoss || 0,
      consistencyCap: account.consistencyRuleCap || 30,
      dailyLossLimit: account.dailyLossLimit || 0
    };
  }, [trades, account]);

  const riskAssessment = useMemo(() => {
    return quickRiskAssessment(trades);
  }, [trades]);

  const runMonteCarlo = useCallback(async () => {
    if (trades.length < 5) {
      addToast('Need at least 5 trades for Monte Carlo simulation', 'warning');
      return;
    }

    setMcRunning(true);
    setMcProgress(0);
    setMcResults(null);

    try {
      const results = await runMonteCarloSimulation(
        trades,
        1000,
        100,
        (progress) => setMcProgress(progress)
      );
      setMcResults(results);
      addToast('Monte Carlo simulation complete', 'success');
    } catch (err) {
      addToast('Simulation failed', 'error');
    } finally {
      setMcRunning(false);
    }
  }, [trades, addToast]);

  if (!account) {
    return (
      <div className="empty-state border border-[#1f2937] rounded-xl bg-[#0b0e14]">
        <Trophy size={48} className="empty-state-icon" />
        <p className="empty-state-title">No Active Account</p>
        <p className="empty-state-desc">
          Select or create a trading account to view prop firm tracking and risk compliance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <DollarSign size={12} />
            Total PnL
          </div>
          <div className={`kpi-value ${(stats?.netPnL || 0) >= 0 ? 'green' : 'red'}`}>
            {formatCurrency(stats?.netPnL || 0)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <TrendingUp size={12} />
            Best Day
          </div>
          <div className="kpi-value green">
            {formatCurrency(stats?.bestWorstDay?.best || 0)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <TrendingDown size={12} />
            Worst Day
          </div>
          <div className="kpi-value red">
            {formatCurrency(stats?.bestWorstDay?.worst || 0)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <AlertTriangle size={12} />
            Days Breached
          </div>
          <div className={`kpi-value ${(stats?.daysBreached || 0) > 0 ? 'red' : 'green'}`}>
            {stats?.daysBreached || 0}
          </div>
        </div>
      </div>

      {/* Progress Bars */}
      <div className="card space-y-5">
        <h3 className="section-title text-sm">
          <Target size={16} className="text-[#d4af37]" />
          Prop Firm Progress & Compliance
        </h3>

        {/* Profit Target */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#e2e8f0]">Profit Target</span>
            <span className="text-sm font-bold text-[#d4af37]">
              {formatPercent(stats?.profitProgress || 0)} / {formatPercent(stats?.profitTarget || 0)}
            </span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill gold"
              style={{ width: `${Math.min(100, stats?.profitProgress || 0)}%` }}
            />
          </div>
        </div>

        {/* Consistency Score */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#e2e8f0]">Consistency Score</span>
            <span className="text-sm font-bold text-[#3b82f6]">
              {formatPercent(stats?.consistencyScore || 0)} (cap: {stats?.consistencyCap}%)
            </span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill blue"
              style={{ width: `${stats?.consistencyScore || 0}%` }}
            />
          </div>
          <p className="text-xs text-[#64748b] mt-1">
            Ensures no single day exceeds {stats?.consistencyCap}% of total profit
          </p>
        </div>

        {/* Trading Days */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#e2e8f0]">Trading Days</span>
            <span className="text-sm font-bold text-[#0ecb81]">
              {stats?.tradingDays || 0} / {stats?.minTradingDays || 0}
            </span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill green"
              style={{ width: `${stats?.minTradingDays > 0 ? Math.min(100, ((stats?.tradingDays || 0) / stats?.minTradingDays) * 100) : 0}%` }}
            />
          </div>
        </div>

        {/* Daily Loss Limit */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#e2e8f0]">Daily Loss Limit Usage</span>
            <span className="text-sm font-bold text-[#f6465d]">
              {formatPercent(stats?.dailyLimitUsed || 0)}
            </span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill red"
              style={{ width: `${Math.min(100, stats?.dailyLimitUsed || 0)}%` }}
            />
          </div>
          <p className="text-xs text-[#64748b] mt-1">
            Limit: {formatCurrency(stats?.dailyLossLimit || 0)} per day
          </p>
        </div>

        {/* Max Drawdown */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-[#e2e8f0]">Max Drawdown</span>
            <span className="text-sm font-bold text-[#f6465d]">
              {formatPercent(stats?.maxDrawdownPercent || 0)} / {formatPercent(stats?.maxTotalLoss || 0)}
            </span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill red"
              style={{ width: `${Math.min(100, stats?.drawdownProgress || 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="card">
        <h3 className="section-title text-sm mb-4">
          <ShieldAlert size={16} className="text-[#f6465d]" />
          Quick Risk Assessment
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-3 rounded-lg bg-[#05070a] border border-[#1f2937]">
            <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">Risk Score</p>
            <p className="text-2xl font-bold mt-1" style={{ color: riskAssessment.color }}>
              {riskAssessment.score}/100
            </p>
            <p className="text-xs mt-1" style={{ color: riskAssessment.color }}>
              {riskAssessment.label}
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-[#05070a] border border-[#1f2937]">
            <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">Win Rate</p>
            <p className="text-2xl font-bold text-[#3b82f6] mt-1">
              {formatPercent(riskAssessment.winRate)}
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-[#05070a] border border-[#1f2937]">
            <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">Avg R:R</p>
            <p className="text-2xl font-bold text-[#d4af37] mt-1">
              {riskAssessment.avgRR.toFixed(2)}:1
            </p>
          </div>
          <div className="text-center p-3 rounded-lg bg-[#05070a] border border-[#1f2937]">
            <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">Kelly %</p>
            <p className="text-2xl font-bold text-[#0ecb81] mt-1">
              {formatPercent(riskAssessment.kellyFraction * 100)}
            </p>
          </div>
        </div>
      </div>

      {/* Monte Carlo Simulation */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title text-sm !mb-0">
            <BarChart3 size={16} className="text-[#d4af37]" />
            Monte Carlo Simulation
          </h3>
          <button
            onClick={runMonteCarlo}
            disabled={mcRunning || trades.length < 5}
            className={`btn-primary text-sm py-1.5 px-3 ${mcRunning || trades.length < 5 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {mcRunning ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Zap size={14} />
                Run Simulation
              </>
            )}
          </button>
        </div>

        {trades.length < 5 && (
          <p className="text-sm text-[#64748b] text-center py-4">
            Record at least 5 trades to run Monte Carlo simulation.
          </p>
        )}

        {mcRunning && (
          <div className="py-6">
            <div className="flex items-center justify-center gap-3 mb-3">
              <Loader2 size={24} className="animate-spin text-[#d4af37]" />
              <span className="text-sm text-[#94a3b8]">Running 1,000 iterations...</span>
            </div>
            <div className="progress-bar-bg max-w-md mx-auto">
              <div
                className="progress-bar-fill gold"
                style={{ width: `${mcProgress}%` }}
              />
            </div>
            <p className="text-center text-xs text-[#64748b] mt-2">{mcProgress}% complete</p>
          </div>
        )}

        {mcResults && !mcRunning && (
          <div className="space-y-5">
            {/* Key Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-[#05070a] border border-[#1f2937] text-center">
                <p className="text-xs text-[#64748b] uppercase tracking-wider">Avg Max DD</p>
                <p className="text-lg font-bold text-[#f6465d]">{formatPercent(mcResults.averageMaxDrawdownPercent)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#05070a] border border-[#1f2937] text-center">
                <p className="text-xs text-[#64748b] uppercase tracking-wider">Worst Case DD</p>
                <p className="text-lg font-bold text-[#f6465d]">{formatPercent(mcResults.worstCaseDrawdown)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#05070a] border border-[#1f2937] text-center">
                <p className="text-xs text-[#64748b] uppercase tracking-wider">Prob. of Profit</p>
                <p className="text-lg font-bold text-[#0ecb81]">{formatPercent(mcResults.probabilityOfProfit)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#05070a] border border-[#1f2937] text-center">
                <p className="text-xs text-[#64748b] uppercase tracking-wider">Prob. of Ruin</p>
                <p className="text-lg font-bold text-[#f6465d]">{formatPercent(mcResults.probabilityOfRuin)}</p>
              </div>
            </div>

            {/* Drawdown Probabilities */}
            <div>
              <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">
                Drawdown Percentiles
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(mcResults.drawdownProbabilities).map(([percentile, value]) => (
                  <div key={percentile} className="p-2 rounded bg-[#05070a] border border-[#1f2937]">
                    <p className="text-[10px] text-[#64748b]">{percentile} percentile</p>
                    <p className="text-sm font-bold text-[#e2e8f0]">{formatPercent(value)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Breach Probabilities */}
            <div>
              <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">
                Drawdown Breach Probabilities
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.entries(mcResults.breachProbabilities).map(([threshold, prob]) => (
                  <div key={threshold} className="p-2 rounded bg-[#05070a] border border-[#1f2937]">
                    <p className="text-[10px] text-[#64748b]">{threshold}</p>
                    <p className={`text-sm font-bold ${prob > 20 ? 'text-[#f6465d]' : prob > 5 ? 'text-[#d4af37]' : 'text-[#0ecb81]'}`}>
                      {formatPercent(prob)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Final Equity Stats */}
            <div>
              <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">
                Final Equity Distribution (per 100k start)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(mcResults.finalEquityStats).map(([stat, value]) => (
                  <div key={stat} className="p-2 rounded bg-[#05070a] border border-[#1f2937]">
                    <p className="text-[10px] text-[#64748b]">{stat}</p>
                    <p className="text-sm font-bold text-[#e2e8f0]">
                      {typeof value === 'number' ? formatCurrency(value) : value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
