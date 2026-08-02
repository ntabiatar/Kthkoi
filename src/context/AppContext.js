// src/context/AppContext.js
import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { db, initDefaultData } from '../db/db';
import { calculateDailyPnL, calculateDrawdown } from '../utils/calculations';

export const AppContext = createContext();

const TOAST_DURATION = 4000;

export function AppProvider({ children }) {
 // Core data states
 const [accounts, setAccounts] = useState([]);
 const [trades, setTrades] = useState([]);
 const [activeAccount, setActiveAccount] = useState(null);
 const [settings, setSettings] = useState({});

 // UI states
 const [currentView, setCurrentView] = useState('dashboard');
 const [showTradeModal, setShowTradeModal] = useState(false);
 const [showMT5Modal, setShowMT5Modal] = useState(false);
 const [showAccountManager, setShowAccountManager] = useState(false);
 const [editingTrade, setEditingTrade] = useState(null);
 const [toasts, setToasts] = useState([]);
 const [riskLockout, setRiskLockout] = useState(false);
 const [isLoading, setIsLoading] = useState(true);

 const toastIdRef = useRef(0);

 // Initialize data from Dexie on mount
 useEffect(() => {
   async function loadData() {
     try {
       await initDefaultData();
       const allAccounts = await db.accounts.toArray();
       const allTrades = await db.trades.toArray();
       const appSettings = await db.settings.get('app');

       setAccounts(allAccounts);
       setTrades(allTrades);
       setSettings(appSettings || {});

       // Restore last active account
       if (appSettings?.lastActiveAccount) {
         const exists = allAccounts.find((a) => a.id === appSettings.lastActiveAccount);
         if (exists) {
           setActiveAccount(appSettings.lastActiveAccount);
         } else if (allAccounts.length > 0) {
           setActiveAccount(allAccounts[0].id);
         }
       } else if (allAccounts.length > 0) {
         setActiveAccount(allAccounts[0].id);
       }
     } catch (err) {
       console.error('[AppContext] Failed to load data:', err);
       addToast('Failed to load application data', 'error');
     } finally {
       setIsLoading(false);
     }
   }

   loadData();
 }, []);

 // Persist last active account
 useEffect(() => {
   if (activeAccount) {
     db.settings.put({ id: 'app', lastActiveAccount: activeAccount }).catch(console.error);
   }
 }, [activeAccount]);

 // Risk Lockout Evaluation
 useEffect(() => {
   if (!activeAccount) {
     setRiskLockout(false);
     return;
   }

   const account = accounts.find((a) => a.id === activeAccount);
   if (!account) {
     setRiskLockout(false);
     return;
   }

   const accountTrades = trades.filter((t) => t.accountId === activeAccount);
   const today = new Date().toISOString().split('T')[0];

   // Daily loss limit check
   const dailyPnL = calculateDailyPnL(accountTrades, today);
   const dailyLimit = account.dailyLossLimit || 0;
   const dailyBreached = dailyLimit > 0 && dailyPnL <= -dailyLimit;

   // Max drawdown check
   const { maxDrawdownPercent } = calculateDrawdown(accountTrades, account.initialCapital || 0);
   const maxDDPercent = account.maxTotalLoss || 0;
   const ddBreached = maxDDPercent > 0 && maxDrawdownPercent >= maxDDPercent;

   const shouldLockout = dailyBreached || ddBreached;

   if (shouldLockout && !riskLockout) {
     addToast(
       `RISK LOCKOUT: ${dailyBreached ? 'Daily loss limit breached' : 'Max drawdown limit breached'}. Trading disabled.`,
       'error'
     );
   }

   setRiskLockout(shouldLockout);
 }, [trades, accounts, activeAccount]);

 // Toast helper
 const addToast = useCallback((message, type = 'info') => {
   const id = ++toastIdRef.current;
   const toast = { id, message, type, createdAt: Date.now() };
   setToasts((prev) => [...prev, toast]);

   setTimeout(() => {
     setToasts((prev) => prev.filter((t) => t.id !== id));
   }, TOAST_DURATION);
 }, []);

 const removeToast = useCallback((id) => {
   setToasts((prev) => prev.filter((t) => t.id !== id));
 }, []);

 // Account CRUD
 const addAccount = useCallback(
   async (accountData) => {
     try {
       const newAccount = {
         id: crypto.randomUUID(),
         createdAt: Date.now(),
         updatedAt: Date.now(),
         name: accountData.name || 'New Account',
         broker: accountData.broker || '',
         initialCapital: parseFloat(accountData.initialCapital) || 0,
         currentEquity: parseFloat(accountData.currentEquity) || parseFloat(accountData.initialCapital) || 0,
         phase: accountData.phase || 'Evaluation',
         profitTarget: parseFloat(accountData.profitTarget) || 10,
         maxDailyLoss: parseFloat(accountData.maxDailyLoss) || 5,
         maxTotalLoss: parseFloat(accountData.maxTotalLoss) || 10,
         minTradingDays: parseInt(accountData.minTradingDays) || 0,
         consistencyRuleCap: parseFloat(accountData.consistencyRuleCap) || 30,
         dailyLossLimit: parseFloat(accountData.dailyLossLimit) || 0,
         maxDrawdownPercent: parseFloat(accountData.maxDrawdownPercent) || 0,
         ...accountData
       };

       await db.accounts.add(newAccount);
       setAccounts((prev) => [...prev, newAccount]);

       if (!activeAccount) {
         setActiveAccount(newAccount.id);
       }

       addToast(`Account "${newAccount.name}" created successfully`, 'success');
       return newAccount;
     } catch (err) {
       console.error('[AppContext] Failed to add account:', err);
       addToast('Failed to create account', 'error');
       throw err;
     }
   },
   [activeAccount, addToast]
 );

 const updateAccount = useCallback(
   async (accountId, updates) => {
     try {
       const updated = {
         ...updates,
         updatedAt: Date.now()
       };

       await db.accounts.update(accountId, updated);
       setAccounts((prev) =>
         prev.map((a) => (a.id === accountId ? { ...a, ...updated } : a))
       );

       addToast('Account updated successfully', 'success');
     } catch (err) {
       console.error('[AppContext] Failed to update account:', err);
       addToast('Failed to update account', 'error');
       throw err;
     }
   },
   [addToast]
 );

 const deleteAccount = useCallback(
   async (accountId) => {
     try {
       // Delete all trades associated with this account
       const accountTrades = trades.filter((t) => t.accountId === accountId);
       for (const trade of accountTrades) {
         if (trade.chartImage) {
           await db.images.delete(trade.chartImage);
         }
         await db.trades.delete(trade.id);
       }

       await db.accounts.delete(accountId);
       setAccounts((prev) => prev.filter((a) => a.id !== accountId));
       setTrades((prev) => prev.filter((t) => t.accountId !== accountId));

       if (activeAccount === accountId) {
         const remaining = accounts.filter((a) => a.id !== accountId);
         setActiveAccount(remaining.length > 0 ? remaining[0].id : null);
       }

       addToast('Account and associated trades deleted', 'success');
     } catch (err) {
       console.error('[AppContext] Failed to delete account:', err);
       addToast('Failed to delete account', 'error');
       throw err;
     }
   },
   [accounts, trades, activeAccount, addToast]
 );

 const switchAccount = useCallback(
   (accountId) => {
     const exists = accounts.find((a) => a.id === accountId);
     if (exists) {
       setActiveAccount(accountId);
       setCurrentView('dashboard');
       addToast(`Switched to account: ${exists.name}`, 'info');
     }
   },
   [accounts, addToast]
 );

 // Trade CRUD
 const addTrade = useCallback(
   async (tradeData) => {
     try {
       if (riskLockout) {
         addToast('Cannot add trade: Risk lockout is active', 'error');
         throw new Error('Risk lockout active');
       }

       let imageId = null;
       if (tradeData.chartImageFile) {
         const blob = await tradeData.chartImageFile.arrayBuffer();
         imageId = crypto.randomUUID();
         await db.images.add({ id: imageId, data: blob, type: tradeData.chartImageFile.type });
       }

       const newTrade = {
         id: crypto.randomUUID(),
         createdAt: Date.now(),
         updatedAt: Date.now(),
         accountId: activeAccount,
         date: tradeData.date || new Date().toISOString().split('T')[0],
         time: tradeData.time || new Date().toTimeString().slice(0, 5),
         symbol: tradeData.symbol || '',
         direction: tradeData.direction || 'Buy',
         spread: parseFloat(tradeData.spread) || 0,
         slippage: parseFloat(tradeData.slippage) || 0,
         setup: tradeData.setup || '',
         strategy: tradeData.strategy || '',
         pattern: tradeData.pattern || '',
         session: tradeData.session || '',
         indicators: tradeData.indicators || [],
         scaleInEntries: tradeData.scaleInEntries || [],
         scaleOutExits: tradeData.scaleOutExits || [],
         blendedEntryPrice: parseFloat(tradeData.blendedEntryPrice) || 0,
         blendedExitPrice: parseFloat(tradeData.blendedExitPrice) || 0,
         realizedRR: parseFloat(tradeData.realizedRR) || 0,
         chartImage: imageId,
         accountEquity: parseFloat(tradeData.accountEquity) || 0,
         riskPercent: parseFloat(tradeData.riskPercent) || 0,
         riskUSD: parseFloat(tradeData.riskUSD) || 0,
         commission: parseFloat(tradeData.commission) || 0,
         stopDistance: parseFloat(tradeData.stopDistance) || 0,
         computedLots: parseFloat(tradeData.computedLots) || 0,
         manualLots: parseFloat(tradeData.manualLots) || 0,
         notionalExposure: parseFloat(tradeData.notionalExposure) || 0,
         margin: parseFloat(tradeData.margin) || 0,
         breakevenPrice: parseFloat(tradeData.breakevenPrice) || 0,
         recoveryPercent: parseFloat(tradeData.recoveryPercent) || 0,
         convictionScore: parseInt(tradeData.convictionScore) || 5,
         preTradeEmotion: tradeData.preTradeEmotion || '',
         duringTradeEmotion: tradeData.duringTradeEmotion || '',
         marketCondition: tradeData.marketCondition || '',
         exitReason: tradeData.exitReason || '',
         mistakeTags: tradeData.mistakeTags || [],
         marketMovement: tradeData.marketMovement || '',
         riskRewardNotes: tradeData.riskRewardNotes || '',
         watchlistPairs: tradeData.watchlistPairs || '',
         pnl: parseFloat(tradeData.pnl) || 0,
         status: tradeData.status || 'Closed'
       };

       await db.trades.add(newTrade);
       setTrades((prev) => [...prev, newTrade]);

       // Update account equity
       const account = accounts.find((a) => a.id === activeAccount);
       if (account && newTrade.pnl !== 0) {
         const newEquity = (account.currentEquity || account.initialCapital || 0) + newTrade.pnl;
         await db.accounts.update(activeAccount, { currentEquity: newEquity });
         setAccounts((prev) =>
           prev.map((a) => (a.id === activeAccount ? { ...a, currentEquity: newEquity } : a))
         );
       }

       addToast('Trade saved successfully', 'success');
       return newTrade;
     } catch (err) {
       console.error('[AppContext] Failed to add trade:', err);
       if (err.message !== 'Risk lockout active') {
         addToast('Failed to save trade', 'error');
       }
       throw err;
     }
   },
   [activeAccount, accounts, riskLockout, addToast]
 );

 const updateTrade = useCallback(
   async (tradeId, tradeData) => {
     try {
       const existing = trades.find((t) => t.id === tradeId);
       if (!existing) throw new Error('Trade not found');

       let imageId = existing.chartImage;

       // Handle image update
       if (tradeData.chartImageFile) {
         // Delete old image if exists
         if (existing.chartImage) {
           await db.images.delete(existing.chartImage);
         }
         const blob = await tradeData.chartImageFile.arrayBuffer();
         imageId = crypto.randomUUID();
         await db.images.add({ id: imageId, data: blob, type: tradeData.chartImageFile.type });
       } else if (tradeData.removeChartImage) {
         if (existing.chartImage) {
           await db.images.delete(existing.chartImage);
         }
         imageId = null;
       }

       const oldPnl = existing.pnl || 0;
       const updatedTrade = {
         ...existing,
         ...tradeData,
         id: tradeId,
         updatedAt: Date.now(),
         chartImage: imageId,
         date: tradeData.date || existing.date,
         time: tradeData.time || existing.time,
         symbol: tradeData.symbol || existing.symbol,
         direction: tradeData.direction || existing.direction,
         spread: parseFloat(tradeData.spread) || existing.spread,
         slippage: parseFloat(tradeData.slippage) || existing.slippage,
         setup: tradeData.setup || existing.setup,
         strategy: tradeData.strategy || existing.strategy,
         pattern: tradeData.pattern || existing.pattern,
         session: tradeData.session || existing.session,
         indicators: tradeData.indicators || existing.indicators,
         scaleInEntries: tradeData.scaleInEntries || existing.scaleInEntries,
         scaleOutExits: tradeData.scaleOutExits || existing.scaleOutExits,
         blendedEntryPrice: parseFloat(tradeData.blendedEntryPrice) || existing.blendedEntryPrice,
         blendedExitPrice: parseFloat(tradeData.blendedExitPrice) || existing.blendedExitPrice,
         realizedRR: parseFloat(tradeData.realizedRR) || existing.realizedRR,
         accountEquity: parseFloat(tradeData.accountEquity) || existing.accountEquity,
         riskPercent: parseFloat(tradeData.riskPercent) || existing.riskPercent,
         riskUSD: parseFloat(tradeData.riskUSD) || existing.riskUSD,
         commission: parseFloat(tradeData.commission) || existing.commission,
         stopDistance: parseFloat(tradeData.stopDistance) || existing.stopDistance,
         computedLots: parseFloat(tradeData.computedLots) || existing.computedLots,
         manualLots: parseFloat(tradeData.manualLots) || existing.manualLots,
         notionalExposure: parseFloat(tradeData.notionalExposure) || existing.notionalExposure,
         margin: parseFloat(tradeData.margin) || existing.margin,
         breakevenPrice: parseFloat(tradeData.breakevenPrice) || existing.breakevenPrice,
         recoveryPercent: parseFloat(tradeData.recoveryPercent) || existing.recoveryPercent,
         convictionScore: parseInt(tradeData.convictionScore) || existing.convictionScore,
         preTradeEmotion: tradeData.preTradeEmotion || existing.preTradeEmotion,
         duringTradeEmotion: tradeData.duringTradeEmotion || existing.duringTradeEmotion,
         marketCondition: tradeData.marketCondition || existing.marketCondition,
         exitReason: tradeData.exitReason || existing.exitReason,
         mistakeTags: tradeData.mistakeTags || existing.mistakeTags,
         marketMovement: tradeData.marketMovement || existing.marketMovement,
         riskRewardNotes: tradeData.riskRewardNotes || existing.riskRewardNotes,
         watchlistPairs: tradeData.watchlistPairs || existing.watchlistPairs,
         pnl: parseFloat(tradeData.pnl) || existing.pnl,
         status: tradeData.status || existing.status
       };

       await db.trades.put(updatedTrade);
       setTrades((prev) => prev.map((t) => (t.id === tradeId ? updatedTrade : t)));

       // Adjust account equity if PnL changed
       const pnlDiff = updatedTrade.pnl - oldPnl;
       if (pnlDiff !== 0) {
         const account = accounts.find((a) => a.id === activeAccount);
         if (account) {
           const newEquity = (account.currentEquity || account.initialCapital || 0) + pnlDiff;
           await db.accounts.update(activeAccount, { currentEquity: newEquity });
           setAccounts((prev) =>
             prev.map((a) => (a.id === activeAccount ? { ...a, currentEquity: newEquity } : a))
           );
         }
       }

       addToast('Trade updated successfully', 'success');
       return updatedTrade;
     } catch (err) {
       console.error('[AppContext] Failed to update trade:', err);
       addToast('Failed to update trade', 'error');
       throw err;
     }
   },
   [trades, accounts, activeAccount, addToast]
 );

 const deleteTrade = useCallback(
   async (tradeId) => {
     try {
       const trade = trades.find((t) => t.id === tradeId);
       if (!trade) return;

       // Revert account equity
       if (trade.pnl !== 0) {
         const account = accounts.find((a) => a.id === trade.accountId);
         if (account) {
           const newEquity = (account.currentEquity || account.initialCapital || 0) - trade.pnl;
           await db.accounts.update(trade.accountId, { currentEquity: newEquity });
           setAccounts((prev) =>
             prev.map((a) => (a.id === trade.accountId ? { ...a, currentEquity: newEquity } : a))
           );
         }
       }

       // Delete image if exists
       if (trade.chartImage) {
         await db.images.delete(trade.chartImage);
       }

       await db.trades.delete(tradeId);
       setTrades((prev) => prev.filter((t) => t.id !== tradeId));

       addToast('Trade deleted successfully', 'success');
     } catch (err) {
       console.error('[AppContext] Failed to delete trade:', err);
       addToast('Failed to delete trade', 'error');
       throw err;
     }
   },
   [trades, accounts, addToast]
 );

 const getTradeImage = useCallback(async (imageId) => {
   if (!imageId) return null;
   try {
     const record = await db.images.get(imageId);
     if (!record) return null;
     const blob = new Blob([record.data], { type: record.type || 'image/png' });
     return URL.createObjectURL(blob);
   } catch (err) {
     console.error('[AppContext] Failed to get image:', err);
     return null;
   }
 }, []);

 // Bulk operations for import/export
 const importData = useCallback(
   async (data) => {
     try {
       if (!data.accounts || !Array.isArray(data.accounts)) {
         throw new Error('Invalid import data: accounts array missing');
       }
       if (!data.trades || !Array.isArray(data.trades)) {
         throw new Error('Invalid import data: trades array missing');
       }

       // Clear existing data
       await db.accounts.clear();
       await db.trades.clear();
       await db.images.clear();

       // Import accounts
       for (const account of data.accounts) {
         await db.accounts.add(account);
       }

       // Import trades
       for (const trade of data.trades) {
         await db.trades.add(trade);
       }

       // Import images if present
       if (data.images && Array.isArray(data.images)) {
         for (const img of data.images) {
           await db.images.add(img);
         }
       }

       // Refresh state
       const allAccounts = await db.accounts.toArray();
       const allTrades = await db.trades.toArray();
       setAccounts(allAccounts);
       setTrades(allTrades);

       if (allAccounts.length > 0 && !activeAccount) {
         setActiveAccount(allAccounts[0].id);
       }

       addToast(`Import successful: ${data.accounts.length} accounts, ${data.trades.length} trades`, 'success');
     } catch (err) {
       console.error('[AppContext] Import failed:', err);
       addToast('Import failed: ' + err.message, 'error');
       throw err;
     }
   },
   [activeAccount, addToast]
 );

 const exportData = useCallback(async () => {
   try {
     const allAccounts = await db.accounts.toArray();
     const allTrades = await db.trades.toArray();
     const allImages = await db.images.toArray();

     const exportObj = {
       version: '1.0',
       exportedAt: new Date().toISOString(),
       accounts: allAccounts,
       trades: allTrades,
       images: allImages
     };

     return exportObj;
   } catch (err) {
     console.error('[AppContext] Export failed:', err);
     addToast('Export failed', 'error');
     throw err;
   }
 }, [addToast]);

 const exportCSV = useCallback(async () => {
   try {
     const allTrades = await db.trades.toArray();
     if (allTrades.length === 0) {
       throw new Error('No trades to export');
     }

     const headers = [
       'ID', 'Date', 'Time', 'Account', 'Symbol', 'Direction', 'Setup', 'Strategy',
       'Pattern', 'Session', 'Indicators', 'Entry Price', 'Exit Price', 'Realized R:R',
       'Lots', 'PnL', 'Commission', 'Stop Distance', 'Risk USD', 'Risk %',
       'Conviction Score', 'Pre-Trade Emotion', 'During-Trade Emotion',
       'Market Condition', 'Exit Reason', 'Mistake Tags', 'Market Movement',
       'Notes', 'Watchlist', 'Status', 'Created At'
     ];

     const rows = allTrades.map((t) => {
       const account = accounts.find((a) => a.id === t.accountId);
       return [
         t.id,
         t.date,
         t.time,
         account?.name || '',
         t.symbol,
         t.direction,
         t.setup,
         t.strategy,
         t.pattern,
         t.session,
         (t.indicators || []).join(';'),
         t.blendedEntryPrice,
         t.blendedExitPrice,
         t.realizedRR,
         t.manualLots || t.computedLots,
         t.pnl,
         t.commission,
         t.stopDistance,
         t.riskUSD,
         t.riskPercent,
         t.convictionScore,
         t.preTradeEmotion,
         t.duringTradeEmotion,
         t.marketCondition,
         t.exitReason,
         (t.mistakeTags || []).join(';'),
         `"${(t.marketMovement || '').replace(/"/g, '""')}"`,
         `"${(t.riskRewardNotes || '').replace(/"/g, '""')}"`,
         `"${(t.watchlistPairs || '').replace(/"/g, '""')}"`,
         t.status,
         new Date(t.createdAt).toISOString()
       ].join(',');
     });

     return [headers.join(','), ...rows].join('\n');
   } catch (err) {
     console.error('[AppContext] CSV export failed:', err);
     addToast('CSV export failed: ' + err.message, 'error');
     throw err;
   }
 }, [accounts, addToast]);

 const value = {
   // Data
   accounts,
   trades,
   activeAccount,
   settings,
   isLoading,

   // UI State
   currentView,
   setCurrentView,
   showTradeModal,
   setShowTradeModal,
   showMT5Modal,
   setShowMT5Modal,
   showAccountManager,
   setShowAccountManager,
   editingTrade,
   setEditingTrade,
   toasts,
   riskLockout,

   // Actions
   addToast,
   removeToast,
   addAccount,
   updateAccount,
   deleteAccount,
   switchAccount,
   addTrade,
   updateTrade,
   deleteTrade,
   getTradeImage,
   importData,
   exportData,
   exportCSV
 };

 return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
