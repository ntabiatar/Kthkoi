// src/utils/monteCarlo.js

/**
* Runs a Monte Carlo simulation over the user's historical trade distribution.
* Simulates N iterations of trade sequences to project drawdown probabilities.
*
* @param {Array} trades - Historical trades array
* @param {number} iterations - Number of Monte Carlo iterations (default: 1000)
* @param {number} tradesPerIteration - Trades to simulate per iteration (default: 100)
* @param {Function} onProgress - Callback(progressPercent) for loading indicators
* @returns {Promise<Object>} Simulation results with drawdown probabilities
*/
export async function runMonteCarloSimulation(
  trades,
  iterations = 1000,
  tradesPerIteration = 100,
  onProgress = null
 ) {
  return new Promise((resolve) => {
    // Allow UI thread to breathe between chunks
    const CHUNK_SIZE = 50;
 
    // Derive historical distribution parameters
    const winners = trades.filter((t) => (t.pnl || 0) > 0);
    const losers = trades.filter((t) => (t.pnl || 0) < 0);
 
    const winRate = trades.length > 0 ? winners.length / trades.length : 0.5;
 
    const avgWin =
      winners.length > 0
        ? winners.reduce((sum, t) => sum + (t.pnl || 0), 0) / winners.length
        : 0;
 
    const avgLoss =
      losers.length > 0
        ? Math.abs(losers.reduce((sum, t) => sum + (t.pnl || 0), 0) / losers.length)
        : 0;
 
    const avgRR =
      avgLoss > 0 ? parseFloat((avgWin / avgLoss).toFixed(4)) : avgWin > 0 ? Infinity : 1;
 
    // If no trade history, use conservative defaults
    const effectiveWinRate = trades.length > 0 ? winRate : 0.5;
    const effectiveAvgWin = trades.length > 0 ? avgWin : 100;
    const effectiveAvgLoss = trades.length > 0 ? avgLoss : 100;
 
    const results = {
      iterations: [],
      maxDrawdowns: [],
      maxDrawdownPercents: [],
      finalEquities: [],
      winRate: parseFloat((effectiveWinRate * 100).toFixed(2)),
      avgRR: avgRR === Infinity ? '∞' : avgRR,
      avgWin: parseFloat(effectiveAvgWin.toFixed(2)),
      avgLoss: parseFloat(effectiveAvgLoss.toFixed(2)),
      totalTradesSimulated: iterations * tradesPerIteration
    };
 
    let completedIterations = 0;
 
    function runChunk() {
      const chunkEnd = Math.min(completedIterations + CHUNK_SIZE, iterations);
 
      for (let i = completedIterations; i < chunkEnd; i++) {
        let equity = 100000; // Start with arbitrary 100k base for percentage calc
        const initialEquity = equity;
        let peak = equity;
        let maxDD = 0;
        let maxDDPercent = 0;
        const equityCurve = [equity];
 
        for (let t = 0; t < tradesPerIteration; t++) {
          // Determine if this simulated trade is a win
          const isWin = Math.random() < effectiveWinRate;
 
          // Add some randomness to the outcome (±20% variance)
          const variance = 0.8 + Math.random() * 0.4;
          const tradePnL = isWin
            ? effectiveAvgWin * variance
            : -effectiveAvgLoss * variance;
 
          equity += tradePnL;
          equityCurve.push(equity);
 
          if (equity > peak) {
            peak = equity;
          }
 
          const currentDD = peak - equity;
          const currentDDPercent = peak > 0 ? (currentDD / peak) * 100 : 0;
 
          if (currentDD > maxDD) {
            maxDD = currentDD;
          }
          if (currentDDPercent > maxDDPercent) {
            maxDDPercent = currentDDPercent;
          }
        }
 
        results.iterations.push({
          finalEquity: parseFloat(equity.toFixed(2)),
          maxDrawdown: parseFloat(maxDD.toFixed(2)),
          maxDrawdownPercent: parseFloat(maxDDPercent.toFixed(2)),
          equityCurve: equityCurve.map((e) => parseFloat(e.toFixed(2)))
        });
 
        results.maxDrawdowns.push(maxDD);
        results.maxDrawdownPercents.push(maxDDPercent);
        results.finalEquities.push(equity);
      }
 
      completedIterations = chunkEnd;
 
      if (onProgress) {
        onProgress(Math.round((completedIterations / iterations) * 100));
      }
 
      if (completedIterations < iterations) {
        setTimeout(runChunk, 0);
      } else {
        // All iterations complete — compute statistics
        finalizeResults(results, initialEquity);
        resolve(results);
      }
    }
 
    runChunk();
  });
 }
 
 /**
 * Computes percentile statistics and drawdown probability bands.
 */
 function finalizeResults(results, initialEquity) {
  const ddPercents = results.maxDrawdownPercents.slice().sort((a, b) => a - b);
  const finalEquities = results.finalEquities.slice().sort((a, b) => a - b);
 
  // Percentile helpers
  const percentile = (arr, p) => {
    const index = Math.floor((p / 100) * (arr.length - 1));
    return arr[Math.min(index, arr.length - 1)];
  };
 
  // Drawdown probability bands
  results.drawdownProbabilities = {
    '5%': parseFloat(percentile(ddPercents, 5).toFixed(2)),
    '10%': parseFloat(percentile(ddPercents, 10).toFixed(2)),
    '25%': parseFloat(percentile(ddPercents, 25).toFixed(2)),
    '50%': parseFloat(percentile(ddPercents, 50).toFixed(2)),
    '75%': parseFloat(percentile(ddPercents, 75).toFixed(2)),
    '90%': parseFloat(percentile(ddPercents, 90).toFixed(2)),
    '95%': parseFloat(percentile(ddPercents, 95).toFixed(2)),
    '99%': parseFloat(percentile(ddPercents, 99).toFixed(2))
  };
 
  // Probability of breaching specific drawdown thresholds
  results.breachProbabilities = {
    '5% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 5).length / ddPercents.length) * 100).toFixed(2)
    ),
    '10% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 10).length / ddPercents.length) * 100).toFixed(2)
    ),
    '15% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 15).length / ddPercents.length) * 100).toFixed(2)
    ),
    '20% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 20).length / ddPercents.length) * 100).toFixed(2)
    ),
    '25% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 25).length / ddPercents.length) * 100).toFixed(2)
    ),
    '30% DD': parseFloat(
      ((ddPercents.filter((d) => d >= 30).length / ddPercents.length) * 100).toFixed(2)
    )
  };
 
  // Final equity statistics
  results.finalEquityStats = {
    min: parseFloat(finalEquities[0].toFixed(2)),
    '5th percentile': parseFloat(percentile(finalEquities, 5).toFixed(2)),
    '25th percentile': parseFloat(percentile(finalEquities, 25).toFixed(2)),
    median: parseFloat(percentile(finalEquities, 50).toFixed(2)),
    '75th percentile': parseFloat(percentile(finalEquities, 75).toFixed(2)),
    '95th percentile': parseFloat(percentile(finalEquities, 95).toFixed(2)),
    max: parseFloat(finalEquities[finalEquities.length - 1].toFixed(2)),
    expectedReturn: parseFloat(
      (finalEquities.reduce((sum, e) => sum + e, 0) / finalEquities.length - initialEquity).toFixed(2)
    )
  };
 
  // Worst-case scenario (99th percentile drawdown)
  results.worstCaseDrawdown = results.drawdownProbabilities['99%'];
 
  // Average max drawdown across all iterations
  results.averageMaxDrawdownPercent = parseFloat(
    (ddPercents.reduce((sum, d) => sum + d, 0) / ddPercents.length).toFixed(2)
  );
 
  // Probability of profit (ending above initial equity)
  const profitableRuns = results.iterations.filter((it) => it.finalEquity > initialEquity).length;
  results.probabilityOfProfit = parseFloat(((profitableRuns / results.iterations.length) * 100).toFixed(2));
 
  // Ruin probability (drawdown >= 50%)
  const ruinRuns = ddPercents.filter((d) => d >= 50).length;
  results.probabilityOfRuin = parseFloat(((ruinRuns / ddPercents.length) * 100).toFixed(2));
 
  // Sample equity curves for visualization (pick median, 10th, 90th percentile runs)
  const sortedByDD = results.iterations
    .slice()
    .sort((a, b) => a.maxDrawdownPercent - b.maxDrawdownPercent);
 
  results.sampleCurves = {
    bestCase: sortedByDD[0]?.equityCurve || [],
    medianCase:
      sortedByDD[Math.floor(sortedByDD.length / 2)]?.equityCurve || [],
    worstCase: sortedByDD[sortedByDD.length - 1]?.equityCurve || []
  };
 }
 
 /**
 * Quick Monte Carlo risk check — runs a lightweight simulation
 * and returns a simple risk score (0-100).
 */
 export function quickRiskAssessment(trades) {
  if (!trades || trades.length < 5) {
    return { score: 50, label: 'Insufficient Data', color: '#d4af37' };
  }
 
  const winners = trades.filter((t) => (t.pnl || 0) > 0);
  const winRate = trades.length > 0 ? winners.length / trades.length : 0;
 
  const avgWin =
    winners.length > 0
      ? winners.reduce((sum, t) => sum + (t.pnl || 0), 0) / winners.length
      : 0;
 
  const losers = trades.filter((t) => (t.pnl || 0) < 0);
  const avgLoss =
    losers.length > 0
      ? Math.abs(losers.reduce((sum, t) => sum + (t.pnl || 0), 0) / losers.length)
      : 0;
 
  const rr = avgLoss > 0 ? avgWin / avgLoss : 0;
 
  // Kelly criterion fraction
  const kelly = winRate > 0 && rr > 0 ? winRate - (1 - winRate) / rr : 0;
 
  // Risk score: higher is better (0-100)
  // Factors: win rate (40%), R:R (30%), Kelly (30%)
  const winRateScore = Math.min(100, winRate * 100);
  const rrScore = Math.min(100, rr * 33.33); // 3:1 = 100
  const kellyScore = Math.min(100, Math.max(0, kelly * 200)); // 0.5 Kelly = 100
 
  const score = Math.round(winRateScore * 0.4 + rrScore * 0.3 + kellyScore * 0.3);
 
  let label = 'Moderate';
  let color = '#d4af37';
 
  if (score >= 80) {
    label = 'Excellent';
    color = '#0ecb81';
  } else if (score >= 60) {
    label = 'Good';
    color = '#3b82f6';
  } else if (score >= 40) {
    label = 'Moderate';
    color = '#d4af37';
  } else if (score >= 20) {
    label = 'Poor';
    color = '#f6465d';
  } else {
    label = 'Critical';
    color = '#f6465d';
  }
 
  return {
    score,
    label,
    color,
    winRate: parseFloat((winRate * 100).toFixed(2)),
    avgRR: parseFloat(rr.toFixed(2)),
    kellyFraction: parseFloat(Math.max(0, kelly).toFixed(4))
  };
 }
 