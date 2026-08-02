// src/utils/calculations.js

/**
* Returns an array of daily PnL values from trades.
* Groups trades by date and sums their PnL.
*/
export function getDailyPnLValues(trades) {
  if (!trades || trades.length === 0) return [];
  
  const dailyMap = {};
  trades.forEach((trade) => {
    const date = trade.date;
    if (!dailyMap[date]) {
      dailyMap[date] = 0;
    }
    dailyMap[date] += trade.pnl || 0;
  });
  
  return Object.values(dailyMap).sort((a, b) => a - b);
  }
  
  /**
  * Returns the PnL for a specific date (YYYY-MM-DD).
  */
  export function calculateDailyPnL(trades, dateStr) {
  if (!trades || trades.length === 0) return 0;
  return trades
    .filter((t) => t.date === dateStr)
    .reduce((sum, t) => sum + (t.pnl || 0), 0);
  }
  
  /**
  * Returns an array of individual trade returns (PnL) sorted chronologically.
  */
  export function getTradeReturns(trades) {
  if (!trades || trades.length === 0) return [];
  return trades
    .slice()
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((t) => t.pnl || 0);
  }
  
  /**
  * Returns an array of cumulative equity values over time.
  */
  export function getEquityCurve(trades, initialCapital = 0) {
  if (!trades || trades.length === 0) {
    return [{ date: new Date().toISOString().split('T')[0], equity: initialCapital }];
  }
  
  const sorted = trades
    .slice()
    .sort((a, b) => {
      const dateTimeA = a.date + 'T' + (a.time || '00:00');
      const dateTimeB = b.date + 'T' + (b.time || '00:00');
      return new Date(dateTimeA) - new Date(dateTimeB);
    });
  
  let equity = initialCapital;
  const curve = [];
  
  sorted.forEach((trade) => {
    equity += trade.pnl || 0;
    curve.push({
      date: trade.date,
      time: trade.time,
      equity: parseFloat(equity.toFixed(2)),
      pnl: trade.pnl || 0,
      symbol: trade.symbol,
      direction: trade.direction
    });
  });
  
  return curve;
  }
  
  /**
  * Maximum Drawdown (MDD) — returns both dollar and percentage values.
  */
  export function calculateDrawdown(trades, initialCapital = 0) {
  const equityCurve = getEquityCurve(trades, initialCapital);
  if (equityCurve.length === 0) {
    return { maxDrawdown: 0, maxDrawdownPercent: 0, peak: initialCapital, trough: initialCapital };
  }
  
  let peak = equityCurve[0].equity;
  let trough = equityCurve[0].equity;
  let maxDrawdown = 0;
  let maxDrawdownPercent = 0;
  
  equityCurve.forEach((point) => {
    if (point.equity > peak) {
      peak = point.equity;
      trough = point.equity;
    }
    if (point.equity < trough) {
      trough = point.equity;
    }
  
    const dd = peak - trough;
    const ddPercent = peak > 0 ? (dd / peak) * 100 : 0;
  
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
    }
    if (ddPercent > maxDrawdownPercent) {
      maxDrawdownPercent = ddPercent;
    }
  });
  
  return {
    maxDrawdown: parseFloat(maxDrawdown.toFixed(2)),
    maxDrawdownPercent: parseFloat(maxDrawdownPercent.toFixed(2)),
    peak: parseFloat(peak.toFixed(2)),
    trough: parseFloat(trough.toFixed(2))
  };
  }
  
  /**
  * Sharpe Ratio — risk-adjusted return using daily returns.
  * Assumes risk-free rate = 0 for simplicity (trader's perspective).
  */
  export function calculateSharpeRatio(trades, initialCapital = 0) {
  const dailyPnL = getDailyPnLValues(trades);
  if (dailyPnL.length < 2) return 0;
  
  const mean = dailyPnL.reduce((sum, val) => sum + val, 0) / dailyPnL.length;
  const variance = dailyPnL.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyPnL.length;
  const stdDev = Math.sqrt(variance);
  
  if (stdDev === 0) return 0;
  
  // Annualized Sharpe (assuming ~252 trading days)
  const sharpe = (mean / stdDev) * Math.sqrt(252);
  
  return parseFloat(sharpe.toFixed(4));
  }
  
  /**
  * Sortino Ratio — downside deviation only (negative returns).
  */
  export function calculateSortinoRatio(trades) {
  const dailyPnL = getDailyPnLValues(trades);
  if (dailyPnL.length < 2) return 0;
  
  const mean = dailyPnL.reduce((sum, val) => sum + val, 0) / dailyPnL.length;
  const negativeReturns = dailyPnL.filter((r) => r < 0);
  
  if (negativeReturns.length === 0) return mean > 0 ? Infinity : 0;
  
  const downsideVariance = negativeReturns.reduce((sum, val) => sum + Math.pow(val, 2), 0) / negativeReturns.length;
  const downsideDev = Math.sqrt(downsideVariance);
  
  if (downsideDev === 0) return 0;
  
  const sortino = (mean / downsideDev) * Math.sqrt(252);
  
  return parseFloat(sortino.toFixed(4));
  }
  
  /**
  * Calmar Ratio — annualized return divided by max drawdown.
  */
  export function calculateCalmarRatio(trades, initialCapital = 0) {
  const { maxDrawdownPercent } = calculateDrawdown(trades, initialCapital);
  if (maxDrawdownPercent <= 0) return 0;
  
  const equityCurve = getEquityCurve(trades, initialCapital);
  if (equityCurve.length < 2) return 0;
  
  const startEquity = equityCurve[0].equity;
  const endEquity = equityCurve[equityCurve.length - 1].equity;
  const totalReturn = startEquity > 0 ? ((endEquity - startEquity) / startEquity) * 100 : 0;
  
  // Estimate annualized return based on number of trading days
  const uniqueDays = new Set(trades.map((t) => t.date)).size;
  const years = uniqueDays / 252;
  const annualizedReturn = years > 0 ? totalReturn / years : totalReturn;
  
  const calmar = annualizedReturn / maxDrawdownPercent;
  
  return parseFloat(calmar.toFixed(4));
  }
  
  /**
  * Recovery Factor — total net profit divided by max drawdown.
  */
  export function calculateRecoveryFactor(trades, initialCapital = 0) {
  const netProfit = trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const { maxDrawdown } = calculateDrawdown(trades, initialCapital);
  
  if (maxDrawdown <= 0) return netProfit > 0 ? Infinity : 0;
  
  const recoveryFactor = netProfit / maxDrawdown;
  
  return parseFloat(recoveryFactor.toFixed(4));
  }
  
  /**
  * System Quality Number (SQN) — Van Tharp's formula using R-multiples.
  * We approximate R-multiples as PnL / |Risk USD| per trade.
  */
  export function calculateSQN(trades) {
  if (!trades || trades.length < 30) return 0;
  
  const rMultiples = trades
    .map((t) => {
      const riskUSD = Math.abs(t.riskUSD || t.stopDistance || 1);
      return riskUSD > 0 ? (t.pnl || 0) / riskUSD : 0;
    })
    .filter((r) => isFinite(r));
  
  if (rMultiples.length < 5) return 0;
  
  const meanR = rMultiples.reduce((sum, r) => sum + r, 0) / rMultiples.length;
  const variance = rMultiples.reduce((sum, r) => sum + Math.pow(r - meanR, 2), 0) / rMultiples.length;
  const stdDev = Math.sqrt(variance);
  
  if (stdDev === 0) return 0;
  
  const sqn = (meanR / stdDev) * Math.sqrt(rMultiples.length);
  
  return parseFloat(sqn.toFixed(4));
  }
  
  /**
  * Expectancy — average R-multiple per trade.
  */
  export function calculateExpectancy(trades) {
  if (!trades || trades.length === 0) return 0;
  
  const rMultiples = trades
    .map((t) => {
      const riskUSD = Math.abs(t.riskUSD || t.stopDistance || 1);
      return riskUSD > 0 ? (t.pnl || 0) / riskUSD : 0;
    })
    .filter((r) => isFinite(r));
  
  if (rMultiples.length === 0) return 0;
  
  const expectancy = rMultiples.reduce((sum, r) => sum + r, 0) / rMultiples.length;
  
  return parseFloat(expectancy.toFixed(4));
  }
  
  /**
  * Win Rate — percentage of winning trades.
  */
  export function calculateWinRate(trades) {
  if (!trades || trades.length === 0) return 0;
  const winners = trades.filter((t) => (t.pnl || 0) > 0).length;
  return parseFloat(((winners / trades.length) * 100).toFixed(2));
  }
  
  /**
  * Profit Factor — gross profit / gross loss.
  */
  export function calculateProfitFactor(trades) {
  if (!trades || trades.length === 0) return 0;
  
  const grossProfit = trades
    .filter((t) => (t.pnl || 0) > 0)
    .reduce((sum, t) => sum + (t.pnl || 0), 0);
  
  const grossLoss = Math.abs(
    trades
      .filter((t) => (t.pnl || 0) < 0)
      .reduce((sum, t) => sum + (t.pnl || 0), 0)
  );
  
  if (grossLoss === 0) return grossProfit > 0 ? Infinity : 0;
  
  return parseFloat((grossProfit / grossLoss).toFixed(4));
  }
  
  /**
  * Average Win / Average Loss.
  */
  export function calculateAvgWinLoss(trades) {
  if (!trades || trades.length === 0) return { avgWin: 0, avgLoss: 0, ratio: 0 };
  
  const winners = trades.filter((t) => (t.pnl || 0) > 0);
  const losers = trades.filter((t) => (t.pnl || 0) < 0);
  
  const avgWin = winners.length > 0 ? winners.reduce((sum, t) => sum + (t.pnl || 0), 0) / winners.length : 0;
  const avgLoss = losers.length > 0 ? Math.abs(losers.reduce((sum, t) => sum + (t.pnl || 0), 0) / losers.length) : 0;
  
  const ratio = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? Infinity : 0;
  
  return {
    avgWin: parseFloat(avgWin.toFixed(2)),
    avgLoss: parseFloat(avgLoss.toFixed(2)),
    ratio: parseFloat(ratio.toFixed(4))
  };
  }
  
  /**
  * Best and Worst single trade.
  */
  export function calculateBestWorstTrade(trades) {
  if (!trades || trades.length === 0) return { best: 0, worst: 0 };
  
  const pnls = trades.map((t) => t.pnl || 0);
  return {
    best: parseFloat(Math.max(...pnls).toFixed(2)),
    worst: parseFloat(Math.min(...pnls).toFixed(2))
  };
  }
  
  /**
  * Net PnL.
  */
  export function calculateNetPnL(trades) {
  if (!trades || trades.length === 0) return 0;
  return parseFloat(trades.reduce((sum, t) => sum + (t.pnl || 0), 0).toFixed(2));
  }
  
  /**
  * Total commission paid.
  */
  export function calculateTotalCommission(trades) {
  if (!trades || trades.length === 0) return 0;
  return parseFloat(trades.reduce((sum, t) => sum + (t.commission || 0), 0).toFixed(2));
  }
  
  /**
  * Number of trading days.
  */
  export function calculateTradingDays(trades) {
  if (!trades || trades.length === 0) return 0;
  return new Set(trades.map((t) => t.date)).size;
  }
  
  /**
  * Best day / Worst day PnL.
  */
  export function calculateBestWorstDay(trades) {
  if (!trades || trades.length === 0) return { best: 0, worst: 0, bestDate: '', worstDate: '' };
  
  const dailyMap = {};
  trades.forEach((t) => {
    if (!dailyMap[t.date]) dailyMap[t.date] = 0;
    dailyMap[t.date] += t.pnl || 0;
  });
  
  let best = -Infinity;
  let worst = Infinity;
  let bestDate = '';
  let worstDate = '';
  
  Object.entries(dailyMap).forEach(([date, pnl]) => {
    if (pnl > best) {
      best = pnl;
      bestDate = date;
    }
    if (pnl < worst) {
      worst = pnl;
      worstDate = date;
    }
  });
  
  return {
    best: parseFloat(best.toFixed(2)),
    worst: parseFloat(worst.toFixed(2)),
    bestDate,
    worstDate
  };
  }
  
  /**
  * Days where daily loss limit was breached.
  */
  export function calculateDaysBreached(trades, dailyLossLimit) {
  if (!trades || trades.length === 0 || !dailyLossLimit || dailyLossLimit <= 0) return 0;
  
  const dailyMap = {};
  trades.forEach((t) => {
    if (!dailyMap[t.date]) dailyMap[t.date] = 0;
    dailyMap[t.date] += t.pnl || 0;
  });
  
  return Object.values(dailyMap).filter((pnl) => pnl <= -dailyLossLimit).length;
  }
  
  /**
  * Consistency Score — max single day profit as % of total profit.
  * Returns 0-100 where 100 = perfectly consistent (no single day > cap%).
  */
  export function calculateConsistencyScore(trades, consistencyCapPercent = 30) {
  if (!trades || trades.length === 0) return 100;
  
  const totalProfit = trades.filter((t) => (t.pnl || 0) > 0).reduce((sum, t) => sum + (t.pnl || 0), 0);
  if (totalProfit <= 0) return 100;
  
  const dailyMap = {};
  trades.forEach((t) => {
    if (!dailyMap[t.date]) dailyMap[t.date] = 0;
    dailyMap[t.date] += t.pnl || 0;
  });
  
  const dailyProfits = Object.values(dailyMap).filter((p) => p > 0);
  if (dailyProfits.length === 0) return 100;
  
  const maxDayProfit = Math.max(...dailyProfits);
  const maxDayPercent = (maxDayProfit / totalProfit) * 100;
  
  // Score: 100 if max day <= cap, linearly decreases as it exceeds
  const score = Math.max(0, 100 - ((maxDayPercent - consistencyCapPercent) / consistencyCapPercent) * 100);
  return Math.min(100, parseFloat(score.toFixed(2)));
  }
  
  /**
  * Profit Target Progress — current equity vs target.
  */
  export function calculateProfitTargetProgress(currentEquity, initialCapital, profitTargetPercent) {
  if (!initialCapital || initialCapital <= 0 || !profitTargetPercent) return 0;
  
  const targetEquity = initialCapital * (1 + profitTargetPercent / 100);
  const progress = ((currentEquity - initialCapital) / (targetEquity - initialCapital)) * 100;
  
  return parseFloat(Math.max(0, Math.min(100, progress)).toFixed(2));
  }
  
  /**
  * Setup Performance summary.
  */
  export function calculateSetupPerformance(trades) {
  if (!trades || trades.length === 0) return [];
  
  const setupMap = {};
  trades.forEach((t) => {
    const setup = t.setup || 'Unspecified';
    if (!setupMap[setup]) {
      setupMap[setup] = { setup, count: 0, wins: 0, totalPnL: 0, totalRR: 0, rrCount: 0 };
    }
    setupMap[setup].count += 1;
    if ((t.pnl || 0) > 0) setupMap[setup].wins += 1;
    setupMap[setup].totalPnL += t.pnl || 0;
    if (t.realizedRR && t.realizedRR !== 0) {
      setupMap[setup].totalRR += t.realizedRR;
      setupMap[setup].rrCount += 1;
    }
  });
  
  return Object.values(setupMap)
    .map((s) => ({
      setup: s.setup,
      count: s.count,
      winRate: parseFloat(((s.wins / s.count) * 100).toFixed(2)),
      totalPnL: parseFloat(s.totalPnL.toFixed(2)),
      avgRR: s.rrCount > 0 ? parseFloat((s.totalRR / s.rrCount).toFixed(2)) : 0
    }))
    .sort((a, b) => b.totalPnL - a.totalPnL);
  }
  
  /**
  * Calendar day data aggregation.
  */
  export function getCalendarData(trades, year, month) {
  if (!trades || trades.length === 0) return {};
  
  const data = {};
  trades.forEach((t) => {
    const [tYear, tMonth] = t.date.split('-').map(Number);
    if (tYear === year && tMonth === month) {
      const day = parseInt(t.date.split('-')[2]);
      if (!data[day]) {
        data[day] = { pnl: 0, trades: 0, symbols: new Set(), volume: 0, wins: 0 };
      }
      data[day].pnl += t.pnl || 0;
      data[day].trades += 1;
      data[day].symbols.add(t.symbol);
      data[day].volume += Math.abs(t.manualLots || t.computedLots || 0);
      if ((t.pnl || 0) > 0) data[day].wins += 1;
    }
  });
  
  // Convert Sets to counts
  Object.keys(data).forEach((day) => {
    data[day].symbolCount = data[day].symbols.size;
    data[day].symbols = Array.from(data[day].symbols);
    data[day].winRate = data[day].trades > 0 ? parseFloat(((data[day].wins / data[day].trades) * 100).toFixed(2)) : 0;
    data[day].pnl = parseFloat(data[day].pnl.toFixed(2));
  });
  
  return data;
  }
  
  /**
  * Blended entry price from scale-in entries.
  */
  export function calculateBlendedEntry(scaleInEntries) {
  if (!scaleInEntries || scaleInEntries.length === 0) return 0;
  
  let totalLots = 0;
  let weightedSum = 0;
  
  scaleInEntries.forEach((entry) => {
    const lots = parseFloat(entry.lots) || 0;
    const price = parseFloat(entry.price) || 0;
    totalLots += lots;
    weightedSum += lots * price;
  });
  
  return totalLots > 0 ? parseFloat((weightedSum / totalLots).toFixed(5)) : 0;
  }
  
  /**
  * Blended exit price from scale-out exits.
  */
  export function calculateBlendedExit(scaleOutExits) {
  if (!scaleOutExits || scaleOutExits.length === 0) return 0;
  
  let totalLots = 0;
  let weightedSum = 0;
  
  scaleOutExits.forEach((exit) => {
    const lots = parseFloat(exit.lots) || 0;
    const price = parseFloat(exit.price) || 0;
    totalLots += lots;
    weightedSum += lots * price;
  });
  
  return totalLots > 0 ? parseFloat((weightedSum / totalLots).toFixed(5)) : 0;
  }
  
  /**
  * Realized R:R from blended prices and stop distance.
  */
  export function calculateRealizedRR(entryPrice, exitPrice, stopDistance, direction) {
  const entry = parseFloat(entryPrice) || 0;
  const exit = parseFloat(exitPrice) || 0;
  const stop = parseFloat(stopDistance) || 0;
  
  if (entry === 0 || stop === 0) return 0;
  
  const priceDiff = direction === 'Sell' ? entry - exit : exit - entry;
  const rr = priceDiff / stop;
  
  return parseFloat(rr.toFixed(4));
  }
  
  /**
  * Position sizer: compute lots from risk parameters.
  */
  export function computeLots(accountEquity, riskPercent, stopDistancePips, pipValue = 10) {
  const equity = parseFloat(accountEquity) || 0;
  const riskPct = parseFloat(riskPercent) || 0;
  const stopPips = parseFloat(stopDistancePips) || 0;
  
  if (equity <= 0 || riskPct <= 0 || stopPips <= 0 || pipValue <= 0) return 0;
  
  const riskUSD = equity * (riskPct / 100);
  const lots = riskUSD / (stopPips * pipValue);
  
  return parseFloat(lots.toFixed(2));
  }
  
  /**
  * Notional exposure.
  */
  export function calculateNotionalExposure(lots, entryPrice) {
  const l = parseFloat(lots) || 0;
  const price = parseFloat(entryPrice) || 0;
  // Standard forex: 1 lot = 100,000 units
  return parseFloat((l * 100000 * price).toFixed(2));
  }
  
  /**
  * Margin requirement (assuming 1:30 leverage).
  */
  export function calculateMargin(notionalExposure, leverage = 30) {
  const exposure = parseFloat(notionalExposure) || 0;
  if (exposure <= 0 || leverage <= 0) return 0;
  return parseFloat((exposure / leverage).toFixed(2));
  }
  
  /**
  * Breakeven price including spread and commission.
  */
  export function calculateBreakeven(entryPrice, spread, commission, lots, direction) {
  const entry = parseFloat(entryPrice) || 0;
  const spr = parseFloat(spread) || 0;
  const comm = parseFloat(commission) || 0;
  const l = parseFloat(lots) || 0;
  
  if (entry === 0 || l === 0) return 0;
  
  // Approximate: commission per lot in pips equivalent
  const commPips = comm / (l * 10); // rough approximation
  const totalCostPips = spr + commPips;
  
  if (direction === 'Buy') {
    return parseFloat((entry + totalCostPips * 0.0001).toFixed(5));
  } else {
    return parseFloat((entry - totalCostPips * 0.0001).toFixed(5));
  }
  }
  
  /**
  * Recovery percentage needed to get back to breakeven from current drawdown.
  */
  export function calculateRecoveryPercent(currentEquity, peakEquity) {
  const current = parseFloat(currentEquity) || 0;
  const peak = parseFloat(peakEquity) || 0;
  
  if (peak <= 0 || current >= peak) return 0;
  
  const drawdown = peak - current;
  const recovery = (drawdown / current) * 100;
  
  return parseFloat(recovery.toFixed(2));
  }
  
  /**
  * All-in-one dashboard KPI calculator.
  */
  export function calculateAllKPIs(trades, initialCapital = 0) {
  return {
    netPnL: calculateNetPnL(trades),
    winRate: calculateWinRate(trades),
    profitFactor: calculateProfitFactor(trades),
    expectancy: calculateExpectancy(trades),
    avgWinLoss: calculateAvgWinLoss(trades),
    bestWorstTrade: calculateBestWorstTrade(trades),
    sharpeRatio: calculateSharpeRatio(trades, initialCapital),
    sortinoRatio: calculateSortinoRatio(trades),
    calmarRatio: calculateCalmarRatio(trades, initialCapital),
    recoveryFactor: calculateRecoveryFactor(trades, initialCapital),
    sqn: calculateSQN(trades),
    maxDrawdown: calculateDrawdown(trades, initialCapital),
    tradingDays: calculateTradingDays(trades),
    totalCommission: calculateTotalCommission(trades),
    bestWorstDay: calculateBestWorstDay(trades),
    equityCurve: getEquityCurve(trades, initialCapital),
    setupPerformance: calculateSetupPerformance(trades)
  };
  }
  