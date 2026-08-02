// src/components/Navbar.jsx
import React, { useState, useContext, useRef, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import {
 LayoutDashboard,
 CalendarDays,
 Trophy,
 Download,
 Upload,
 FileSpreadsheet,
 Plus,
 RefreshCw,
 Menu,
 X,
 ChevronDown,
 Settings,
 Wallet,
 LogOut,
 User
} from 'lucide-react';

export default function Navbar({
 activeTab,
 tabs,
 onTabClick,
 onAddTrade,
 onOpenMT5,
 onOpenAccountManager,
 mobileMenuOpen,
 setMobileMenuOpen
}) {
 const { accounts, activeAccount, switchAccount } = useContext(AppContext);
 const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
 const dropdownRef = useRef(null);

 const activeAccountData = accounts.find((a) => a.id === activeAccount) || null;

 // Close dropdown when clicking outside
 useEffect(() => {
   function handleClickOutside(event) {
     if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
       setAccountDropdownOpen(false);
     }
   }
   document.addEventListener('mousedown', handleClickOutside);
   return () => document.removeEventListener('mousedown', handleClickOutside);
 }, []);

 const getTabIcon = (tabId) => {
   switch (tabId) {
     case 'dashboard':
       return <LayoutDashboard size={16} />;
     case 'calendar':
       return <CalendarDays size={16} />;
     case 'prop':
       return <Trophy size={16} />;
     case 'export':
       return <Download size={16} />;
     case 'import':
       return <Upload size={16} />;
     case 'exportcsv':
       return <FileSpreadsheet size={16} />;
     default:
       return null;
   }
 };

 return (
   <nav className="sticky top-0 z-50 bg-[#0b0e14] border-b border-[#1f2937]">
     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
       <div className="flex items-center justify-between h-14">
         {/* Logo & Brand */}
         <div className="flex items-center gap-3">
           <div className="w-8 h-8 rounded-lg bg-[#d4af37] flex items-center justify-center">
             <span className="text-[#05070a] font-bold text-sm">KH</span>
           </div>
           <div className="hidden sm:block">
             <h1 className="text-sm font-bold text-[#e2e8f0] tracking-wide">
               KHOIBAN <span className="text-[#d4af37]">TRADE HUB</span>
             </h1>
             <p className="text-[10px] text-[#64748b] uppercase tracking-widest">Institutional Grade</p>
           </div>
         </div>

         {/* Desktop Navigation Tabs */}
         <div className="hidden md:flex items-center gap-1">
           {tabs.map((tab) => (
             <button
               key={tab.id}
               onClick={() => onTabClick(tab.id)}
               className={`nav-tab flex items-center gap-1.5 ${
                 activeTab === tab.id ? 'active' : ''
               }`}
             >
               {getTabIcon(tab.id)}
               <span>{tab.label}</span>
             </button>
           ))}
         </div>

         {/* Right Side Actions */}
         <div className="flex items-center gap-2">
           {/* Add Trade Button (Desktop) */}
           <button
             onClick={onAddTrade}
             className="hidden sm:flex btn-primary text-sm py-2 px-4"
           >
             <Plus size={16} />
             <span>Add Trade</span>
           </button>

           {/* MT5 Sync Button (Desktop) */}
           <button
             onClick={onOpenMT5}
             className="hidden sm:flex btn-secondary text-sm py-2 px-3"
           >
             <RefreshCw size={14} />
             <span>MT5 Sync</span>
           </button>

           {/* Account Switcher */}
           <div className="relative" ref={dropdownRef}>
             <button
               onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
               className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                 accountDropdownOpen
                   ? 'border-[#d4af37] bg-[rgba(212,175,55,0.05)]'
                   : 'border-[#1f2937] bg-[#111827] hover:border-[#374151]'
               }`}
             >
               <Wallet size={16} className={activeAccountData ? 'text-[#d4af37]' : 'text-[#64748b]'} />
               <span className="text-sm font-medium text-[#e2e8f0] hidden sm:inline max-w-[120px] truncate">
                 {activeAccountData ? activeAccountData.name : 'No Account'}
               </span>
               <ChevronDown
                 size={14}
                 className={`text-[#64748b] transition-transform ${
                   accountDropdownOpen ? 'rotate-180' : ''
                 }`}
               />
             </button>

             {/* Account Dropdown */}
             {accountDropdownOpen && (
               <div className="absolute right-0 mt-2 w-72 bg-[#0b0e14] border border-[#1f2937] rounded-lg shadow-xl z-50 overflow-hidden">
                 <div className="p-3 border-b border-[#1f2937]">
                   <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                     Trading Accounts
                   </p>
                 </div>

                 <div className="max-h-64 overflow-y-auto">
                   {accounts.length === 0 ? (
                     <div className="p-4 text-center text-sm text-[#64748b]">
                       No accounts yet
                     </div>
                   ) : (
                     accounts.map((account) => (
                       <button
                         key={account.id}
                         onClick={() => {
                           switchAccount(account.id);
                           setAccountDropdownOpen(false);
                         }}
                         className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#111827] ${
                           activeAccount === account.id ? 'bg-[rgba(212,175,55,0.05)]' : ''
                         }`}
                       >
                         <div className="flex items-center gap-3">
                           <div
                             className={`w-2 h-2 rounded-full ${
                               account.phase === 'Funded'
                                 ? 'bg-[#0ecb81]'
                                 : account.phase === 'Verification'
                                 ? 'bg-[#3b82f6]'
                                 : 'bg-[#d4af37]'
                             }`}
                           />
                           <div>
                             <p className="text-sm font-medium text-[#e2e8f0]">{account.name}</p>
                             <p className="text-xs text-[#64748b]">
                               {account.broker} • {account.phase}
                             </p>
                           </div>
                         </div>
                         {activeAccount === account.id && (
                           <div className="w-4 h-4 rounded-full bg-[#d4af37] flex items-center justify-center">
                             <div className="w-1.5 h-1.5 rounded-full bg-[#05070a]" />
                           </div>
                         )}
                       </button>
                     ))
                   )}
                 </div>

                 <div className="p-3 border-t border-[#1f2937] bg-[#111827]">
                   <button
                     onClick={() => {
                       setAccountDropdownOpen(false);
                       onOpenAccountManager();
                     }}
                     className="w-full flex items-center justify-center gap-2 text-sm text-[#d4af37] hover:text-[#f0b90b] transition-colors py-1"
                   >
                     <Settings size={14} />
                     <span>Account Manager</span>
                   </button>
                 </div>
               </div>
             )}
           </div>

           {/* Mobile Menu Toggle */}
           <button
             onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
             className="md:hidden p-2 rounded-lg border border-[#1f2937] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-[#374151] transition-colors"
           >
             {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
           </button>
         </div>
       </div>
     </div>

     {/* Mobile Menu */}
     {mobileMenuOpen && (
       <div className="md:hidden border-t border-[#1f2937] bg-[#0b0e14]">
         <div className="px-4 py-3 space-y-1">
           {tabs.map((tab) => (
             <button
               key={tab.id}
               onClick={() => onTabClick(tab.id)}
               className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                 activeTab === tab.id
                   ? 'bg-[rgba(212,175,55,0.1)] text-[#d4af37]'
                   : 'text-[#94a3b8] hover:bg-[#111827] hover:text-[#e2e8f0]'
               }`}
             >
               {getTabIcon(tab.id)}
               <span>{tab.label}</span>
             </button>
           ))}

           <div className="border-t border-[#1f2937] pt-2 mt-2 space-y-2">
             <button
               onClick={() => {
                 onAddTrade();
                 setMobileMenuOpen(false);
               }}
               className="w-full btn-primary justify-center py-2.5"
             >
               <Plus size={18} />
               <span>Add Trade</span>
             </button>

             <button
               onClick={() => {
                 onOpenMT5();
                 setMobileMenuOpen(false);
               }}
               className="w-full btn-secondary justify-center py-2.5"
             >
               <RefreshCw size={16} />
               <span>MT5 Sync</span>
             </button>

             <button
               onClick={() => {
                 onOpenAccountManager();
                 setMobileMenuOpen(false);
               }}
               className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-[#94a3b8] hover:bg-[#111827] hover:text-[#e2e8f0] transition-colors"
             >
               <Settings size={16} />
               <span>Account Manager</span>
             </button>
           </div>
         </div>
       </div>
     )}
   </nav>
 );
}
