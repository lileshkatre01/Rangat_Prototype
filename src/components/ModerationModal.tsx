import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ModerationCase, MomentItem } from '../types/rangat';

interface ModerationModalProps {
  open: boolean;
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
  open,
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
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-4 py-3.5 pr-10">
          <DialogTitle className="flex items-center gap-2 text-sm font-extrabold text-primary">
            <ShieldCheck className="h-4 w-4" />
            <span>Safety &amp; Moderation Flow</span>
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            India IT Rules 2h/3h Takedown &amp; Audit Log Inspector
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={view}
          onValueChange={(v) => {
            if (v === 'report' || v === 'admin') setView(v);
          }}
          className="flex flex-1 flex-col gap-0 overflow-hidden"
        >
          <div className="bg-muted/50 p-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger
                value="report"
                disabled={!targetMoment}
                className="text-xs font-bold"
              >
                1. User Report
              </TabsTrigger>
              <TabsTrigger value="admin" className="text-xs font-bold">
                2. Admin Queue ({cases.length})
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <TabsContent value="report" className="space-y-3">
              {targetMoment && (
                <>
                  <Card size="sm" className="bg-muted/50">
                    <CardContent className="p-3">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">
                        Reporting Moment at
                      </p>
                      <p className="text-xs font-extrabold text-foreground">
                        {targetMoment.placeTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        “{targetMoment.caption}” — by {targetMoment.userName}
                      </p>
                    </CardContent>
                  </Card>

                  <div className="space-y-1.5">
                    {REASON_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReason(opt.id)}
                        className={`w-full rounded-xl border p-2.5 text-left transition ${
                          reason === opt.id
                            ? 'border-[#B33A62] bg-[#B33A62]/8'
                            : 'border-border bg-card hover:bg-muted/40'
                        }`}
                      >
                        <p className="text-xs font-extrabold text-foreground">
                          {opt.label}
                        </p>
                        <p className="text-[10px] font-semibold text-[#B33A62]">
                          {opt.sla}
                        </p>
                      </button>
                    ))}
                  </div>

                  <Button
                    type="button"
                    onClick={() => {
                      onSubmitReport(targetMoment, reason);
                      setView('admin');
                    }}
                    className="h-10 w-full rounded-xl bg-[#B33A62] text-xs font-bold text-white hover:bg-[#962B4E]"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Submit Report &amp; Hide From Feed</span>
                  </Button>
                </>
              )}
            </TabsContent>

            <TabsContent value="admin" className="space-y-3">
              {cases.length === 0 ? (
                <Card className="bg-muted/40 p-5 text-center text-xs text-muted-foreground">
                  No active moderation reports yet. Tap the Flag icon on any
                  Moment in the Feed to test the 2h/3h takedown workflow.
                </Card>
              ) : (
                cases.map((item) => (
                  <Card key={item.id} size="sm" className="bg-muted/30">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] font-extrabold ${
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
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {item.slaLabel}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs font-extrabold text-foreground">
                        {item.placeTitle}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        “{item.caption}”
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        Audit: {item.auditNote}
                      </p>

                      <div className="mt-2.5 flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            onResolveCase(item.id, item.momentId, 'approved')
                          }
                          className="flex-1 rounded-lg bg-[#0F7A6C] text-[11px] font-bold text-white hover:bg-[#0c6559]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Restore to Feed</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            onResolveCase(item.id, item.momentId, 'removed')
                          }
                          className="flex-1 rounded-lg text-[11px] font-bold"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove &amp; Log</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
