import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Building2,
  Clock,
  Calendar,
  ShieldCheck,
  CheckCheck,
  Scale,
  Sparkles,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  FileText,
  RefreshCw,
  Download,
} from 'lucide-react';

export const AdminDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* ── Title Banner (Matches UI/Html → Body-7.png) ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
            Institutional Administration Portal
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Institutional oversight across verified student hours, accredited NGOs, and dispute resolution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/batch-approval"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Batch Approvals</span>
          </Link>
        </div>
      </div>

      {/* ── 4 KPI Metric Cards (Matches UI/Html → Body-7.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Pending Records */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Pending Records</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900">1,248</p>
            <span className="text-[11px] font-bold text-emerald-600">↗ +12%</span>
          </div>
        </Card>

        {/* Metric 2: Approved Today */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Approved Today</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900">438</p>
            <span className="text-[11px] font-bold text-emerald-600">↗ +5%</span>
          </div>
        </Card>

        {/* Metric 3: Hours Awaiting Verification */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Hours Awaiting</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900">6,420</p>
            <span className="text-[11px] font-bold text-surface-400">0%</span>
          </div>
        </Card>

        {/* Metric 4: Manual Overrides */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Manual Overrides</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900">52</p>
            <span className="text-[11px] font-bold text-rose-600">↘ -2%</span>
          </div>
        </Card>
      </div>

      {/* ── Main Layout: Verification Insights & Queues ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Queues & Action Centers */}
        <div className="lg:col-span-2 space-y-6">
          {/* Action Center Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/admin/batch-approval"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <CheckCheck className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">Batch Verification</h3>
                <p className="text-xs text-surface-500 mt-0.5">1,248 logs awaiting sign-off</p>
              </div>
            </Link>

            <Link
              to="/admin/ngo-verification"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">NGO Accreditation</h3>
                <p className="text-xs text-surface-500 mt-0.5">18 organizations pending</p>
              </div>
            </Link>

            <Link
              to="/admin/disputes"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <Scale className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">Disputes Queue</h3>
                <p className="text-xs text-surface-500 mt-0.5">14 flagged discrepancies</p>
              </div>
            </Link>
          </div>

          {/* Pending Verification Preview Table */}
          <Card className="p-6 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-surface-900">
                  Pending Verification Queue
                </h3>
                <p className="text-xs text-surface-500 mt-0.5">
                  Review attendance logs before endorsement on student academic transcripts.
                </p>
              </div>
              <Link to="/admin/batch-approval" className="text-xs font-bold text-brand-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="divide-y divide-surface-100">
              <div className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                    AH
                  </div>
                  <div>
                    <p className="font-bold text-surface-900">Ahmed Hassan</p>
                    <p className="text-[11px] text-surface-400">Community Coding Bootcamp · Helping Hands</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-surface-800">4.5 Hours</span>
                  <span className="block text-[10px] text-blue-600 font-semibold">QR Verified</span>
                </div>
              </div>

              <div className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs">
                    FA
                  </div>
                  <div>
                    <p className="font-bold text-surface-900">Fatima Ali</p>
                    <p className="text-[11px] text-surface-400">Medical Awareness Camp · Care Pakistan</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-surface-800">3.0 Hours</span>
                  <span className="block text-[10px] text-amber-600 font-semibold">Manual Override</span>
                </div>
              </div>

              <div className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">
                    ZS
                  </div>
                  <div>
                    <p className="font-bold text-surface-900">Zainab Syed</p>
                    <p className="text-[11px] text-surface-400">Tree Plantation Drive · Green Earth</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-surface-800">5.0 Hours</span>
                  <span className="block text-[10px] text-blue-600 font-semibold">QR Verified</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right 1 Column: Verification Insights & Audit Activity */}
        <div className="space-y-6">
          {/* AI Verification Insights (Matches UI/Html → Body-7.png) */}
          <Card className="p-5 bg-gradient-to-br from-indigo-50/70 via-blue-50/50 to-white border border-indigo-100 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <h3 className="font-extrabold text-sm text-surface-900">Verification Insights</h3>
            </div>

            <p className="text-xs text-surface-600 leading-relaxed">
              AI has flagged <strong className="text-surface-900">14 manual overrides</strong> this week that deviate significantly from event averages.
            </p>

            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-xl bg-white border border-amber-200 text-xs space-y-1">
                <p className="font-bold text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Review Fatima Ali</span>
                </p>
                <p className="text-[11px] text-surface-500">
                  Logged 3 hours manually; median for event is 1.5h.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white border border-blue-200 text-xs space-y-1">
                <p className="font-bold text-blue-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>QR Success Rate High</span>
                </p>
                <p className="text-[11px] text-surface-500">
                  92% of entries this week were verified via QR scanner.
                </p>
              </div>
            </div>

            <Link
              to="/admin/analytics"
              className="block w-full py-2.5 rounded-xl bg-white hover:bg-surface-50 border border-surface-200 text-center text-xs font-bold text-brand-600 transition-colors"
            >
              View Full Analysis
            </Link>
          </Card>

          {/* Recent Activity Log */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              AUDIT LOGS
            </h3>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <div>
                  <p className="font-bold text-surface-800">Batch Approved 12 records</p>
                  <p className="text-[10px] text-surface-400">By Admin Sarah · 10 mins ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                <div>
                  <p className="font-bold text-surface-800">Rejected 1 manual override</p>
                  <p className="text-[10px] text-surface-400">By Admin Sarah · 45 mins ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-surface-300 mt-1.5 shrink-0" />
                <div>
                  <p className="font-bold text-surface-800">System generated weekly report</p>
                  <p className="text-[10px] text-surface-400">Automated · 2 hours ago</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
