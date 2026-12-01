import React from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Download, RefreshCw, FileText } from 'lucide-react';

export const NgoRosterPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Attendance & Roster Logs
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Review student check-ins, verified hours, and export event roster in CSV format.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" leftIcon={RefreshCw}>
            Refresh
          </Button>
          <Button leftIcon={Download}>Export CSV Roster</Button>
        </div>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-surface-50 border-b border-surface-200 text-surface-600 font-bold uppercase tracking-wider">
            <tr>
              <th className="p-4">Student</th>
              <th className="p-4">University</th>
              <th className="p-4">Check-In</th>
              <th className="p-4">Check-Out</th>
              <th className="p-4">Hours</th>
              <th className="p-4">Method</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            <tr>
              <td className="p-4 font-bold text-surface-900">Ahmed Hassan</td>
              <td className="p-4 text-surface-500">UAF</td>
              <td className="p-4 text-surface-600">09:00 AM</td>
              <td className="p-4 text-surface-600">11:30 AM</td>
              <td className="p-4 font-bold text-brand-600">2.5 hrs</td>
              <td className="p-4"><Badge variant="primary">QR TOTP</Badge></td>
              <td className="p-4"><Badge variant="success">Approved</Badge></td>
            </tr>
            <tr>
              <td className="p-4 font-bold text-surface-900">Sarah Jenkins</td>
              <td className="p-4 text-surface-500">NUST</td>
              <td className="p-4 text-surface-600">08:15 AM</td>
              <td className="p-4 text-surface-600">12:45 PM</td>
              <td className="p-4 font-bold text-brand-600">4.5 hrs</td>
              <td className="p-4"><Badge variant="warning">Manual Override</Badge></td>
              <td className="p-4"><Badge variant="success">Approved</Badge></td>
            </tr>
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};
