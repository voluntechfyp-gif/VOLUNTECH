import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tag, Plus, RefreshCw } from 'lucide-react';

export const AdminTaxonomyPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Taxonomy & Skill Tag Management
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Global skill taxonomy powering the TF-IDF vectorization and cosine recommendation engine.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" leftIcon={RefreshCw}>
            Sync AI Engine
          </Button>
          <Button leftIcon={Plus}>Create Skill Tag</Button>
        </div>
      </div>

      {/* Taxonomy Table Matching "Html → Body-9.png" */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-surface-50 border-b border-surface-200 text-surface-600 font-bold uppercase tracking-wider">
            <tr>
              <th className="p-4">Skill Tag</th>
              <th className="p-4">Category</th>
              <th className="p-4">Usage Count</th>
              <th className="p-4">Students Enrolled</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            <tr>
              <td className="p-4 font-bold text-surface-900">Web Development</td>
              <td className="p-4"><Badge variant="primary">Technical</Badge></td>
              <td className="p-4 text-surface-600">1,824 events</td>
              <td className="p-4 font-bold text-surface-800">1,200</td>
              <td className="p-4"><Badge variant="success">Active</Badge></td>
            </tr>
            <tr>
              <td className="p-4 font-bold text-surface-900">First Aid & CPR</td>
              <td className="p-4"><Badge variant="neutral">Healthcare</Badge></td>
              <td className="p-4 text-surface-600">980 events</td>
              <td className="p-4 font-bold text-surface-800">650</td>
              <td className="p-4"><Badge variant="success">Active</Badge></td>
            </tr>
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};
