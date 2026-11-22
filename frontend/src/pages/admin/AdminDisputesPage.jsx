import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Scale, Sparkles, Check, X, Clock } from 'lucide-react';

export const AdminDisputesPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Attendance Dispute Resolution
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Investigate, mediate, and resolve flagged attendance discrepancies with an immutable audit trail.
        </p>
      </div>

      {/* Dispute Resolution Card Matching "Html → Body-10.png" */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5 space-y-4 border-l-4 border-l-rose-500">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-surface-900">Beach Cleanup Campaign</h3>
                <p className="text-xs text-surface-500">Student: Ahmed Hassan (UAF) • Green Earth NGO</p>
              </div>
              <Badge variant="danger">High Priority Flag</Badge>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-50 border border-surface-200 text-xs text-surface-700 space-y-1.5">
              <span className="font-bold">Student Dispute Statement:</span>
              <p className="italic">
                "My phone battery died 10 minutes before the end of the shift so I could not scan the check-out QR code. The NGO coordinator verified that I worked from 08:00 AM to 11:00 AM."
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-surface-50">
                <span className="text-surface-400">Recorded Check-In:</span>
                <p className="font-bold text-surface-800">08:00 AM (GPS Verified 24m)</p>
              </div>
              <div className="p-3 rounded-lg bg-rose-50 text-rose-800">
                <span className="text-rose-500">Recorded Check-Out:</span>
                <p className="font-bold">Missing (Offline)</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Action Panel */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-700">
            <Sparkles className="w-4 h-4" />
            <span>AI-Assisted Resolution</span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-surface-700">Adjust Hours Awarded</label>
            <input
              type="number"
              defaultValue={3.0}
              className="w-full text-sm bg-white border border-surface-200 rounded-xl p-2.5 font-bold"
            />
          </div>

          <div className="space-y-2 pt-2">
            <Button variant="primary" className="w-full text-xs" onClick={() => alert('Dispute resolved!')}>
              Update & Resolve Hours
            </Button>
            <Button variant="secondary" className="w-full text-xs" onClick={() => alert('Dispute rejected')}>
              Reject Claim
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
