import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  Clock,
  PlusCircle,
  QrCode,
  FileSpreadsheet,
  Megaphone,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

export const NgoDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Organization Dashboard
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Manage your volunteer initiatives, live attendance, and impact statistics.
          </p>
        </div>
        <Link to="/ngo/create-event" className="btn-primary">
          <PlusCircle className="w-4 h-4" />
          <span>Post New Event</span>
        </Link>
      </div>

      {/* Verified Status Banner Matching "NGO Dashboard.png" */}
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
        <div>
          <span className="font-bold">Verified Organization: </span>
          <span>Your accreditation is approved. You can publish public events and project live QR attendance.</span>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">1,248</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Active Volunteers
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">52</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Events Posted
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">18,540</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Hours Contributed
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">12</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Upcoming Drives
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Action Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          to="/ngo/create-event"
          className="card-base p-4 text-center hover:bg-surface-50 flex flex-col items-center justify-center gap-2"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <PlusCircle className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-surface-800">Post New Event</span>
        </Link>

        <Link
          to="/ngo/attendance"
          className="card-base p-4 text-center hover:bg-surface-50 flex flex-col items-center justify-center gap-2"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-surface-800">Live QR Station</span>
        </Link>

        <Link
          to="/ngo/roster"
          className="card-base p-4 text-center hover:bg-surface-50 flex flex-col items-center justify-center gap-2"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-surface-800">Export Roster</span>
        </Link>

        <Link
          to="/ngo/broadcasts"
          className="card-base p-4 text-center hover:bg-surface-50 flex flex-col items-center justify-center gap-2"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-surface-800">Send Broadcast</span>
        </Link>
      </div>
    </div>
  );
};
