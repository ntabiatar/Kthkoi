// src/components/AccountManager.jsx
import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import {
 X,
 Plus,
 Edit3,
 Trash2,
 Save,
 AlertTriangle,
 Wallet,
 Building2,
 TrendingUp,
 ShieldAlert,
 Calendar,
 Percent,
 DollarSign,
 CheckCircle2
} from 'lucide-react';

const PHASES = ['Evaluation', 'Verification', 'Funded'];

const EMPTY_ACCOUNT = {
 name: '',
 broker: '',
 initialCapital: '',
 currentEquity: '',
 phase: 'Evaluation',
 profitTarget: 10,
 maxDailyLoss: 5,
 maxTotalLoss: 10,
 minTradingDays: 4,
 consistencyRuleCap: 30,
 dailyLossLimit: '',
 maxDrawdownPercent: ''
};

export default function AccountManager({ onClose }) {
 const { accounts, activeAccount, addAccount, updateAccount, deleteAccount, switchAccount, addToast } = useContext(AppContext);

 const [mode, setMode] = useState('list'); // 'list' | 'add' | 'edit'
 const [editingAccountId, setEditingAccountId] = useState(null);
 const [deleteConfirmId, setDeleteConfirmId] = useState(null);
 const [formData, setFormData] = useState({ ...EMPTY_ACCOUNT });

 // Reset form when switching modes
 useEffect(() => {
   if (mode === 'add') {
     setFormData({ ...EMPTY_ACCOUNT });
     setEditingAccountId(null);
   }
 }, [mode]);

 const handleEdit = (account) => {
   setFormData({
     name: account.name || '',
     broker: account.broker || '',
     initialCapital: account.initialCapital || '',
     currentEquity: account.currentEquity || account.initialCapital || '',
     phase: account.phase || 'Evaluation',
     profitTarget: account.profitTarget || 10,
     maxDailyLoss: account.maxDailyLoss || 5,
     maxTotalLoss: account.maxTotalLoss || 10,
     minTradingDays: account.minTradingDays || 4,
     consistencyRuleCap: account.consistencyRuleCap || 30,
     dailyLossLimit: account.dailyLossLimit || '',
     maxDrawdownPercent: account.maxDrawdownPercent || ''
   });
   setEditingAccountId(account.id);
   setMode('edit');
 };

 const handleSubmit = async (e) => {
   e.preventDefault();

   const payload = {
     name: formData.name.trim(),
     broker: formData.broker.trim(),
     initialCapital: parseFloat(formData.initialCapital) || 0,
     currentEquity: parseFloat(formData.currentEquity) || parseFloat(formData.initialCapital) || 0,
     phase: formData.phase,
     profitTarget: parseFloat(formData.profitTarget) || 0,
     maxDailyLoss: parseFloat(formData.maxDailyLoss) || 0,
     maxTotalLoss: parseFloat(formData.maxTotalLoss) || 0,
     minTradingDays: parseInt(formData.minTradingDays) || 0,
     consistencyRuleCap: parseFloat(formData.consistencyRuleCap) || 30,
     dailyLossLimit: parseFloat(formData.dailyLossLimit) || 0,
     maxDrawdownPercent: parseFloat(formData.maxDrawdownPercent) || 0
   };

   try {
     if (mode === 'edit' && editingAccountId) {
       await updateAccount(editingAccountId, payload);
       setMode('list');
       setEditingAccountId(null);
     } else {
       await addAccount(payload);
       setMode('list');
     }
     setFormData({ ...EMPTY_ACCOUNT });
   } catch (err) {
     // Error already toasted in context
   }
 };

 const handleDelete = async (accountId) => {
   try {
     await deleteAccount(accountId);
     setDeleteConfirmId(null);
   } catch (err) {
     // Error already toasted
   }
 };

 const handleChange = (field, value) => {
   setFormData((prev) => ({ ...prev, [field]: value }));
 };

 const getPhaseColor = (phase) => {
   if (phase === 'Funded') return 'text-[#0ecb81] bg-[rgba(14,203,129,0.1)] border-[#0ecb81]';
   if (phase === 'Verification') return 'text-[#3b82f6] bg-[rgba(59,130,246,0.1)] border-[#3b82f6]';
   return 'text-[#d4af37] bg-[rgba(212,175,55,0.1)] border-[#d4af37]';
 };

 return (
   <div className="modal-overlay" onClick={onClose}>
     <div
       className="modal-content w-full max-w-2xl"
       onClick={(e) => e.stopPropagation()}
     >
       {/* Header */}
       <div className="modal-header">
         <div className="flex items-center gap-2">
           <Wallet size={20} className="text-[#d4af37]" />
           <h2 className="text-lg font-bold text-[#e2e8f0]">
             {mode === 'list' && 'Account Manager'}
             {mode === 'add' && 'Add New Account'}
             {mode === 'edit' && 'Edit Account'}
           </h2>
         </div>
         <div className="flex items-center gap-2">
           {mode === 'list' && (
             <button
               onClick={() => setMode('add')}
               className="btn-primary text-sm py-1.5 px-3"
             >
               <Plus size={14} />
               <span>Add Account</span>
             </button>
           )}
           {(mode === 'add' || mode === 'edit') && (
             <button
               onClick={() => {
                 setMode('list');
                 setEditingAccountId(null);
                 setFormData({ ...EMPTY_ACCOUNT });
               }}
               className="btn-secondary text-sm py-1.5 px-3"
             >
               Back to List
             </button>
           )}
           <button
             onClick={onClose}
             className="p-1.5 rounded-lg text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#111827] transition-colors"
           >
             <X size={20} />
           </button>
         </div>
       </div>

       {/* Body */}
       <div className="modal-body">
         {mode === 'list' && (
           <div className="space-y-3">
             {accounts.length === 0 ? (
               <div className="empty-state py-8">
                 <Wallet size={40} className="empty-state-icon" />
                 <p className="empty-state-title">No Accounts Yet</p>
                 <p className="empty-state-desc">
                   Create your first trading account to start tracking performance and managing prop firm phases.
                 </p>
                 <button onClick={() => setMode('add')} className="btn-primary mt-4">
                   <Plus size={16} />
                   Create First Account
                 </button>
               </div>
             ) : (
               accounts.map((account) => (
                 <div
                   key={account.id}
                   className={`account-card ${activeAccount === account.id ? 'active' : ''}`}
                   onClick={() => switchAccount(account.id)}
                 >
                   <div className="flex items-center gap-3 min-w-0">
                     <div
                       className={`w-3 h-3 rounded-full flex-shrink-0 ${
                         account.phase === 'Funded'
                           ? 'bg-[#0ecb81]'
                           : account.phase === 'Verification'
                           ? 'bg-[#3b82f6]'
                           : 'bg-[#d4af37]'
                       }`}
                     />
                     <div className="min-w-0">
                       <p className="text-sm font-semibold text-[#e2e8f0] truncate">
                         {account.name}
                       </p>
                       <p className="text-xs text-[#64748b] truncate">
                         {account.broker || 'No broker'} • ${(account.initialCapital || 0).toLocaleString()} capital
                       </p>
                     </div>
                   </div>

                   <div className="flex items-center gap-2 flex-shrink-0">
                     <span
                       className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${getPhaseColor(
                         account.phase
                       )}`}
                     >
                       {account.phase}
                     </span>

                     {activeAccount === account.id && (
                       <CheckCircle2 size={16} className="text-[#d4af37]" />
                     )}

                     <button
                       onClick={(e) => {
                         e.stopPropagation();
                         handleEdit(account);
                       }}
                       className="p-1.5 rounded-md text-[#64748b] hover:text-[#3b82f6] hover:bg-[rgba(59,130,246,0.1)] transition-colors"
                     >
                       <Edit3 size={14} />
                     </button>

                     <button
                       onClick={(e) => {
                         e.stopPropagation();
                         setDeleteConfirmId(account.id);
                       }}
                       className="p-1.5 rounded-md text-[#64748b] hover:text-[#f6465d] hover:bg-[rgba(246,70,93,0.1)] transition-colors"
                     >
                       <Trash2 size={14} />
                     </button>
                   </div>
                 </div>
               ))
             )}

             {/* Delete Confirmation */}
             {deleteConfirmId && (
               <div className="mt-4 p-4 rounded-lg bg-[rgba(246,70,93,0.05)] border border-[#f6465d]/30">
                 <div className="flex items-start gap-3">
                   <AlertTriangle size={20} className="text-[#f6465d] flex-shrink-0 mt-0.5" />
                   <div className="flex-1">
                     <p className="text-sm font-semibold text-[#f6465d]">
                       Delete Account & All Trades?
                     </p>
                     <p className="text-xs text-[#94a3b8] mt-1">
                       This will permanently delete this account and all associated trade records. This action cannot be undone.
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
           </div>
         )}

         {(mode === 'add' || mode === 'edit') && (
           <form onSubmit={handleSubmit} className="space-y-4">
             {/* Basic Info */}
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div className="form-group">
                 <label className="form-label flex items-center gap-1.5">
                   <Wallet size={12} />
                   Account Name
                 </label>
                 <input
                   type="text"
                   value={formData.name}
                   onChange={(e) => handleChange('name', e.target.value)}
                   placeholder="e.g., FTMO 100K Challenge"
                   className="input-field"
                   required
                 />
               </div>

               <div className="form-group">
                 <label className="form-label flex items-center gap-1.5">
                   <Building2 size={12} />
                   Broker
                 </label>
                 <input
                   type="text"
                   value={formData.broker}
                   onChange={(e) => handleChange('broker', e.target.value)}
                   placeholder="e.g., FTMO, MyForexFunds"
                   className="input-field"
                 />
               </div>
             </div>

             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div className="form-group">
                 <label className="form-label flex items-center gap-1.5">
                   <DollarSign size={12} />
                   Initial Capital
                 </label>
                 <input
                   type="number"
                   step="0.01"
                   min="0"
                   value={formData.initialCapital}
                   onChange={(e) => handleChange('initialCapital', e.target.value)}
                   placeholder="100000"
                   className="input-field"
                   required
                 />
               </div>

               <div className="form-group">
                 <label className="form-label flex items-center gap-1.5">
                   <DollarSign size={12} />
                   Current Equity
                 </label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.currentEquity}
                   onChange={(e) => handleChange('currentEquity', e.target.value)}
                   placeholder={formData.initialCapital || '100000'}
                   className="input-field"
                 />
               </div>
             </div>

             {/* Account Phase */}
             <div className="form-group">
               <label className="form-label flex items-center gap-1.5">
                 <TrendingUp size={12} />
                 Account Phase
               </label>
               <div className="flex flex-wrap gap-2">
                 {PHASES.map((phase) => (
                   <button
                     key={phase}
                     type="button"
                     onClick={() => handleChange('phase', phase)}
                     className={`chip ${
                       formData.phase === phase ? 'active-gold' : ''
                     }`}
                   >
                     {phase}
                   </button>
                 ))}
               </div>
             </div>

             {/* Prop Firm Targets */}
             <div className="border-t border-[#1f2937] pt-4">
               <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                 <Trophy size={12} />
                 Prop Firm Targets & Limits
               </p>

               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <TrendingUp size={12} />
                     Profit Target (%)
                   </label>
                   <input
                     type="number"
                     step="0.1"
                     min="0"
                     value={formData.profitTarget}
                     onChange={(e) => handleChange('profitTarget', e.target.value)}
                     className="input-field"
                   />
                 </div>

                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <ShieldAlert size={12} />
                     Max Daily Loss (%)
                   </label>
                   <input
                     type="number"
                     step="0.1"
                     min="0"
                     value={formData.maxDailyLoss}
                     onChange={(e) => handleChange('maxDailyLoss', e.target.value)}
                     className="input-field"
                   />
                 </div>

                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <ShieldAlert size={12} />
                     Max Total Loss (%)
                   </label>
                   <input
                     type="number"
                     step="0.1"
                     min="0"
                     value={formData.maxTotalLoss}
                     onChange={(e) => handleChange('maxTotalLoss', e.target.value)}
                     className="input-field"
                   />
                 </div>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <Calendar size={12} />
                     Min Trading Days
                   </label>
                   <input
                     type="number"
                     min="0"
                     value={formData.minTradingDays}
                     onChange={(e) => handleChange('minTradingDays', e.target.value)}
                     className="input-field"
                   />
                 </div>

                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <Percent size={12} />
                     Consistency Rule Cap (%)
                   </label>
                   <input
                     type="number"
                     step="0.1"
                     min="0"
                     max="100"
                     value={formData.consistencyRuleCap}
                     onChange={(e) => handleChange('consistencyRuleCap', e.target.value)}
                     className="input-field"
                     title="Max % of total profit any single day can represent"
                   />
                 </div>

                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <DollarSign size={12} />
                     Daily Loss Limit ($)
                   </label>
                   <input
                     type="number"
                     step="0.01"
                     min="0"
                     value={formData.dailyLossLimit}
                     onChange={(e) => handleChange('dailyLossLimit', e.target.value)}
                     className="input-field"
                     placeholder="e.g., 5000"
                   />
                 </div>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                 <div className="form-group">
                   <label className="form-label flex items-center gap-1.5">
                     <Percent size={12} />
                     Max Drawdown (%)
                   </label>
                   <input
                     type="number"
                     step="0.1"
                     min="0"
                     value={formData.maxDrawdownPercent}
                     onChange={(e) => handleChange('maxDrawdownPercent', e.target.value)}
                     className="input-field"
                     placeholder="e.g., 10"
                   />
                 </div>
               </div>
             </div>

             {/* Submit */}
             <div className="modal-footer !px-0 !pb-0 !border-t-0">
               <button
                 type="button"
                 onClick={() => {
                   setMode('list');
                   setEditingAccountId(null);
                   setFormData({ ...EMPTY_ACCOUNT });
                 }}
                 className="btn-secondary"
               >
                 Cancel
               </button>
               <button type="submit" className="btn-primary">
                 <Save size={16} />
                 {mode === 'edit' ? 'Update Account' : 'Create Account'}
               </button>
             </div>
           </form>
         )}
       </div>
     </div>
   </div>
 );
}
