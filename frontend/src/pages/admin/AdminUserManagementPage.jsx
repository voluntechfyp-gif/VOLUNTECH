import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Users, UserX, UserCheck, Search } from 'lucide-react';

export const AdminUserManagementPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            User Accounts & Security Governance
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Manage students, NGO staff, and university administrators across the platform.
          </p>
        </div>
      </div>

      {/* User Table Matching "Html → Body-8.png" */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="bg-surface-50 border-b border-surface-200 text-surface-600 font-bold uppercase tracking-wider">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Location</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            <tr>
              <td className="p-4">
                <p className="font-bold text-surface-900">Ahmed Hassan</p>
                <p className="text-[11px] text-surface-400">ahmed.h@example.com</p>
              </td>
              <td className="p-4"><Badge variant="primary">Student</Badge></td>
              <td className="p-4 text-surface-600">Lahore</td>
              <td className="p-4"><Badge variant="success">Active</Badge></td>
              <td className="p-4 text-right">
                <Button size="sm" variant="ghost" className="text-xs text-rose-600">
                  Suspend
                </Button>
              </td>
            </tr>
            <tr>
              <td className="p-4">
                <p className="font-bold text-surface-900">Helping Hands Org</p>
                <p className="text-[11px] text-surface-400">contact@helpinghands.org</p>
              </td>
              <td className="p-4"><Badge variant="purple">NGO</Badge></td>
              <td className="p-4 text-surface-600">Islamabad</td>
              <td className="p-4"><Badge variant="success">Verified</Badge></td>
              <td className="p-4 text-right">
                <Button size="sm" variant="ghost" className="text-xs text-rose-600">
                  Suspend
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};
