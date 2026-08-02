// src/components/EmptyState.jsx
import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description, action, actionLabel, icon: Icon = Inbox }) {
  return (
    <div className="empty-state border border-[#1f2937] rounded-xl bg-[#0b0e14]">
      <Icon size={48} className="empty-state-icon" />
      <p className="empty-state-title">{title}</p>
      <p className="empty-state-desc">{description}</p>
      {action && actionLabel && (
        <button onClick={action} className="btn-primary mt-4">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
