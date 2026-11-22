import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Building2,
  Clock,
  Calendar,
  ShieldCheck,
  CheckCheck,
  Scale,
  ArrowRight,
} from 'lucide-react';

export const AdminDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Institutional Administration Dashboard
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Institutional oversight across verified student hours, accredited NGOs, and dispute resolution.
          </p>
        </div>
        <Link to="/admin/batch-approval" className="btn-primary">
          <CheckCheck className="w-4 h-4" />
          <span>Launch Batch Approvals</span>
        </Link>
      </div>

      {/* KPI Cards Matching "Html → Body-4.png" */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">25,842</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Students Enrolled
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">384</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Verified NGOs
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
              <p className="text-2xl font-black text-surface-900">145k</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Verified Hours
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
              <p className="text-2xl font-black text-surface-900">742</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Active Drives
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Action Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/ngo-verification"
          className="card-base p-5 hover:bg-surface-50 flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-surface-900">Review NGO Queue</h3>
              <p className="text-xs text-surface-500">18 organizations pending</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-surface-400" />
        </Link>

        <Link
          to="/admin/batch-approval"
          className="card-base p-5 hover:bg-surface-50 flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-surface-900">Batch Verification</h3>
              <p className="text-xs text-surface-500">1,248 logs awaiting review</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-surface-400" />
        </Link>

        <Link
          to="/admin/disputes"
          className="card-base p-5 hover:bg-surface-50 flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-surface-900">Disputes Queue</h3>
              <p className="text-xs text-surface-500">4 urgent cases flagged</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-surface-400" />
        </Link>
      </div>
    </div>
  );
};
