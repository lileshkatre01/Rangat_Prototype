import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { ModerationCase, MomentItem } from '../types/rangat';

interface ModerationModalProps {
  targetMoment: MomentItem | null;
  cases: ModerationCase[];
  onClose: () => void;
  onSubmitReport: (
    moment: MomentItem,
    reason: ModerationCase['reason'],
  ) => void;
  onResolveCase: (
    caseId: string,
    momentId: string,
    decision: 'approved' | 'removed',
  ) => void;
}

const REASON_OPTIONS: {
  id: ModerationCase['reason'];
  label: string;
  sla: string;
}[] = [
  {
    id: 'nudity_impersonation',
    label: 'Nudity / Deepfake / Impersonation',
    sla: '2h IT Rules SLA · Auto-hidden immediately',
  },
  {
    id: 'govt_court_order',
    label: 'Govt / Court Removal Order',
    sla: '3h IT Rules SLA · Audit log required',
  },
  {
    id: 'spam_fake',
    label: 'Fake Location / Commercial Spam',
    sla: 'Standard moderation queue',
  },
];

export function ModerationModal({
  targetMoment,
  cases,
  onClose,
  onSubmitReport,
  onResolveCase,
}: ModerationModalProps) {
  const [view, setView] = useState<'report' | 'admin'>(
    targetMoment ? 'report' : 'admin',
  );
  const [reason, setReason] = useState<ModerationCase['reason']>(
    'nudity_impersonation',
  );

  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-xs sm:items-center">
      <div className="flex max-h-[88%] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#2E2A5B]" />
            <div>
              <h2 className="text-sm font-extrabold text-[#2E2A5B]">
                Safety &amp; Moderation Flow (Demo)
              </h2>
              <p className="text-[10px] text-slate-500">
                India IT Rules 2h/3h Takedown &amp; Audit Log Preview
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close moderation demo"
            className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Switch View */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#F5F5FA] p-2">
          <button
            type="button"
            disabled={!targetMoment}
            onClick={() => setView('report')}
            className={`rounded-lg py-1.5 text-xs font-bold ${
              view === 'report'
                ? 'bg-[#B33A62] text-white'
                : 'text-slate-600 disabled:opacity-40'
            }`}
          >
            1. User Report
          </button>
          <button
            type="button"
            onClick={() => setView('admin')}
            className={`rounded-lg py-1.5 text-xs font-bold ${
              view === 'admin' ? 'bg-[#2E2A5B] text-white' : 'text-slate-600'
            }`}
          >
            2. Admin Queue ({cases.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {view === 'report' && targetMoment ? (
            <>
              <div className="rounded-xl bg-[#F8F8FB] p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Reporting Moment at
                </p>
                <p className="text-xs font-extrabold text-[#1D1B38]">
                  {targetMoment.placeTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  "{targetMoment.caption}" — by {targetMoment.userName}
                </p>
              </div>

              <div className="space-y-1.5">
                {REASON_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReason(opt.id)}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      reason === opt.id
                        ? 'border-[#B33A62] bg-[#B33A62]/8'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-[#1D1B38]">
                      {opt.label}
                    </p>
                    <p className="text-[10px] font-semibold text-[#B33A62]">
                      {opt.sla}
                    </p>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onSubmitReport(targetMoment, reason);
                  setView('admin');
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B33A62] py-2.5 text-xs font-extrabold text-white"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Submit Report &amp; Hide From Public Feed</span>
              </button>
            </>
          ) : cases.length === 0 ? (
            <div className="rounded-xl bg-[#F8F8FB] p-5 text-center text-xs text-slate-500">
              No active moderation reports yet. Tap the Flag icon on any Moment
              in the Feed to test the 2h/3h takedown workflow.
            </div>
          ) : (
            cases.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-[#F8F8FB] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      item.status === 'hidden_review'
                        ? 'bg-amber-100 text-amber-900'
                        : item.status === 'approved'
                          ? 'bg-[#0F7A6C]/15 text-[#0B6156]'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    <ShieldAlert className="h-3 w-3" />
                    {item.status === 'hidden_review'
                      ? 'Hidden · Pending Review'
                      : item.status === 'approved'
                        ? 'Approved & Restored'
                        : 'Removed · Logged'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Clock className="h-3 w-3" />
                    {item.slaLabel}
                  </span>
                </div>

                <p className="mt-1.5 text-xs font-extrabold text-[#1D1B38]">
                  {item.placeTitle}
                </p>
                <p className="text-[11px] text-slate-600">"{item.caption}"</p>
                <p className="mt-1 font-mono text-[10px] text-slate-500">
                  Audit: {item.auditNote}
                </p>

                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onResolveCase(item.id, item.momentId, 'approved')
                    }
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F7A6C] py-1.5 text-[11px] font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Restore to Feed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onResolveCase(item.id, item.momentId, 'removed')
                    }
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-600 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove &amp; Log</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
