import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CheckCheck, X, Download, AlertTriangle, Sparkles } from 'lucide-react';

export const AdminBatchApprovalPage = () => {
  const [selected, setSelected] = useState([1, 2]);

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Batch Approval Dashboard
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            High-throughput institutional approval engine with automated milestone badge awarding.
          </p>
        </div>
        <Button variant="secondary" leftIcon={Download}>
          Export Hours Report
        </Button>
      </div>

      {/* AI Anomaly Flag Matching "Html → Body-7.png" */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">AI Verification Insight: </span>
          <span>14 manual overrides this week deviate significantly from event duration averages. Review individual GPS snapshots before approving.</span>
        </div>
      </div>

      {/* Data Table */}
      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-50 border-b border-surface-200 text-surface-600 font-bold uppercase tracking-wider">
            <tr>
              <th className="p-4 w-10">Select</th>
              <th className="p-4">Student</th>
              <th className="p-4">Event Initiative</th>
              <th className="p-4">Partner NGO</th>
              <th className="p-4">Hours</th>
              <th className="p-4">Verification Method</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            <tr>
              <td className="p-4">
                <input
                  type="checkbox"
                  checked={selected.includes(1)}
                  onChange={() => toggleSelect(1)}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
              </td>
              <td className="p-4 font-bold text-surface-900">Ahmed Hassan</td>
              <td className="p-4 text-surface-700">Community Coding Bootcamp</td>
              <td className="p-4 text-surface-500">Edhi Foundation</td>
              <td className="p-4 font-bold text-brand-600">4.5 hrs</td>
              <td className="p-4"><Badge variant="primary">QR Scan (50m)</Badge></td>
              <td className="p-4"><Badge variant="warning">Pending</Badge></td>
            </tr>
            <tr>
              <td className="p-4">
                <input
                  type="checkbox"
                  checked={selected.includes(2)}
                  onChange={() => toggleSelect(2)}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
              </td>
              <td className="p-4 font-bold text-surface-900">Fatima Ali</td>
              <td className="p-4 text-surface-700">Medical Awareness Camp</td>
              <td className="p-4 text-surface-500">Red Crescent</td>
              <td className="p-4 font-bold text-brand-600">3.0 hrs</td>
              <td className="p-4"><Badge variant="warning">Manual Override</Badge></td>
              <td className="p-4"><Badge variant="warning">Pending</Badge></td>
            </tr>
          </tbody>
        </table>
      </Card>

      {/* Sticky Batch Action Bar Matching Mockup */}
      {selected.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-surface-900 text-white rounded-2xl shadow-elevated px-6 py-3.5 flex items-center gap-6 text-xs">
          <span>
            <strong>{selected.length} Records Selected</strong> (Total: 7.5 Verified Hours)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="danger" onClick={() => setSelected([])}>
              Reject Selected
            </Button>
            <Button size="sm" variant="success" onClick={() => alert('Batch Approved via updateMany!')}>
              Approve Selected
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
