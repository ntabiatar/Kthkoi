// src/components/Toast.jsx
import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info
};

const COLORS = {
  success: 'text-[#0ecb81] border-[#0ecb81] bg-[rgba(14,203,129,0.1)]',
  error: 'text-[#f6465d] border-[#f6465d] bg-[rgba(246,70,93,0.1)]',
  warning: 'text-[#f0b90b] border-[#f0b90b] bg-[rgba(240,185,11,0.1)]',
  info: 'text-[#3b82f6] border-[#3b82f6] bg-[rgba(59,130,246,0.1)]'
};

export default function Toast({ toast }) {
  const [exiting, setExiting] = useState(false);
  const Icon = ICONS[toast.type] || Info;

  useEffect(() => {
    const timer = setTimeout(() => {
      setExiting(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`pointer-events-auto toast ${toast.type} ${exiting ? 'toast-exit' : ''} flex items-center gap-3`}
    >
      <Icon size={18} className="flex-shrink-0" />
      <span className="flex-1 text-sm font-medium">{toast.message}</span>
    </div>
  );
}
