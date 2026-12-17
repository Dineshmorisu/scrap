import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { SCRAP_STAGES, formatDateTime } from '../utils/formatters';

/**
 * Shared 6-stage visual timeline used across Client JobTracking, CompanyJobs, and AdminRequests.
 */
const StageTimeline = ({ currentStage, stageHistory = [] }) => {
  const currentIdx = SCRAP_STAGES.findIndex((s) => s.key === currentStage);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {SCRAP_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIdx || currentStage === 'certificate_generated';
          const isCurrent = idx === currentIdx && currentStage !== 'certificate_generated';
          const historyEntry = stageHistory.find((h) => h.stage === stage.key);

          return (
            <div
              key={stage.key}
              className={`rounded-xl border p-3.5 transition-all ${
                isCompleted
                  ? 'theme-alert-success'
                  : isCurrent
                  ? 'theme-accent-box ring-1 ring-[var(--accent-primary)]'
                  : 'bg-surface-muted border-edge opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCompleted ? (
                    <CheckCircle2 size={18} className="shrink-0" />
                  ) : isCurrent ? (
                    <Clock size={18} className="shrink-0 animate-pulse" />
                  ) : (
                    <span className="h-4 w-4 rounded-full border border-edge-input text-[10px] flex items-center justify-center text-content-muted shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <span className="text-xs font-bold text-content">{stage.label}</span>
                </div>
                <span className="text-[10px] font-mono text-content-muted">#{idx + 1}</span>
              </div>
              <p className="text-[11px] text-content-secondary mt-1.5">{stage.description}</p>
              {historyEntry && (
                <div className="mt-2 pt-2 border-t border-edge text-[11px] text-content-secondary space-y-0.5">
                  {historyEntry.notes && <p className="line-clamp-2">{historyEntry.notes}</p>}
                  <p className="text-[10px] text-content-muted">{formatDateTime(historyEntry.updatedAt)}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StageTimeline;
