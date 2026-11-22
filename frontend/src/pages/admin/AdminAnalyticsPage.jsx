import React from 'react';
import { Card } from '../../components/ui/Card';
import { TrendingUp, Download, Users, Building2, Clock, Globe } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const AdminAnalyticsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Platform-Wide Macro Analytics
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            System-level volunteer engagement, geographical heatmaps, and executive reporting.
          </p>
        </div>
        <Button leftIcon={Download}>Download Executive Report</Button>
      </div>

      {/* Metric Cards Matching "Html → Body-11.png" */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">1,245,820</p>
          <p className="text-xs text-surface-500">Total Volunteer Hours</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">58,420</p>
          <p className="text-xs text-surface-500">Registered Students</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">684</p>
          <p className="text-xs text-surface-500">Accredited NGOs</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-black text-surface-900">94.6%</p>
          <p className="text-xs text-surface-500">AI Match Accuracy</p>
        </Card>
      </div>
    </div>
  );
};
