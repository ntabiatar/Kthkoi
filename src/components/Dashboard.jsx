// src/components/Dashboard.jsx
import React, { useState, useMemo, useContext } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Target,
  Scale,
  Trophy,
  AlertTriangle,
  Search,
  ArrowUpDown,
  Edit3,
  Trash2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Activity,
  Percent,
  DollarSign,
  Zap,
  ShieldAlert
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import {
  calculateAllKPIs,
  calculateNetPnL,
  calculateWinRate,
  calculateProfitFactor,
  calculateExpectancy,
  calculateAvgWinLoss,
  calculateBestWorstTrade,
  getEquityCurve,
  calculateSetupPerformance
} from '../utils/calculations';
import { formatCurrency, formatPercent, formatDate, fuzzySearch } from '../utils/helpers';

const SORT_FIELDS = [
  { key: 'date', label: 'Date' },
  { key: 'symbol', label: 'Symbol' },
  { key: 'direction', label: 'Direction' },
  { key: 'setup', label: 'Setup' },
  { key: 'pnl', label: 'PnL' },
  { key: 'realizedRR', label: 'R:R' },
  { key: 'convictionScore', label: 'Conviction' }
];

export default function Dashboard({ trades, account, onEditTrade }) {
  const { deleteTrade, getTradeImage, addToast } = useContext(AppContext);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [imagePreviews, setImagePreviews] = useState({});
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const ITEMS_PER_PAGE = 10;

  const kpis = useMemo(() => {
    if (!trades || trades.length === 0) return null;
    return calculateAllKPIs(trades, account?.initialCapital || 0);
  }, [trades, account]);

  const equityCurve = useMemo(() => {
    return getEquityCurve(trades, account?.initialCapital || 0);
  }, [trades, account]);

  const setupPerformance = useMemo(() => {
    return calculateSetupPerformance(trades);
  }, [trades]);

  // Load image previews for trades with chart images
  useMemo(() => {
    trades.forEach(async (trade) => {
      if (trade.chartImage && !imagePreviews[trade.id]) {
        const url = await getTradeImage(trade.chartImage);
        if (url) {
          setImagePreviews((prev) => ({ ...prev, [trade.id]: url }));
        }
      }
    });
  }, [trades, getTradeImage]);

  // Filter and sort trades
  const filteredTrades = useMemo(() => {
    let result = fuzzySearch(trades, searchQuery, ['symbol', 'setup', 'strategy', 'pattern', 'direction']);

    result = result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === 'date') {
        aVal = a.date + 'T' + (a.time || '00:00');
        bVal = b.date + 'T' + (b.time || '00:00');
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [trades, searchQuery, sortField, sortDirection]);

  const totalPages = Math.ceil(filteredTrades.length / ITEMS_PER_PAGE);
  const paginatedTrades = filteredTrades.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
    setCurrentPage(1);
  };

  const handleDelete = async (tradeId) => {
    try {
      await deleteTrade(tradeId);
      setDeleteConfirmId(null);
    } catch (err) {
      // Error toasted in context
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-[#0b0e14] border border-[#1f2937] rounded-lg p-3 shadow-xl">
          <p className="text-xs text-[#64748b] mb-1">{formatDate(data.date)}</p>
          <p className="text-sm font-bold text-[#d4af37]">
            {formatCurrency(data.equity)}
          </p>
          <p className={`text-xs font-medium ${data.pnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
            {data.pnl >= 0 ? '+' : ''}{formatCurrency(data.pnl)}
          </p>
          <p className="text-xs text-[#64748b] mt-1">
            {data.symbol} {data.direction}
          </p>
        </div>
      );
    }
    return null;
  };

  if (!trades || trades.length === 0) {
    return (
      <div className="empty-state border border-[#1f2937] rounded-xl bg-[#0b0e14]">
        <BarChart3 size={48} className="empty-state-icon" />
        <p className="empty-state-title">No Trades Recorded</p>
        <p className="empty-state-desc">
          Your trading journal is empty. Add your first trade to start tracking performance metrics and building your equity curve.
        </p>
        <button
          onClick={() => onEditTrade(null)}
          className="btn-primary mt-4"
        >
          <TrendingUp size={16} />
          Record First Trade
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Net PnL */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <DollarSign size={12} />
            Net PnL
          </div>
          <div className={`kpi-value ${(kpis?.netPnL || 0) >= 0 ? 'green' : 'red'}`}>
            {formatCurrency(kpis?.netPnL || 0)}
          </div>
        </div>

        {/* Win Rate */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <Target size={12} />
            Win Rate
          </div>
          <div className="kpi-value blue">
            {formatPercent(kpis?.winRate || 0)}
          </div>
        </div>

        {/* Profit Factor */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <Scale size={12} />
            Profit Factor
          </div>
          <div className={`kpi-value ${(kpis?.profitFactor || 0) >= 1.5 ? 'green' : (kpis?.profitFactor || 0) >= 1 ? 'gold' : 'red'}`}>
            {kpis?.profitFactor === Infinity ? '∞' : (kpis?.profitFactor || 0).toFixed(2)}
          </div>
        </div>

        {/* Expectancy */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <Zap size={12} />
            Expectancy (R)
          </div>
          <div className={`kpi-value ${(kpis?.expectancy || 0) > 0 ? 'green' : (kpis?.expectancy || 0) < 0 ? 'red' : 'gold'}`}>
            {(kpis?.expectancy || 0).toFixed(2)}R
          </div>
        </div>

        {/* Avg Win */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <TrendingUp size={12} />
            Avg Win
          </div>
          <div className="kpi-value green">
            {formatCurrency(kpis?.avgWinLoss?.avgWin || 0)}
          </div>
        </div>

        {/* Avg Loss */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <TrendingDown size={12} />
            Avg Loss
          </div>
          <div className="kpi-value red">
            {formatCurrency(kpis?.avgWinLoss?.avgLoss || 0)}
          </div>
        </div>

        {/* Best Trade */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <Trophy size={12} />
            Best Trade
          </div>
          <div className="kpi-value green">
            {formatCurrency(kpis?.bestWorstTrade?.best || 0)}
          </div>
        </div>

        {/* Worst Trade */}
        <div className="kpi-card">
          <div className="kpi-label flex items-center gap-1.5">
            <AlertTriangle size={12} />
            Worst Trade
          </div>
          <div className="kpi-value red">
            {formatCurrency(kpis?.bestWorstTrade?.worst || 0)}
          </div>
        </div>
      </div>

      {/* Equity Curve Chart */}
      <div className="card">
        <h3 className="section-title text-sm mb-4">
          <Activity size={16} className="text-[#d4af37]" />
          Equity Curve
        </h3>
        <div className="h-64 sm:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={equityCurve} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <defs>
                <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d4af37" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#d4af37" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis
                dataKey="date"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={{ stroke: '#1f2937' }}
                axisLine={{ stroke: '#1f2937' }}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return `${date.getMonth() + 1}/${date.getDate()}`;
                }}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={{ stroke: '#1f2937' }}
                axisLine={{ stroke: '#1f2937' }}
                tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`}
                width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={account?.initialCapital || 0}
                stroke="#64748b"
                strokeDasharray="5 5"
                strokeOpacity={0.5}
              />
              <Area
                type="monotone"
                dataKey="equity"
                stroke="#d4af37"
                strokeWidth={2}
                fill="url(#equityGradient)"
                dot={false}
                activeDot={{ r: 5, fill: '#d4af37', stroke: '#05070a', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Setup Performance */}
      {setupPerformance.length > 0 && (
        <div className="card">
          <h3 className="section-title text-sm mb-4">
            <BarChart3 size={16} className="text-[#3b82f6]" />
            Setup Performance
          </h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Setup</th>
                  <th className="text-right">Trades</th>
                  <th className="text-right">Win Rate</th>
                  <th className="text-right">Total PnL</th>
                  <th className="text-right">Avg R:R</th>
                </tr>
              </thead>
              <tbody>
                {setupPerformance.map((setup) => (
                  <tr key={setup.setup}>
                    <td className="font-medium">{setup.setup}</td>
                    <td className="text-right">{setup.count}</td>
                    <td className="text-right">
                      <span className={setup.winRate >= 50 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}>
                        {formatPercent(setup.winRate)}
                      </span>
                    </td>
                    <td className={`text-right font-medium ${setup.totalPnL >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
                      {formatCurrency(setup.totalPnL)}
                    </td>
                    <td className="text-right text-[#d4af37]">
                      {setup.avgRR.toFixed(2)}:1
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Journal Log */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="section-title text-sm !mb-0">
            <Activity size={16} className="text-[#d4af37]" />
            Journal Log
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search trades..."
                className="input-field pl-9 text-sm w-full sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                {SORT_FIELDS.map((field) => (
                  <th
                    key={field.key}
                    onClick={() => handleSort(field.key)}
                    className="cursor-pointer hover:text-[#e2e8f0] select-none"
                  >
                    <div className="flex items-center gap-1">
                      {field.label}
                      {sortField === field.key && (
                        <ArrowUpDown size={12} className="text-[#d4af37]" />
                      )}
                    </div>
                  </th>
                ))}
                <th>Chart</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTrades.map((trade) => (
                <tr key={trade.id} className="group">
                  <td>
                    <div>
                      <p className="font-medium text-[#e2e8f0]">{formatDate(trade.date)}</p>
                      <p className="text-xs text-[#64748b]">{trade.time}</p>
                    </div>
                  </td>
                  <td>
                    <span className="font-semibold text-[#e2e8f0]">{trade.symbol}</span>
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                        trade.direction === 'Buy'
                          ? 'bg-[rgba(14,203,129,0.1)] text-[#0ecb81]'
                          : 'bg-[rgba(246,70,93,0.1)] text-[#f6465d]'
                      }`}
                    >
                      {trade.direction === 'Buy' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {trade.direction}
                    </span>
                  </td>
                  <td>
                    <span className="text-[#94a3b8]">{trade.setup || '—'}</span>
                  </td>
                  <td className={`text-right font-bold ${(trade.pnl || 0) >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}`}>
                    {(trade.pnl || 0) >= 0 ? '+' : ''}
                    {formatCurrency(trade.pnl || 0)}
                  </td>
                  <td className="text-right text-[#d4af37]">
                    {trade.realizedRR ? `${trade.realizedRR.toFixed(2)}:1` : '—'}
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div
                          key={i}
                          className={`w-1 h-3 rounded-sm ${
                            i < (trade.convictionScore || 0)
                              ? 'bg-[#d4af37]'
                              : 'bg-[#1f2937]'
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td>
                    {trade.chartImage ? (
                      imagePreviews[trade.id] ? (
                        <img
                          src={imagePreviews[trade.id]}
                          alt="Chart"
                          className="w-10 h-10 rounded object-cover border border-[#1f2937]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-[#111827] flex items-center justify-center border border-[#1f2937]">
                          <ImageIcon size={14} className="text-[#64748b]" />
                        </div>
                      )
                    ) : (
                      <span className="text-[#64748b] text-xs">—</span>
                    )}
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEditTrade(trade)}
                        className="p-1.5 rounded-md text-[#64748b] hover:text-[#3b82f6] hover:bg-[rgba(59,130,246,0.1)] transition-colors"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(trade.id)}
                        className="p-1.5 rounded-md text-[#64748b] hover:text-[#f6465d] hover:bg-[rgba(246,70,93,0.1)] transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Delete Confirmation Inline */}
        {deleteConfirmId && (
          <div className="mt-4 p-4 rounded-lg bg-[rgba(246,70,93,0.05)] border border-[#f6465d]/30">
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="text-[#f6465d] flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#f6465d]">Delete this trade?</p>
                <p className="text-xs text-[#94a3b8] mt-1">
                  This action cannot be undone. The trade PnL will be reverted from account equity.
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => handleDelete(deleteConfirmId)}
                    className="btn-danger text-xs py-1.5 px-3"
                  >
                    <Trash2 size={12} />
                    Confirm Delete
                  </button>
                  <button
                    onClick={() => setDeleteConfirmId(null)}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#1f2937]">
            <p className="text-xs text-[#64748b]">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredTrades.length)} of {filteredTrades.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-[#1f2937] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-[#374151] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm text-[#94a3b8] min-w-[3rem] text-center">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-[#1f2937] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-[#374151] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
