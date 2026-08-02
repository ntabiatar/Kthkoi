// src/components/TradeModal.jsx
import React, { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import {
 X,
 Plus,
 Trash2,
 Camera,
 Upload,
 Calculator,
 Brain,
 Tag,
 FileText,
 TrendingUp,
 TrendingDown,
 Save,
 Image as ImageIcon,
 GripVertical
} from 'lucide-react';
import {
 calculateBlendedEntry,
 calculateBlendedExit,
 calculateRealizedRR,
 computeLots,
 calculateNotionalExposure,
 calculateMargin,
 calculateBreakeven,
 calculateRecoveryPercent
} from '../utils/calculations';
import { formatCurrency } from '../utils/helpers';

const DIRECTIONS = ['Buy', 'Sell'];
const SESSIONS = ['London', 'New York', 'Asian', 'Sydney', 'Overlap'];
const MARKET_CONDITIONS = ['Trending', 'Ranging', 'Volatile', 'Low Volatility', 'News Driven', 'Consolidation'];
const EXIT_REASONS = ['Target Hit', 'Stop Loss', 'Manual Close', 'Trailing Stop', 'Time Stop', 'Breakeven', 'Reversal Signal', 'Margin Call'];
const STATUSES = ['Closed', 'Open'];

const INDICATORS = [
 'EMA', 'SMA', 'VWAP', 'RSI', 'MACD', 'Bollinger Bands', 'Fibonacci',
 'Support/Resistance', 'Volume Profile', 'Order Flow', 'Market Structure',
 'Liquidity', 'Fair Value Gap', 'Order Block', 'Breaker Block', 'Mitigation Block',
 'Ichimoku', 'ATR', 'Stochastic', 'CCI', 'ADX', 'Parabolic SAR'
];

const EMOTIONS = [
 'Confident', 'Neutral', 'Anxious', 'Greedy', 'Fearful', 'Patient',
 'Impatient', 'Disciplined', 'Reckless', 'Focused', 'Distracted',
 'Excited', 'Bored', 'Frustrated', 'Hopeful', 'Regretful'
];

const MISTAKE_TAGS = [
 'None', 'Chasing Price', 'No Stop Loss', 'Overleveraged', 'Revenge Trading',
 'Early Exit', 'FOMO Entry', 'Ignored Plan', 'Moved Stop', 'Added to Loser'
];

const DEFAULT_SYMBOLS = [
 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'NZDUSD',
 'EURGBP', 'GBPJPY', 'XAUUSD', 'US30', 'NAS100', 'SPX500',
 'NQ', 'ES', 'CL', 'NG', 'BTCUSD', 'ETHUSD'
];

export default function TradeModal({ trade, account, onClose }) {
 const { addTrade, updateTrade, riskLockout, addToast } = useContext(AppContext);
 const isEditing = !!trade;
 const fileInputRef = useRef(null);
 const pasteAreaRef = useRef(null);

 // Form state
 const [formData, setFormData] = useState({
   date: '',
   time: '',
   symbol: '',
   customSymbol: '',
   direction: 'Buy',
   spread: '',
   slippage: '',
   setup: '',
   strategy: '',
   pattern: '',
   session: '',
   indicators: [],
   scaleInEntries: [{ price: '', lots: '' }],
   scaleOutExits: [{ price: '', lots: '' }],
   blendedEntryPrice: '',
   blendedExitPrice: '',
   realizedRR: '',
   accountEquity: '',
   riskPercent: '1',
   riskUSD: '',
   commission: '',
   stopDistance: '',
   computedLots: '',
   manualLots: '',
   notionalExposure: '',
   margin: '',
   breakevenPrice: '',
   recoveryPercent: '',
   convictionScore: 5,
   preTradeEmotion: '',
   duringTradeEmotion: '',
   marketCondition: '',
   exitReason: '',
   mistakeTags: [],
   marketMovement: '',
   riskRewardNotes: '',
   watchlistPairs: '',
   pnl: '',
   status: 'Closed',
   chartImageFile: null,
   removeChartImage: false
 });

 const [imagePreview, setImagePreview] = useState(null);
 const [showCustomSymbol, setShowCustomSymbol] = useState(false);
 const [savedSymbols, setSavedSymbols] = useState(() => {
   const stored = localStorage.getItem('khoiban_symbols');
   return stored ? JSON.parse(stored) : [];
 });

 // Initialize form when editing
 useEffect(() => {
   if (trade) {
     setFormData({
       date: trade.date || '',
       time: trade.time || '',
       symbol: trade.symbol || '',
       customSymbol: '',
       direction: trade.direction || 'Buy',
       spread: trade.spread || '',
       slippage: trade.slippage || '',
       setup: trade.setup || '',
       strategy: trade.strategy || '',
       pattern: trade.pattern || '',
       session: trade.session || '',
       indicators: trade.indicators || [],
       scaleInEntries: trade.scaleInEntries?.length > 0 ? trade.scaleInEntries : [{ price: '', lots: '' }],
       scaleOutExits: trade.scaleOutExits?.length > 0 ? trade.scaleOutExits : [{ price: '', lots: '' }],
       blendedEntryPrice: trade.blendedEntryPrice || '',
       blendedExitPrice: trade.blendedExitPrice || '',
       realizedRR: trade.realizedRR || '',
       accountEquity: trade.accountEquity || account?.currentEquity || account?.initialCapital || '',
       riskPercent: trade.riskPercent || '1',
       riskUSD: trade.riskUSD || '',
       commission: trade.commission || '',
       stopDistance: trade.stopDistance || '',
       computedLots: trade.computedLots || '',
       manualLots: trade.manualLots || '',
       notionalExposure: trade.notionalExposure || '',
       margin: trade.margin || '',
       breakevenPrice: trade.breakevenPrice || '',
       recoveryPercent: trade.recoveryPercent || '',
       convictionScore: trade.convictionScore || 5,
       preTradeEmotion: trade.preTradeEmotion || '',
       duringTradeEmotion: trade.duringTradeEmotion || '',
       marketCondition: trade.marketCondition || '',
       exitReason: trade.exitReason || '',
       mistakeTags: trade.mistakeTags || [],
       marketMovement: trade.marketMovement || '',
       riskRewardNotes: trade.riskRewardNotes || '',
       watchlistPairs: trade.watchlistPairs || '',
       pnl: trade.pnl || '',
       status: trade.status || 'Closed',
       chartImageFile: null,
       removeChartImage: false
     });

     // Load existing image preview
     if (trade.chartImage) {
       // We'll load it async
       loadTradeImage(trade.chartImage);
     }
   } else {
     // New trade defaults
     setFormData((prev) => ({
       ...prev,
       date: new Date().toISOString().split('T')[0],
       time: new Date().toTimeString().slice(0, 5),
       accountEquity: account?.currentEquity || account?.initialCapital || ''
     }));
   }
 }, [trade, account]);

 // Async load trade image
 const loadTradeImage = useCallback(async (imageId) => {
   // This would need getTradeImage from context, but we'll handle it differently
   // For now, we'll skip since the context method requires async and we can't use hooks conditionally
 }, []);

 // Live calculations
 useEffect(() => {
   // Blended Entry
   const blendedEntry = calculateBlendedEntry(formData.scaleInEntries);
   // Blended Exit
   const blendedExit = calculateBlendedExit(formData.scaleOutExits);
   // Realized R:R
   const rr = calculateRealizedRR(blendedEntry, blendedExit, formData.stopDistance, formData.direction);

   setFormData((prev) => ({
     ...prev,
     blendedEntryPrice: blendedEntry || prev.blendedEntryPrice,
     blendedExitPrice: blendedExit || prev.blendedExitPrice,
     realizedRR: rr || prev.realizedRR
   }));
 }, [formData.scaleInEntries, formData.scaleOutExits, formData.stopDistance, formData.direction]);

 // Position sizer calculations
 useEffect(() => {
   const equity = parseFloat(formData.accountEquity) || 0;
   const riskPct = parseFloat(formData.riskPercent) || 0;
   const stopPips = parseFloat(formData.stopDistance) || 0;

   // Compute lots if manual lots not set
   const computed = computeLots(equity, riskPct, stopPips, 10);
   const lotsToUse = parseFloat(formData.manualLots) || computed;

   // Notional exposure
   const entryPrice = parseFloat(formData.blendedEntryPrice) || 1;
   const notional = calculateNotionalExposure(lotsToUse, entryPrice);

   // Margin (1:30 leverage)
   const margin = calculateMargin(notional, 30);

   // Breakeven
   const breakeven = calculateBreakeven(
     entryPrice,
     parseFloat(formData.spread) || 0,
     parseFloat(formData.commission) || 0,
     lotsToUse,
     formData.direction
   );

   // Risk USD
   const riskUSD = equity * (riskPct / 100);

   // Recovery percent (from peak equity)
   const peakEquity = account?.initialCapital || equity;
   const recovery = calculateRecoveryPercent(equity, peakEquity);

   setFormData((prev) => ({
     ...prev,
     computedLots: computed,
     notionalExposure: notional,
     margin: margin,
     breakevenPrice: breakeven,
     riskUSD: riskUSD || prev.riskUSD,
     recoveryPercent: recovery
   }));
 }, [
   formData.accountEquity,
   formData.riskPercent,
   formData.stopDistance,
   formData.manualLots,
   formData.blendedEntryPrice,
   formData.spread,
   formData.commission,
   formData.direction,
   account
 ]);

 // Paste image handler
 useEffect(() => {
   function handlePaste(e) {
     const items = e.clipboardData?.items;
     if (!items) return;

     for (let i = 0; i < items.length; i++) {
       if (items[i].type.indexOf('image') !== -1) {
         const blob = items[i].getAsFile();
         if (blob) {
           handleImageFile(blob);
           e.preventDefault();
           break;
         }
       }
     }
   }

   document.addEventListener('paste', handlePaste);
   return () => document.removeEventListener('paste', handlePaste);
 }, []);

 const handleImageFile = (file) => {
   if (!file || !file.type.startsWith('image/')) {
     addToast('Please select a valid image file', 'error');
     return;
   }

   // Compress image
   const reader = new FileReader();
   reader.onload = (e) => {
     const img = new Image();
     img.onload = () => {
       const canvas = document.createElement('canvas');
       const maxWidth = 1200;
       const maxHeight = 1200;
       let { width, height } = img;

       if (width > maxWidth || height > maxHeight) {
         const ratio = Math.min(maxWidth / width, maxHeight / height);
         width *= ratio;
         height *= ratio;
       }

       canvas.width = width;
       canvas.height = height;
       const ctx = canvas.getContext('2d');
       ctx.drawImage(img, 0, 0, width, height);

       canvas.toBlob((blob) => {
         const compressedFile = new File([blob], file.name, { type: 'image/jpeg' });
         setFormData((prev) => ({
           ...prev,
           chartImageFile: compressedFile,
           removeChartImage: false
         }));
         setImagePreview(canvas.toDataURL('image/jpeg', 0.8));
       }, 'image/jpeg', 0.8);
     };
     img.src = e.target.result;
   };
   reader.readAsDataURL(file);
 };

 const handleFileSelect = (e) => {
   const file = e.target.files[0];
   if (file) handleImageFile(file);
 };

 const removeImage = () => {
   setFormData((prev) => ({
     ...prev,
     chartImageFile: null,
     removeChartImage: true
   }));
   setImagePreview(null);
   if (fileInputRef.current) fileInputRef.current.value = '';
 };

 const handleChange = (field, value) => {
   setFormData((prev) => ({ ...prev, [field]: value }));
 };

 const toggleChip = (field, value) => {
   setFormData((prev) => {
     const current = prev[field] || [];
     if (current.includes(value)) {
       return { ...prev, [field]: current.filter((v) => v !== value) };
     }
     return { ...prev, [field]: [...current, value] };
   });
 };

 // Scale In/Out handlers
 const addScaleIn = () => {
   setFormData((prev) => ({
     ...prev,
     scaleInEntries: [...prev.scaleInEntries, { price: '', lots: '' }]
   }));
 };

 const removeScaleIn = (index) => {
   setFormData((prev) => ({
     ...prev,
     scaleInEntries: prev.scaleInEntries.filter((_, i) => i !== index)
   }));
 };

 const updateScaleIn = (index, field, value) => {
   setFormData((prev) => {
     const updated = [...prev.scaleInEntries];
     updated[index] = { ...updated[index], [field]: value };
     return { ...prev, scaleInEntries: updated };
   });
 };

 const addScaleOut = () => {
   setFormData((prev) => ({
     ...prev,
     scaleOutExits: [...prev.scaleOutExits, { price: '', lots: '' }]
   }));
 };

 const removeScaleOut = (index) => {
   setFormData((prev) => ({
     ...prev,
     scaleOutExits: prev.scaleOutExits.filter((_, i) => i !== index)
   }));
 };

 const updateScaleOut = (index, field, value) => {
   setFormData((prev) => {
     const updated = [...prev.scaleOutExits];
     updated[index] = { ...updated[index], [field]: value };
     return { ...prev, scaleOutExits: updated };
   });
 };

 const handleSymbolSelect = (symbol) => {
   if (symbol === 'custom') {
     setShowCustomSymbol(true);
     setFormData((prev) => ({ ...prev, symbol: '' }));
   } else {
     setShowCustomSymbol(false);
     setFormData((prev) => ({ ...prev, symbol }));
   }
 };

 const addCustomSymbol = () => {
   const custom = formData.customSymbol.trim().toUpperCase();
   if (custom && !savedSymbols.includes(custom) && !DEFAULT_SYMBOLS.includes(custom)) {
     const updated = [...savedSymbols, custom];
     setSavedSymbols(updated);
     localStorage.setItem('khoiban_symbols', JSON.stringify(updated));
   }
   if (custom) {
     setFormData((prev) => ({ ...prev, symbol: custom }));
     setShowCustomSymbol(false);
   }
 };

 const handleSubmit = async (e) => {
   e.preventDefault();

   if (riskLockout && !isEditing) {
     addToast('Cannot save trade: Risk lockout is active', 'error');
     return;
   }

   const payload = {
     ...formData,
     symbol: formData.symbol || formData.customSymbol,
     blendedEntryPrice: parseFloat(formData.blendedEntryPrice) || 0,
     blendedExitPrice: parseFloat(formData.blendedExitPrice) || 0,
     realizedRR: parseFloat(formData.realizedRR) || 0,
     pnl: parseFloat(formData.pnl) || 0
   };

   try {
     if (isEditing) {
       await updateTrade(trade.id, payload);
     } else {
       await addTrade(payload);
     }
     onClose();
   } catch (err) {
     // Error already toasted
   }
 };

 const allSymbols = [...DEFAULT_SYMBOLS, ...savedSymbols.filter((s) => !DEFAULT_SYMBOLS.includes(s))];

 return (
   <div className="modal-overlay" onClick={onClose}>
     <div
       className="modal-content w-full max-w-4xl"
       onClick={(e) => e.stopPropagation()}
     >
       {/* Header */}
       <div className="modal-header">
         <div className="flex items-center gap-2">
           {isEditing ? <Save size={20} className="text-[#3b82f6]" /> : <Plus size={20} className="text-[#d4af37]" />}
           <h2 className="text-lg font-bold text-[#e2e8f0]">
             {isEditing ? 'Update Trade' : 'Add New Trade'}
           </h2>
         </div>
         <button
           onClick={onClose}
           className="p-1.5 rounded-lg text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#111827] transition-colors"
         >
           <X size={20} />
         </button>
       </div>

       {/* Body */}
       <div className="modal-body space-y-6">
         <form id="trade-form" onSubmit={handleSubmit}>
           {/* Trade Details */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <TrendingUp size={16} className="text-[#d4af37]" />
               Trade Details
             </h3>
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <div className="form-group">
                 <label className="form-label">Date</label>
                 <input
                   type="date"
                   value={formData.date}
                   onChange={(e) => handleChange('date', e.target.value)}
                   className="input-field"
                   required
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Time</label>
                 <input
                   type="time"
                   value={formData.time}
                   onChange={(e) => handleChange('time', e.target.value)}
                   className="input-field"
                   required
                 />
               </div>
               <div className="form-group col-span-2">
                 <label className="form-label">Symbol</label>
                 {!showCustomSymbol ? (
                   <div className="flex gap-2">
                     <select
                       value={formData.symbol}
                       onChange={(e) => handleSymbolSelect(e.target.value)}
                       className="select-field flex-1"
                       required
                     >
                       <option value="">Select symbol...</option>
                       {allSymbols.map((s) => (
                         <option key={s} value={s}>{s}</option>
                       ))}
                       <option value="custom">+ Custom Asset...</option>
                     </select>
                   </div>
                 ) : (
                   <div className="flex gap-2">
                     <input
                       type="text"
                       value={formData.customSymbol}
                       onChange={(e) => handleChange('customSymbol', e.target.value.toUpperCase())}
                       placeholder="e.g., XAUUSD"
                       className="input-field flex-1"
                     />
                     <button
                       type="button"
                       onClick={addCustomSymbol}
                       className="btn-primary px-3"
                     >
                       Add
                     </button>
                     <button
                       type="button"
                       onClick={() => setShowCustomSymbol(false)}
                       className="btn-secondary px-3"
                     >
                       Cancel
                     </button>
                   </div>
                 )}
               </div>
             </div>

             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
               <div className="form-group">
                 <label className="form-label">Direction</label>
                 <div className="flex gap-2">
                   {DIRECTIONS.map((dir) => (
                     <button
                       key={dir}
                       type="button"
                       onClick={() => handleChange('direction', dir)}
                       className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-all ${
                         formData.direction === dir
                           ? dir === 'Buy'
                             ? 'bg-[rgba(14,203,129,0.15)] border-[#0ecb81] text-[#0ecb81]'
                             : 'bg-[rgba(246,70,93,0.15)] border-[#f6465d] text-[#f6465d]'
                           : 'border-[#1f2937] text-[#94a3b8] hover:border-[#374151]'
                       }`}
                     >
                       {dir === 'Buy' ? <TrendingUp size={14} className="inline mr-1" /> : <TrendingDown size={14} className="inline mr-1" />}
                       {dir}
                     </button>
                   ))}
                 </div>
               </div>
               <div className="form-group">
                 <label className="form-label">Spread (pips)</label>
                 <input
                   type="number"
                   step="0.1"
                   min="0"
                   value={formData.spread}
                   onChange={(e) => handleChange('spread', e.target.value)}
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Slippage (pips)</label>
                 <input
                   type="number"
                   step="0.01"
                   min="0"
                   value={formData.slippage}
                   onChange={(e) => handleChange('slippage', e.target.value)}
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Session</label>
                 <select
                   value={formData.session}
                   onChange={(e) => handleChange('session', e.target.value)}
                   className="select-field"
                 >
                   <option value="">Select...</option>
                   {SESSIONS.map((s) => (
                     <option key={s} value={s}>{s}</option>
                   ))}
                 </select>
               </div>
             </div>
           </div>

           {/* Setup & Strategy */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <Brain size={16} className="text-[#3b82f6]" />
               Setup & Strategy
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
               <div className="form-group">
                 <label className="form-label">Setup / Strategy</label>
                 <input
                   type="text"
                   value={formData.setup}
                   onChange={(e) => handleChange('setup', e.target.value)}
                   placeholder="e.g., ICT FVG"
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Strategy Name</label>
                 <input
                   type="text"
                   value={formData.strategy}
                   onChange={(e) => handleChange('strategy', e.target.value)}
                   placeholder="e.g., Smart Money Concepts"
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Pattern</label>
                 <input
                   type="text"
                   value={formData.pattern}
                   onChange={(e) => handleChange('pattern', e.target.value)}
                   placeholder="e.g., Double Bottom"
                   className="input-field"
                 />
               </div>
             </div>

             <div className="mt-4">
               <label className="form-label">Indicators Used</label>
               <div className="flex flex-wrap gap-2 mt-1">
                 {INDICATORS.map((ind) => (
                   <button
                     key={ind}
                     type="button"
                     onClick={() => toggleChip('indicators', ind)}
                     className={`chip ${formData.indicators.includes(ind) ? 'active' : ''}`}
                   >
                     {ind}
                   </button>
                 ))}
               </div>
             </div>
           </div>

           {/* Scaling Mechanics */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <GripVertical size={16} className="text-[#d4af37]" />
               Scaling Mechanics
             </h3>

             {/* Scale In */}
             <div className="mb-4">
               <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Scale In Entries</p>
               {formData.scaleInEntries.map((entry, idx) => (
                 <div key={idx} className="scale-row">
                   <input
                     type="number"
                     step="0.00001"
                     placeholder="Entry Price"
                     value={entry.price}
                     onChange={(e) => updateScaleIn(idx, 'price', e.target.value)}
                     className="input-field"
                   />
                   <input
                     type="number"
                     step="0.01"
                     min="0"
                     placeholder="Lots"
                     value={entry.lots}
                     onChange={(e) => updateScaleIn(idx, 'lots', e.target.value)}
                     className="input-field"
                   />
                   {formData.scaleInEntries.length > 1 && (
                     <button type="button" onClick={() => removeScaleIn(idx)}>
                       <Trash2 size={16} />
                     </button>
                   )}
                 </div>
               ))}
               <button
                 type="button"
                 onClick={addScaleIn}
                 className="text-xs text-[#d4af37] hover:text-[#f0b90b] font-medium flex items-center gap-1 mt-1"
               >
                 <Plus size={12} /> Add Scale In
               </button>
             </div>

             {/* Scale Out */}
             <div className="mb-4">
               <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wider mb-2">Scale Out Exits</p>
               {formData.scaleOutExits.map((exit, idx) => (
                 <div key={idx} className="scale-row">
                   <input
                     type="number"
                     step="0.00001"
                     placeholder="Exit Price"
                     value={exit.price}
                     onChange={(e) => updateScaleOut(idx, 'price', e.target.value)}
                     className="input-field"
                   />
                   <input
                     type="number"
                     step="0.01"
                     min="0"
                     placeholder="Lots"
                     value={exit.lots}
                     onChange={(e) => updateScaleOut(idx, 'lots', e.target.value)}
                     className="input-field"
                   />
                   {formData.scaleOutExits.length > 1 && (
                     <button type="button" onClick={() => removeScaleOut(idx)}>
                       <Trash2 size={16} />
                     </button>
                   )}
                 </div>
               ))}
               <button
                 type="button"
                 onClick={addScaleOut}
                 className="text-xs text-[#d4af37] hover:text-[#f0b90b] font-medium flex items-center gap-1 mt-1"
               >
                 <Plus size={12} /> Add Scale Out
               </button>
             </div>

             {/* Blended Calculations */}
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-3 rounded-lg bg-[#111827] border border-[#1f2937]">
               <div>
                 <p className="text-xs text-[#64748b] uppercase tracking-wider">Blended Entry</p>
                 <p className="text-sm font-bold text-[#e2e8f0]">
                   {formData.blendedEntryPrice ? parseFloat(formData.blendedEntryPrice).toFixed(5) : '—'}
                 </p>
               </div>
               <div>
                 <p className="text-xs text-[#64748b] uppercase tracking-wider">Blended Exit</p>
                 <p className="text-sm font-bold text-[#e2e8f0]">
                   {formData.blendedExitPrice ? parseFloat(formData.blendedExitPrice).toFixed(5) : '—'}
                 </p>
               </div>
               <div>
                 <p className="text-xs text-[#64748b] uppercase tracking-wider">Realized R:R</p>
                 <p className={`text-sm font-bold ${(formData.realizedRR || 0) >= 2 ? 'text-[#0ecb81]' : (formData.realizedRR || 0) >= 1 ? 'text-[#d4af37]' : 'text-[#f6465d]'}`}>
                   {formData.realizedRR ? parseFloat(formData.realizedRR).toFixed(2) : '—'}:1
                 </p>
               </div>
             </div>
           </div>

           {/* Chart Screenshot */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <Camera size={16} className="text-[#3b82f6]" />
               Chart Screenshot
             </h3>
             <div
               ref={pasteAreaRef}
               className="border-2 border-dashed border-[#1f2937] rounded-lg p-6 text-center hover:border-[#374151] transition-colors cursor-pointer"
               onClick={() => fileInputRef.current?.click()}
             >
               <input
                 ref={fileInputRef}
                 type="file"
                 accept="image/*"
                 onChange={handleFileSelect}
                 className="hidden"
               />
               {imagePreview ? (
                 <div className="relative inline-block">
                   <img src={imagePreview} alt="Chart preview" className="image-preview" />
                   <button
                     type="button"
                     onClick={(e) => {
                       e.stopPropagation();
                       removeImage();
                     }}
                     className="absolute -top-2 -right-2 p-1 bg-[#f6465d] rounded-full text-white hover:bg-[#dc2626]"
                   >
                     <X size={14} />
                   </button>
                 </div>
               ) : (
                 <div>
                   <ImageIcon size={32} className="mx-auto text-[#64748b] mb-2" />
                   <p className="text-sm text-[#94a3b8]">
                     Click to upload or <span className="text-[#d4af37]">paste</span> a chart screenshot
                   </p>
                   <p className="text-xs text-[#64748b] mt-1">JPG, PNG, WEBP supported</p>
                 </div>
               )}
             </div>
           </div>

           {/* Position Sizer & Risk Calculator */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <Calculator size={16} className="text-[#d4af37]" />
               Position Sizer & Risk Calculator
             </h3>
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <div className="form-group">
                 <label className="form-label">Account Equity ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.accountEquity}
                   onChange={(e) => handleChange('accountEquity', e.target.value)}
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Risk (%)</label>
                 <input
                   type="number"
                   step="0.01"
                   min="0"
                   max="100"
                   value={formData.riskPercent}
                   onChange={(e) => handleChange('riskPercent', e.target.value)}
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Risk USD ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.riskUSD}
                   onChange={(e) => handleChange('riskUSD', e.target.value)}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Commission ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   min="0"
                   value={formData.commission}
                   onChange={(e) => handleChange('commission', e.target.value)}
                   className="input-field"
                 />
               </div>
             </div>

             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
               <div className="form-group">
                 <label className="form-label">Stop Distance (pips)</label>
                 <input
                   type="number"
                   step="0.1"
                   min="0"
                   value={formData.stopDistance}
                   onChange={(e) => handleChange('stopDistance', e.target.value)}
                   className="input-field"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Computed Lots</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.computedLots}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Manual Override Lots</label>
                 <input
                   type="number"
                   step="0.01"
                   min="0"
                   value={formData.manualLots}
                   onChange={(e) => handleChange('manualLots', e.target.value)}
                   className="input-field"
                   placeholder={formData.computedLots || 'Auto'}
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Notional Exposure ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.notionalExposure}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
             </div>

             <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
               <div className="form-group">
                 <label className="form-label">Margin Required ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.margin}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Breakeven Price</label>
                 <input
                   type="number"
                   step="0.00001"
                   value={formData.breakevenPrice}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Recovery %</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.recoveryPercent}
                   className="input-field bg-[#111827]"
                   readOnly
                 />
               </div>
             </div>
           </div>

           {/* Psychology & Emotion Tracker */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <Brain size={16} className="text-[#d4af37]" />
               Psychology & Emotion Tracker
             </h3>

             {/* Conviction Score */}
             <div className="form-group">
               <label className="form-label">Conviction Score (1-10)</label>
               <div className="flex items-center gap-2">
                 <input
                   type="range"
                   min="1"
                   max="10"
                   value={formData.convictionScore}
                   onChange={(e) => handleChange('convictionScore', parseInt(e.target.value))}
                   className="flex-1 accent-[#d4af37]"
                 />
                 <span className="text-lg font-bold text-[#d4af37] w-8 text-center">
                   {formData.convictionScore}
                 </span>
               </div>
               <div className="flex justify-between text-[10px] text-[#64748b] mt-1 px-1">
                 <span>Weak</span>
                 <span>Neutral</span>
                 <span>Strong</span>
               </div>
             </div>

             {/* Pre-Trade Emotion */}
             <div className="mt-4">
               <label className="form-label">Pre-Trade Emotion</label>
               <div className="flex flex-wrap gap-2 mt-1">
                 {EMOTIONS.map((emo) => (
                   <button
                     key={emo}
                     type="button"
                     onClick={() => handleChange('preTradeEmotion', emo)}
                     className={`chip ${formData.preTradeEmotion === emo ? 'active-gold' : ''}`}
                   >
                     {emo}
                   </button>
                 ))}
               </div>
             </div>

             {/* During-Trade Emotion */}
             <div className="mt-4">
               <label className="form-label">During-Trade Emotion</label>
               <div className="flex flex-wrap gap-2 mt-1">
                 {EMOTIONS.map((emo) => (
                   <button
                     key={emo}
                     type="button"
                     onClick={() => handleChange('duringTradeEmotion', emo)}
                     className={`chip ${formData.duringTradeEmotion === emo ? 'active-gold' : ''}`}
                   >
                     {emo}
                   </button>
                 ))}
               </div>
             </div>
           </div>

           {/* Market Condition & Tags */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <Tag size={16} className="text-[#3b82f6]" />
               Market Condition & Tags
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div className="form-group">
                 <label className="form-label">Market Condition</label>
                 <select
                   value={formData.marketCondition}
                   onChange={(e) => handleChange('marketCondition', e.target.value)}
                   className="select-field"
                 >
                   <option value="">Select condition...</option>
                   {MARKET_CONDITIONS.map((c) => (
                     <option key={c} value={c}>{c}</option>
                   ))}
                 </select>
               </div>
               <div className="form-group">
                 <label className="form-label">Exit Reason</label>
                 <select
                   value={formData.exitReason}
                   onChange={(e) => handleChange('exitReason', e.target.value)}
                   className="select-field"
                 >
                   <option value="">Select reason...</option>
                   {EXIT_REASONS.map((r) => (
                     <option key={r} value={r}>{r}</option>
                   ))}
                 </select>
               </div>
             </div>

             <div className="mt-4">
               <label className="form-label">Mistakes / Behavior Tags</label>
               <div className="flex flex-wrap gap-2 mt-1">
                 {MISTAKE_TAGS.map((tag) => (
                   <button
                     key={tag}
                     type="button"
                     onClick={() => toggleChip('mistakeTags', tag)}
                     className={`chip ${
                       formData.mistakeTags.includes(tag)
                         ? tag === 'None'
                           ? 'active'
                           : 'border-[#f6465d] text-[#f6465d] bg-[rgba(246,70,93,0.1)]'
                         : ''
                     }`}
                   >
                     {tag}
                   </button>
                 ))}
               </div>
             </div>
           </div>

           {/* Notes & Observational Text Areas */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <FileText size={16} className="text-[#94a3b8]" />
               Notes & Observations
             </h3>
             <div className="space-y-4">
               <div className="form-group">
                 <label className="form-label">Market Movement Description</label>
                 <textarea
                   value={formData.marketMovement}
                   onChange={(e) => handleChange('marketMovement', e.target.value)}
                   placeholder="Describe how price moved during this trade..."
                   rows={3}
                   className="input-field resize-none"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Risk / Reward Observation Notes</label>
                 <textarea
                   value={formData.riskRewardNotes}
                   onChange={(e) => handleChange('riskRewardNotes', e.target.value)}
                   placeholder="Notes on R:R, stop placement, target levels..."
                   rows={3}
                   className="input-field resize-none"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Watchlist / Correlated Pairs</label>
                 <input
                   type="text"
                   value={formData.watchlistPairs}
                   onChange={(e) => handleChange('watchlistPairs', e.target.value)}
                   placeholder="e.g., EURUSD, GBPUSD, DXY"
                   className="input-field"
                 />
               </div>
             </div>
           </div>

           {/* PnL & Status */}
           <div className="border border-[#1f2937] rounded-lg p-4 bg-[#05070a]">
             <h3 className="section-title text-sm">
               <TrendingUp size={16} className={parseFloat(formData.pnl) >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'} />
               Trade Result
             </h3>
             <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
               <div className="form-group">
                 <label className="form-label">PnL ($)</label>
                 <input
                   type="number"
                   step="0.01"
                   value={formData.pnl}
                   onChange={(e) => handleChange('pnl', e.target.value)}
                   className={`input-field font-bold ${
                     parseFloat(formData.pnl) > 0
                       ? 'text-[#0ecb81]'
                       : parseFloat(formData.pnl) < 0
                       ? 'text-[#f6465d]'
                       : 'text-[#e2e8f0]'
                   }`}
                   placeholder="0.00"
                 />
               </div>
               <div className="form-group">
                 <label className="form-label">Status</label>
                 <select
                   value={formData.status}
                   onChange={(e) => handleChange('status', e.target.value)}
                   className="select-field"
                 >
                   {STATUSES.map((s) => (
                     <option key={s} value={s}>{s}</option>
                   ))}
                 </select>
               </div>
             </div>
           </div>
         </form>
       </div>

       {/* Footer */}
       <div className="modal-footer">
         <button
           type="button"
           onClick={onClose}
           className="btn-secondary"
         >
           Cancel
         </button>
         <button
           type="submit"
           form="trade-form"
           disabled={riskLockout && !isEditing}
           className={`btn-primary ${riskLockout && !isEditing ? 'opacity-50 cursor-not-allowed' : ''}`}
         >
           <Save size={16} />
           {isEditing ? 'Update Trade' : 'Save Trade'}
         </button>
       </div>
     </div>
   </div>
 );
}
