import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Hourglass,
  BarChart3,
  QrCode,
  FileText,
  UserCheck,
  Sparkles,
  MapPin,
  Calendar,
  Check,
  Trophy,
} from 'lucide-react';

export const StudentDashboardPage = () => {
  const { user, profile } = useAuth();

  const approvedHours = profile?.totalApprovedHours ?? 128;
  const eventsCompleted = profile?.eventsCompleted ?? 24;
  const pendingHours = profile?.totalPendingHours ?? 5;
  const userName = user?.name?.split(' ')[0] || 'Ashfaq';

  return (
    <div className="space-y-6">
      {/* ── Top Greeting Banner (Matches UI/Student Dashboard.png) ── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
          Good Morning, {userName} 👋
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 mt-1">
          Discover opportunities that match your skills and interests.
        </p>
      </div>

      {/* ── 4 Metric Stat Cards (Matches UI/Student Dashboard.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Volunteer Hours */}
        <Card className="p-5 flex items-center gap-4 bg-white shadow-sm border border-surface-200/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-surface-900">{approvedHours}</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              VOLUNTEER HOURS
            </p>
          </div>
        </Card>

        {/* Card 2: Events Completed */}
        <Card className="p-5 flex items-center gap-4 bg-white shadow-sm border border-surface-200/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-surface-900">{eventsCompleted}</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              EVENTS COMPLETED
            </p>
          </div>
        </Card>

        {/* Card 3: Applications Pending */}
        <Card className="p-5 flex items-center gap-4 bg-white shadow-sm border border-surface-200/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Hourglass className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-surface-900">{pendingHours}</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              APPLICATIONS PENDING
            </p>
          </div>
        </Card>

        {/* Card 4: Current Rank */}
        <Card className="p-5 flex items-center gap-4 bg-white shadow-sm border border-surface-200/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-surface-900">Top 10%</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              CURRENT RANK
            </p>
          </div>
        </Card>
      </div>

      {/* ── Main Grid: Opportunities & Right Side Panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: AI Recommended Opportunities Feed */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-lg">🤖</span>
            <h2 className="text-lg sm:text-xl font-bold text-surface-900">
              AI Recommended Opportunities
            </h2>
          </div>

          {/* AI Banner Explainer (Matches UI/Student Dashboard.png) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-brand-50/70 border border-brand-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-xs text-surface-700 leading-relaxed">
                Why these recommendations? Because you selected:{' '}
                <strong className="text-surface-900">Software Engineering</strong>,{' '}
                <strong className="text-surface-900">Teaching</strong>,{' '}
                <strong className="text-surface-900">Faisalabad</strong>,{' '}
                <strong className="text-surface-900">Community Service</strong>.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-brand-700 border border-brand-200/80 shadow-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <span>AI Confidence: 96%</span>
            </div>
          </div>

          {/* 3 AI Opportunity Cards (Matches UI/Student Dashboard.png) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Card 1: STEM Tutoring */}
            <Card hover className="p-4 flex flex-col justify-between rounded-2xl border-surface-200">
              <div className="space-y-3">
                <div className="relative h-28 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-50 flex items-center justify-center overflow-hidden">
                  <span className="text-4xl">👨‍🏫</span>
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-brand-700 backdrop-blur-xs shadow-xs flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-600" />
                    <span>95% Match</span>
                  </div>
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-600 text-white">
                    Ed
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm text-surface-900 truncate">STEM Youth Tutoring</h3>
                    <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </div>
                  <div className="mt-1 space-y-1 text-xs text-surface-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-surface-400" />
                      <span>Faisalabad, Downtown</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-surface-400" />
                      <span>Next Saturday, 10:00 AM</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    Teaching
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    Programming
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-surface-100 mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-surface-500">
                  <span>Capacity</span>
                  <span className="text-surface-700 font-bold">12/50 spots</span>
                </div>
                <div className="w-full bg-surface-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-brand-600 h-1.5 rounded-full" style={{ width: '24%' }} />
                </div>
              </div>
            </Card>

            {/* Card 2: Web Dev Workshop */}
            <Card hover className="p-4 flex flex-col justify-between rounded-2xl border-surface-200">
              <div className="space-y-3">
                <div className="relative h-28 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-50 flex items-center justify-center overflow-hidden">
                  <span className="text-4xl">💻</span>
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-brand-700 backdrop-blur-xs shadow-xs flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-600" />
                    <span>92% Match</span>
                  </div>
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600 text-white">
                    Code
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm text-surface-900 truncate">Web Dev Workshop</h3>
                    <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </div>
                  <div className="mt-1 space-y-1 text-xs text-surface-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-surface-400" />
                      <span>Tech Hub, Faisalabad</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-surface-400" />
                      <span>Oct 15 - Oct 17</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    Software Eng
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    Mentoring
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-surface-100 mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-surface-500">
                  <span>Capacity</span>
                  <span className="text-surface-700 font-bold">45/50 spots</span>
                </div>
                <div className="w-full bg-surface-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-brand-600 h-1.5 rounded-full" style={{ width: '90%' }} />
                </div>
              </div>
            </Card>

            {/* Card 3: Community IT Support */}
            <Card hover className="p-4 flex flex-col justify-between rounded-2xl border-surface-200">
              <div className="space-y-3">
                <div className="relative h-28 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-50 flex items-center justify-center overflow-hidden">
                  <span className="text-4xl">🤝</span>
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-brand-700 backdrop-blur-xs shadow-xs flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-600" />
                    <span>88% Match</span>
                  </div>
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white">
                    IT
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm text-surface-900 truncate">Community IT Setup</h3>
                    <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </div>
                  <div className="mt-1 space-y-1 text-xs text-surface-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-surface-400" />
                      <span>City Library, Faisalabad</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-surface-400" />
                      <span>Flexible Schedule</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    IT Support
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-100 text-surface-600">
                    Community
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-surface-100 mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-surface-500">
                  <span>Capacity</span>
                  <span className="text-surface-700 font-bold">2/5 spots</span>
                </div>
                <div className="w-full bg-surface-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-amber-600 h-1.5 rounded-full" style={{ width: '40%' }} />
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Right 1 Column: Tier Badge, Quick Actions & Activity (Matches UI/Student Dashboard.png) */}
        <div className="space-y-6">
          {/* Gold Volunteer Tier Card */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white text-xl font-black shadow-sm">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-surface-900 leading-tight">
                  Gold Volunteer
                </h3>
                <p className="text-xs text-surface-400">Level 4 Achiever</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-surface-600">
                <span>Progress to Platinum</span>
                <span className="font-bold text-surface-800">{approvedHours}/150 hrs</span>
              </div>
              <div className="w-full bg-surface-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min((approvedHours / 150) * 100, 100)}%` }}
                />
              </div>
            </div>
          </Card>

          {/* Quick Actions Panel */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              QUICK ACTIONS
            </h3>
            <div className="space-y-2">
              <Link
                to="/student/events"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100/80 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                  <QrCode className="w-4 h-4" />
                </div>
                <span>Scan Event QR</span>
              </Link>

              <Link
                to="/student/achievements"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100/80 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600">
                  <FileText className="w-4 h-4" />
                </div>
                <span>Download Transcript</span>
              </Link>

              <Link
                to="/student/profile"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100/80 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span>Update Skills Profile</span>
              </Link>
            </div>
          </Card>

          {/* Recent Activity Timeline */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
                RECENT ACTIVITY
              </h3>
              <Link to="/student/events" className="text-xs font-semibold text-brand-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-4 relative before:absolute before:inset-0 before:left-2 before:w-0.5 before:bg-surface-200 pl-6">
              <div className="relative space-y-0.5">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                <p className="text-xs font-bold text-surface-900">Completed Beach Cleanup</p>
                <p className="text-[11px] text-surface-400">Earned 4 hours · 2 days ago</p>
              </div>

              <div className="relative space-y-0.5">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                <p className="text-xs font-bold text-surface-900">Applied for Code Camp</p>
                <p className="text-[11px] text-surface-400">Application pending · 3 days ago</p>
              </div>

              <div className="relative space-y-0.5">
                <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-surface-300 ring-4 ring-white" />
                <p className="text-xs font-bold text-surface-900">Updated Profile Skills</p>
                <p className="text-[11px] text-surface-400">Added 'React.js' · 1 week ago</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
