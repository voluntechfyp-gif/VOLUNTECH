import React from 'react';
import { Card } from '../../components/ui/Card';
import { BarChart3, TrendingUp, Users, Clock } from 'lucide-react';

export const NgoAnalyticsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Impact & Volunteer Analytics
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Measure student engagement, hour contributions, and retention trends.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">18,540h</p>
          <p className="text-xs text-surface-500">Verified Service Hours</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">3,248</p>
          <p className="text-xs text-surface-500">Total Volunteers</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">84</p>
          <p className="text-xs text-surface-500">Completed Events</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">87%</p>
          <p className="text-xs text-surface-500">Volunteer Retention</p>
        </Card>
      </div>
    </div>
  );
};
