// src/App.js
import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from './context/AppContext';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import CalendarHeatmap from './components/CalendarHeatmap';
import PropTracker from './components/PropTracker';
import ExportImport from './components/ExportImport';
import TradeModal from './components/TradeModal';
import MT5SyncModal from './components/MT5SyncModal';
import AccountManager from './components/AccountManager';
import Toast from './components/Toast';
import { AlertTriangle } from 'lucide-react';

const TABS = [
 { id: 'dashboard', label: 'Dashboard' },
 { id: 'calendar', label: 'Calendar' },
 { id: 'prop', label: 'Prop Tracker' },
 { id: 'export', label: 'Export JSON' },
 { id: 'import', label: 'Import JSON' },
 { id: 'exportcsv', label: 'Export CSV' }
];

export default function App() {
 const {
   activeAccount,
   trades,
   accounts,
   riskLockout,
   toasts,
   currentView,
   setCurrentView,
   editingTrade,
   setEditingTrade,
   showTradeModal,
   setShowTradeModal,
   showMT5Modal,
   setShowMT5Modal,
   showAccountManager,
   setShowAccountManager
 } = useContext(AppContext);

 const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

 const activeAccountData = useMemo(() => {
   return accounts.find((a) => a.id === activeAccount) || null;
 }, [accounts, activeAccount]);

 const accountTrades = useMemo(() => {
   if (!activeAccount) return [];
   return trades.filter((t) => t.accountId === activeAccount);
 }, [trades, activeAccount]);

 const handleTabClick = (tabId) => {
   setCurrentView(tabId);
   setMobileMenuOpen(false);
   window.scrollTo({ top: 0, behavior: 'smooth' });
 };

 const handleAddTrade = () => {
   setEditingTrade(null);
   setShowTradeModal(true);
 };

 const handleEditTrade = (trade) => {
   setEditingTrade(trade);
   setShowTradeModal(true);
 };

 const renderView = () => {
   switch (currentView) {
     case 'dashboard':
       return (
         <Dashboard
           trades={accountTrades}
           account={activeAccountData}
           onEditTrade={handleEditTrade}
         />
       );
     case 'calendar':
       return <CalendarHeatmap trades={accountTrades} account={activeAccountData} />;
     case 'prop':
       return <PropTracker trades={accountTrades} account={activeAccountData} />;
     case 'export':
       return <ExportImport mode="export-json" />;
     case 'import':
       return <ExportImport mode="import-json" />;
     case 'exportcsv':
       return <ExportImport mode="export-csv" />;
     default:
       return (
         <Dashboard
           trades={accountTrades}
           account={activeAccountData}
           onEditTrade={handleEditTrade}
         />
       );
   }
 };

 return (
   <div className="min-h-screen bg-[#05070a] text-[#e2e8f0] flex flex-col">
     {/* Top Navigation Bar */}
     <Navbar
       activeTab={currentView}
       tabs={TABS}
       onTabClick={handleTabClick}
       onAddTrade={handleAddTrade}
       onOpenMT5={() => setShowMT5Modal(true)}
       onOpenAccountManager={() => setShowAccountManager(true)}
       mobileMenuOpen={mobileMenuOpen}
       setMobileMenuOpen={setMobileMenuOpen}
     />

     {/* Risk Lockout Banner */}
     {riskLockout && (
       <div className="sticky top-0 z-40 px-4 py-2 bg-[#05070a] border-b border-[#f6465d]/30">
         <div className="risk-banner max-w-7xl mx-auto">
           <AlertTriangle size={18} />
           <span>
             RISK LOCKOUT ACTIVE — Daily loss limit or max drawdown breached. Trade entry is disabled. Review your risk parameters.
           </span>
         </div>
       </div>
     )}

     {/* Main Content Area */}
     <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
       {/* Active Account Header */}
       {activeAccountData && (
         <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
           <div>
             <h1 className="text-xl font-bold text-[#e2e8f0] flex items-center gap-2">
               <span className="text-[#d4af37]">{activeAccountData.name}</span>
               <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#111827] border border-[#1f2937] text-[#94a3b8]">
                 {activeAccountData.broker}
               </span>
               <span
                 className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                   activeAccountData.phase === 'Funded'
                     ? 'bg-[rgba(14,203,129,0.1)] border-[#0ecb81] text-[#0ecb81]'
                     : activeAccountData.phase === 'Verification'
                     ? 'bg-[rgba(59,130,246,0.1)] border-[#3b82f6] text-[#3b82f6]'
                     : 'bg-[rgba(212,175,55,0.1)] border-[#d4af37] text-[#d4af37]'
                 }`}
               >
                 {activeAccountData.phase}
               </span>
             </h1>
             <p className="text-sm text-[#64748b] mt-0.5">
               {accountTrades.length} trade{accountTrades.length !== 1 ? 's' : ''} recorded
             </p>
           </div>
           <div className="flex items-center gap-3">
             <div className="text-right">
               <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">Equity</p>
               <p className="text-lg font-bold text-[#e2e8f0]">
                 ${activeAccountData.currentEquity?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
               </p>
             </div>
             <div className="w-px h-8 bg-[#1f2937]" />
             <div className="text-right">
               <p className="text-xs text-[#64748b] uppercase tracking-wider font-semibold">PnL</p>
               <p
                 className={`text-lg font-bold ${
                   (activeAccountData.currentEquity || 0) - (activeAccountData.initialCapital || 0) >= 0
                     ? 'text-[#0ecb81]'
                     : 'text-[#f6465d]'
                 }`}
               >
                 {((activeAccountData.currentEquity || 0) - (activeAccountData.initialCapital || 0)) >= 0 ? '+' : ''}
                 ${((activeAccountData.currentEquity || 0) - (activeAccountData.initialCapital || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
               </p>
             </div>
           </div>
         </div>
       )}

       {/* No Account State */}
       {!activeAccountData && (
         <div className="empty-state border border-[#1f2937] rounded-xl bg-[#0b0e14] mb-6">
           <svg
             className="empty-state-icon"
             xmlns="http://www.w3.org/2000/svg"
             width="48"
             height="48"
             viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             strokeWidth="1.5"
             strokeLinecap="round"
             strokeLinejoin="round"
           >
             <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
             <line x1="8" y1="21" x2="16" y2="21" />
             <line x1="12" y1="17" x2="12" y2="21" />
           </svg>
           <p className="empty-state-title">No Active Account</p>
           <p className="empty-state-desc">
             Create or select a trading account to start journaling your trades and tracking performance.
           </p>
           <button
             onClick={() => setShowAccountManager(true)}
             className="btn-primary mt-4"
           >
             Open Account Manager
           </button>
         </div>
       )}

       {/* Current View */}
       {activeAccountData && renderView()}
     </main>

     {/* Footer */}
     <footer className="border-t border-[#1f2937] bg-[#0b0e14] py-4 px-4">
       <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748b]">
         <p>Khoiban Trade Hub — Institutional Grade Trading Journal</p>
         <p>Offline First • PWA Enabled • Dexie.js Powered</p>
       </div>
     </footer>

     {/* Modals */}
     {showTradeModal && (
       <TradeModal
         trade={editingTrade}
         account={activeAccountData}
         onClose={() => {
           setShowTradeModal(false);
           setEditingTrade(null);
         }}
       />
     )}

     {showMT5Modal && <MT5SyncModal onClose={() => setShowMT5Modal(false)} />}

     {showAccountManager && <AccountManager onClose={() => setShowAccountManager(false)} />}

     {/* Toast Container */}
     <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
       {toasts.map((toast) => (
         <Toast key={toast.id} toast={toast} />
       ))}
     </div>
   </div>
 );
}
