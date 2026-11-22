import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Hourglass,
  Trophy,
  QrCode,
  FileText,
  UserCheck,
  Sparkles,
  MapPin,
  Calendar,
  ArrowRight,
} from 'lucide-react';

export const StudentDashboardPage = () => {
  const { user, profile } = useAuth();

  const approvedHours = profile?.totalApprovedHours || 0;
  const pendingHours = profile?.totalPendingHours || 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
          Good Morning, {user?.name?.split(' ')[0] || 'Ashfaq'} 👋
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Discover verified opportunities matching your skills and interests.
        </p>
      </div>

      {/* Metrics Row Matching "Student Dashboard.png" */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-brand-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">{approvedHours}</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Approved Hours
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">
                {profile?.badges?.length || 0}
              </p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Badges Earned
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-amber-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Hourglass className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">{pendingHours}</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Pending Hours
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-indigo-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-surface-900">Top 10%</p>
              <p className="text-[11px] font-bold uppercase text-surface-400 tracking-wider">
                Campus Rank
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI Recommendations Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <h2 className="text-lg font-bold text-surface-900">
                AI Recommended Opportunities
              </h2>
            </div>
            <Link
              to="/student/opportunities"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>Explore All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* AI Banner */}
          <div className="p-4 rounded-2xl bg-brand-50 border border-brand-100 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
            <div className="text-xs text-brand-900 flex-1">
              <p className="font-semibold">Personalized Recommendations Active</p>
              <p className="text-brand-700 mt-0.5">
                Matched against your registered skills in{' '}
                <strong>{profile?.department || 'Computer Science'}</strong> and{' '}
                <strong>{profile?.city || 'your city'}</strong>.
              </p>
            </div>
            <Badge variant="primary" size="sm">
              96% AI Confidence
            </Badge>
          </div>

          {/* Opportunity Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card hover className="p-5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge variant="primary" dot>
                    95% Match
                  </Badge>
                  <span className="text-[11px] text-surface-400 font-medium">4 spots left</span>
                </div>
                <h3 className="text-sm font-bold text-surface-900">
                  Community Coding Bootcamp
                </h3>
                <div className="space-y-1 text-xs text-surface-500">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-surface-400" />
                    <span>Tech Hub, {profile?.city || 'Islamabad'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-surface-400" />
                    <span>Starts Saturday, 10:00 AM</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-surface-100 mt-4 flex items-center justify-between">
                <span className="text-xs font-bold text-brand-600">6.0 Verified Hours</span>
                <Link to="/student/opportunities" className="btn-primary text-xs py-1.5 px-3">
                  View Event
                </Link>
              </div>
            </Card>

            <Card hover className="p-5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge variant="success" dot>
                    88% Match
                  </Badge>
                  <span className="text-[11px] text-surface-400 font-medium">12 spots left</span>
                </div>
                <h3 className="text-sm font-bold text-surface-900">
                  Youth STEM Robotics Workshop
                </h3>
                <div className="space-y-1 text-xs text-surface-500">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-surface-400" />
                    <span>City Science Center</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-surface-400" />
                    <span>Next Tuesday, 09:00 AM</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-surface-100 mt-4 flex items-center justify-between">
                <span className="text-xs font-bold text-brand-600">4.5 Verified Hours</span>
                <Link to="/student/opportunities" className="btn-primary text-xs py-1.5 px-3">
                  View Event
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* Right Column: Quick Actions & Milestone Progress */}
        <div className="space-y-4">
          {/* Milestone Card */}
          <Card className="p-5 border-t-4 border-t-amber-500">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 font-black">
                🏅
              </div>
              <div>
                <h3 className="text-sm font-bold text-surface-900">Milestone Honor</h3>
                <p className="text-xs text-surface-500">Tier: Bronze Volunteer</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-surface-600">Progress to Silver</span>
                <span className="text-brand-600">{approvedHours} / 100 hrs</span>
              </div>
              <div className="w-full bg-surface-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min((approvedHours / 100) * 100, 100)}%` }}
                />
              </div>
            </div>
          </Card>

          {/* Quick Actions */}
          <Card className="p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <Link
                to="/student/events"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-lg bg-brand-100 text-brand-600">
                  <QrCode className="w-4 h-4" />
                </div>
                <span>Scan Attendance QR</span>
              </Link>

              <Link
                to="/student/achievements"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
                  <FileText className="w-4 h-4" />
                </div>
                <span>Download Official Transcript</span>
              </Link>

              <Link
                to="/student/profile"
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-surface-50 hover:bg-surface-100 text-xs font-bold text-surface-800 transition-colors"
              >
                <div className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span>Update Skills & Interests</span>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
