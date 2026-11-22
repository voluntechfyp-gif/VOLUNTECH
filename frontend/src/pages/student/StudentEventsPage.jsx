import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { QrCode, Calendar, MapPin, Clock, AlertTriangle, ArrowRight } from 'lucide-react';

export const StudentEventsPage = () => {
  const [tab, setTab] = useState('upcoming');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          My Volunteering Engagements
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Manage your volunteer commitments and scan attendance on event day.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-surface-200 pb-3">
        {['upcoming', 'completed', 'pending'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
              tab === t
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-surface-600 hover:bg-surface-100'
            }`}
          >
            {t} Events
          </button>
        ))}
      </div>

      {/* Active Event Banner (Matching "Events.png") */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-600 to-brand-800 text-white shadow-elevated flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-2">
          <Badge variant="primary" className="bg-white/20 text-white border-transparent">
            Active Today
          </Badge>
          <h2 className="text-xl font-black">Community Coding Bootcamp 2026</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-brand-100">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> 09:00 AM – 04:00 PM
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> Tech Hub, Downtown
            </span>
          </div>
        </div>

        <button
          onClick={() => alert('Mobile Camera QR Scanner will activate here.')}
          className="btn-secondary bg-white text-brand-700 hover:bg-brand-50 py-3 px-5 text-sm font-bold shadow-md flex items-center gap-2"
        >
          <QrCode className="w-5 h-5 text-brand-600" />
          <span>Scan Attendance QR</span>
        </button>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="success">Confirmed</Badge>
              <span className="text-xs text-surface-400 font-medium">Starts in 14 hours</span>
            </div>
            <h3 className="text-base font-bold text-surface-900">
              Clean & Green Tree Plantation Drive
            </h3>
            <p className="text-xs text-surface-500">
              Al-Khidmat Foundation • Fatima Jinnah Park
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-brand-600">5.0 Hours Scheduled</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
