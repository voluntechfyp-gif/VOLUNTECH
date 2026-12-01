import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events';
import { rsvpApi } from '../../api/rsvp';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import RecommendedEventCard from '../../components/student/RecommendedEventCard';
import { cn } from '../../utils/cn';
import {
  DISCOVERY_FEED_FILTERS,
  computeVolunteerTier,
  normalizeRecommendationCard,
  buildFallbackRecommendations,
  buildWhyRecommendedSummary,
  filterRecommendedFeed,
} from '../../utils/aiDiscovery';
import {
  Clock,
  CheckCircle2,
  Hourglass,
  BarChart3,
  QrCode,
  FileText,
  UserCheck,
  Sparkles,
  Trophy,
  RefreshCw,
  ArrowRight,
  Compass,
} from 'lucide-react';

const FALLBACK_ACTIVITY_TIMELINE = [
  {
    id: 'act-1',
    title: 'Completed Beach Cleanup',
    subtitle: 'Earned 4 hours · 2 days ago',
    active: true,
  },
  {
    id: 'act-2',
    title: 'Applied for Code Camp',
    subtitle: 'Application pending · 3 days ago',
    active: true,
  },
  {
    id: 'act-3',
    title: 'Updated Profile Skills',
    subtitle: 'Added React.js & Python · 1 week ago',
    active: false,
  },
];

function getGreetingByHour() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const StudentDashboardPage = () => {
  const { user, profile } = useAuth();

  const [recommendations, setRecommendations] = useState([]);
  const [recMeta, setRecMeta] = useState(null);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const [activeFeedFilter, setActiveFeedFilter] = useState('all');
  const [showAllMatches, setShowAllMatches] = useState(false);

  const [rsvpSummary, setRsvpSummary] = useState({
    loaded: false,
    pendingCount: null,
    activity: FALLBACK_ACTIVITY_TIMELINE,
  });

  const approvedHours = profile?.totalApprovedHours ?? 128;
  const eventsCompleted = profile?.eventsCompleted ?? 24;
  const pendingCountDisplay =
    rsvpSummary.loaded && rsvpSummary.pendingCount !== null
      ? rsvpSummary.pendingCount
      : profile?.totalPendingHours ?? 5;
  const userName = user?.name?.split(' ')[0] || 'Ashfaq';

  const studentSignals = useMemo(
    () => ({
      city: profile?.city || '',
      skillTags: Array.isArray(profile?.skillTags) ? profile.skillTags : [],
      interests: Array.isArray(profile?.interests) ? profile.interests : [],
    }),
    [profile]
  );

  // ── 1. Fetch Personalized AI Recommendations + Student RSVPs ───────────────
  useEffect(() => {
    let active = true;

    const loadDashboardData = async () => {
      const [recRes, rsvpRes] = await Promise.allSettled([
        eventsApi.getRecommendations({ limit: 6 }),
        rsvpApi.getMyApplications(),
      ]);

      if (!active) return;

      if (
        recRes.status === 'fulfilled' &&
        recRes.value?.success &&
        Array.isArray(recRes.value?.data?.recommendations) &&
        recRes.value.data.recommendations.length > 0
      ) {
        const normalized = recRes.value.data.recommendations.map((ev) =>
          normalizeRecommendationCard(ev, studentSignals)
        );
        setRecommendations(normalized);
        setRecMeta(recRes.value.data.meta || null);
        setUsingDemoData(false);
      } else {
        setRecommendations(buildFallbackRecommendations(studentSignals, 6));
        setRecMeta({ strategy: 'demo_preview' });
        setUsingDemoData(true);
      }

      if (
        rsvpRes.status === 'fulfilled' &&
        rsvpRes.value?.success &&
        Array.isArray(rsvpRes.value.data)
      ) {
        const list = rsvpRes.value.data;
        const pending = list.filter((r) => r.status === 'Pending').length;
        const timeline =
          list.length > 0
            ? list.slice(0, 3).map((item) => ({
                id: item._id,
                title: item.eventId?.title || 'Volunteering Opportunity',
                subtitle: `${item.status} RSVP • ${item.eventId?.location?.city || 'Venue'}`,
                active: item.status === 'Accepted' || item.status === 'Pending',
              }))
            : FALLBACK_ACTIVITY_TIMELINE;
        setRsvpSummary({ loaded: true, pendingCount: pending, activity: timeline });
      }

      setLoadingFeed(false);
    };

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [studentSignals]);

  const handleRefreshRecommendations = useCallback(async () => {
    setRefreshingFeed(true);
    try {
      const res = await eventsApi.getRecommendations({ limit: 6 });
      if (res?.success && Array.isArray(res?.data?.recommendations) && res.data.recommendations.length > 0) {
        setRecommendations(
          res.data.recommendations.map((ev) => normalizeRecommendationCard(ev, studentSignals))
        );
        setRecMeta(res.data.meta || null);
        setUsingDemoData(false);
      } else {
        setRecommendations(buildFallbackRecommendations(studentSignals, 6));
        setRecMeta({ strategy: 'demo_preview' });
        setUsingDemoData(true);
      }
    } catch {
      setRecommendations(buildFallbackRecommendations(studentSignals, 6));
      setRecMeta({ strategy: 'demo_preview' });
      setUsingDemoData(true);
    } finally {
      setRefreshingFeed(false);
    }
  }, [studentSignals]);

  const filteredCards = useMemo(
    () => filterRecommendedFeed(recommendations, activeFeedFilter),
    [recommendations, activeFeedFilter]
  );

  const visibleCards = useMemo(
    () => (showAllMatches ? filteredCards : filteredCards.slice(0, 3)),
    [filteredCards, showAllMatches]
  );

  const whySummary = useMemo(
    () => buildWhyRecommendedSummary(studentSignals, recommendations, recMeta),
    [studentSignals, recommendations, recMeta]
  );

  const volunteerTier = useMemo(
    () => computeVolunteerTier(approvedHours),
    [approvedHours]
  );

  const filterCounts = useMemo(
    () => ({
      all: recommendations.length,
      skills: recommendations.filter((c) => c.matchedSkillCount > 0).length,
      city: recommendations.filter((c) => c.isCityMatched).length,
    }),
    [recommendations]
  );

  const greeting = getGreetingByHour();

  return (
    <div className="space-y-6">
      {/* ── Top Greeting Banner ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
            {greeting}, {userName}
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Discover AI-ranked volunteering opportunities matching your verified skills and city.
          </p>
        </div>

        <Link
          to="/student/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700"
        >
          <Compass className="w-4 h-4" />
          <span>Explore All Opportunities</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── 4 Metric Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

        <Card className="p-5 flex items-center gap-4 bg-white shadow-sm border border-surface-200/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Hourglass className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-surface-900">
              {pendingCountDisplay}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              APPLICATIONS PENDING
            </p>
          </div>
        </Card>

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

      {/* ── Main Grid: AI Smart Discovery Feed & Right Side Panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: AI Recommended Opportunities Feed */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900">
                AI Recommended Opportunities
              </h2>
              {usingDemoData ? (
                <Badge variant="neutral" size="sm">
                  Smart Preview
                </Badge>
              ) : (
                <Badge variant="primary" size="sm" dot>
                  TF-IDF Live
                </Badge>
              )}
            </div>

            <button
              type="button"
              onClick={handleRefreshRecommendations}
              disabled={refreshingFeed || loadingFeed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={cn(
                  'w-3.5 h-3.5',
                  (refreshingFeed || loadingFeed) && 'animate-spin text-brand-600'
                )}
              />
              <span>{refreshingFeed ? 'Ranking...' : 'Refresh Feed'}</span>
            </button>
          </div>

          {/* Dynamic AI Banner Explainer */}
          <div className="p-4 sm:p-5 rounded-2xl bg-brand-50/70 border border-brand-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="text-xs text-surface-700 leading-relaxed">
                <p>
                  Matched from your skills &amp; preferences:{' '}
                  {whySummary.drivers.map((driver, idx) => (
                    <React.Fragment key={driver}>
                      <strong className="text-surface-900">{driver}</strong>
                      {idx < whySummary.drivers.length - 1 ? ', ' : '.'}
                    </React.Fragment>
                  ))}
                </p>
                <Link
                  to="/student/profile"
                  className="inline-block mt-1 font-bold text-brand-600 hover:underline"
                >
                  Update skills to refine AI matches →
                </Link>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-brand-700 border border-brand-200/80 shadow-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <span>AI Confidence: {whySummary.confidencePercent}%</span>
            </div>
          </div>

          {/* Discovery Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {DISCOVERY_FEED_FILTERS.map((filter) => {
                const isActive = activeFeedFilter === filter.id;
                const count = filterCounts[filter.id] ?? 0;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setActiveFeedFilter(filter.id);
                      setShowAllMatches(false);
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-bold transition-colors border',
                      isActive
                        ? 'bg-brand-600 text-white border-brand-600 shadow-2xs'
                        : 'bg-white text-surface-600 border-surface-200 hover:bg-surface-50'
                    )}
                  >
                    {filter.label} ({count})
                  </button>
                );
              })}
            </div>

            {filteredCards.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllMatches((v) => !v)}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                {showAllMatches
                  ? 'Show Top 3'
                  : `Show All (${filteredCards.length})`}
              </button>
            )}
          </div>

          {/* AI Opportunity Cards Grid */}
          {loadingFeed ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((slot) => (
                <Card key={slot} className="p-4 rounded-2xl border-surface-200 animate-pulse space-y-3">
                  <div className="h-28 rounded-xl bg-surface-100" />
                  <div className="h-4 bg-surface-100 rounded-md w-3/4" />
                  <div className="h-3 bg-surface-100 rounded-md w-1/2" />
                  <div className="flex gap-1.5">
                    <div className="h-5 w-16 bg-surface-100 rounded-md" />
                    <div className="h-5 w-16 bg-surface-100 rounded-md" />
                  </div>
                </Card>
              ))}
            </div>
          ) : visibleCards.length === 0 ? (
            <Card className="p-8 text-center rounded-2xl border-surface-200 space-y-3">
              <p className="text-sm font-bold text-surface-800">
                No recommendations match this filter yet.
              </p>
              <p className="text-xs text-surface-500">
                Try switching back to Top Matches or browsing the full discovery feed.
              </p>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveFeedFilter('all')}
                  className="px-3.5 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
                >
                  Show Top Matches
                </button>
                <Link
                  to="/student/opportunities"
                  className="px-3.5 py-1.5 rounded-xl bg-surface-100 text-surface-700 text-xs font-bold hover:bg-surface-200"
                >
                  Browse All Events
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {visibleCards.map((card) => (
                <RecommendedEventCard key={card._id} card={card} />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Column: Tier Badge, Quick Actions & Activity */}
        <div className="space-y-6">
          {/* Volunteer Tier Card */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white text-xl font-black shadow-sm">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-surface-900 leading-tight">
                  {volunteerTier.title}
                </h3>
                <p className="text-xs text-surface-400">{volunteerTier.level}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-surface-600">
                <span>
                  {approvedHours >= 150 ? 'Platinum Achieved' : 'Progress to Next Tier'}
                </span>
                <span className="font-bold text-surface-800">
                  {approvedHours}/{volunteerTier.nextThreshold} hrs
                </span>
              </div>
              <div className="w-full bg-surface-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${volunteerTier.progressPercent}%` }}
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
                to="/student/scan"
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
              {rsvpSummary.activity.map((item) => (
                <div key={item.id} className="relative space-y-0.5">
                  <span
                    className={cn(
                      'absolute -left-6 top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white',
                      item.active ? 'bg-blue-600' : 'bg-surface-300'
                    )}
                  />
                  <p className="text-xs font-bold text-surface-900 truncate">{item.title}</p>
                  <p className="text-[11px] text-surface-400 truncate">{item.subtitle}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default StudentDashboardPage;
