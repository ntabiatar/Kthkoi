// src/components/MT5SyncModal.jsx
import React, { useState } from 'react';
import { X, Server, User, Lock, RefreshCw, Link2 } from 'lucide-react';

export default function MT5SyncModal({ onClose }) {
  const [formData, setFormData] = useState({
    brokerName: '',
    server: '',
    loginId: '',
    investorPassword: ''
  });
  const [isConnecting, setIsConnecting] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsConnecting(true);

    // Simulate connection attempt
    setTimeout(() => {
      setIsConnecting(false);
      alert('MT5 Sync is a placeholder. In production, this would connect to your broker's MT5 server via API.');
      onClose();
    }, 1500);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <RefreshCw size={20} className="text-[#3b82f6]" />
            <h2 className="text-lg font-bold text-[#e2e8f0]">MT5 Sync</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#111827] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <p className="text-sm text-[#94a3b8] mb-4">
            Connect your MetaTrader 5 account to automatically import trades. Your credentials are stored locally and never sent to external servers.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-group">
              <label className="form-label flex items-center gap-1.5">
                <Server size={12} />
                Broker Name
              </label>
              <input
                type="text"
                value={formData.brokerName}
                onChange={(e) => handleChange('brokerName', e.target.value)}
                placeholder="e.g., IC Markets, Oanda"
                className="input-field"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label flex items-center gap-1.5">
                <Link2 size={12} />
                Server
              </label>
              <input
                type="text"
                value={formData.server}
                onChange={(e) => handleChange('server', e.target.value)}
                placeholder="e.g., ICMarketsSC-Demo"
                className="input-field"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label flex items-center gap-1.5">
                <User size={12} />
                Login ID
              </label>
              <input
                type="text"
                value={formData.loginId}
                onChange={(e) => handleChange('loginId', e.target.value)}
                placeholder="Your MT5 account number"
                className="input-field"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label flex items-center gap-1.5">
                <Lock size={12} />
                Investor Password
              </label>
              <input
                type="password"
                value={formData.investorPassword}
                onChange={(e) => handleChange('investorPassword', e.target.value)}
                placeholder="Investor password (read-only)"
                className="input-field"
                required
              />
            </div>

            <div className="modal-footer !px-0 !pb-0 !border-t-0">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button
                type="submit"
                disabled={isConnecting}
                className={`btn-primary ${isConnecting ? 'opacity-70' : ''}`}
              >
                {isConnecting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Link2 size={16} />
                    Connect
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
