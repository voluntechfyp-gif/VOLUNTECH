import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  Building2,
  LayoutGrid,
  List,
  ChevronDown,
  X,
  RotateCw,
  BadgeCheck,
  TrendingUp,
  HeartHandshake,
  Users,
  Trees,
  Laptop,
  Stethoscope,
  GraduationCap,
  Package,
  Loader2,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  DISCOVERY_PAGE_SIZE,
  DISCOVERY_CITIES,
  DISCOVERY_CATEGORIES,
  DISCOVERY_FORMATS,
  SORT_OPTIONS,
  TRENDING_SEARCHES,
  DEMO_DISCOVERY_EVENTS,
  buildEventsQueryParams,
  getCapacityStatus,
  mergeCursorPages,
  filterAndSortEvents,
  inferEventCategory,
} from '../../utils/eventDiscovery';

const FALLBACK_SKILLS = [
  { _id: 'skill-web', name: 'web development', category: 'Technical' },
  { _id: 'skill-python', name: 'python', category: 'Technical' },
  { _id: 'skill-graphic', name: 'graphic design', category: 'Technical' },
  { _id: 'skill-teach', name: 'teaching', category: 'Education' },
  { _id: 'skill-stem', name: 'stem mentorship', category: 'Education' },
  { _id: 'skill-tree', name: 'tree plantation', category: 'Environment' },
  { _id: 'skill-waste', name: 'waste management', category: 'Environment' },
  { _id: 'skill-aid', name: 'first aid', category: 'Healthcare' },
  { _id: 'skill-food', name: 'food distribution', category: 'Humanitarian' },
  { _id: 'skill-coord', name: 'event coordination', category: 'Management' },
];

const ACCENT_BANNER_THEMES = {
  Environmental: {
    gradient: 'from-emerald-100 via-teal-50 to-emerald-200',
    icon: Trees,
    iconColor: 'text-emerald-600/70',
    ngoBg: 'bg-emerald-600 text-white',
  },
  Education: {
    gradient: 'from-blue-100 via-indigo-50 to-sky-200',
    icon: GraduationCap,
    iconColor: 'text-brand-600/70',
    ngoBg: 'bg-brand-600 text-white',
  },
  Technical: {
    gradient: 'from-indigo-100 via-violet-50 to-blue-200',
    icon: Laptop,
    iconColor: 'text-indigo-600/70',
    ngoBg: 'bg-indigo-600 text-white',
  },
  Healthcare: {
    gradient: 'from-rose-100 via-pink-50 to-rose-200',
    icon: Stethoscope,
    iconColor: 'text-rose-600/70',
    ngoBg: 'bg-rose-600 text-white',
  },
  Humanitarian: {
    gradient: 'from-amber-100 via-orange-50 to-amber-200',
    icon: Package,
    iconColor: 'text-amber-600/70',
    ngoBg: 'bg-amber-600 text-white',
  },
  Management: {
    gradient: 'from-purple-100 via-indigo-50 to-purple-200',
    icon: Users,
    iconColor: 'text-purple-600/70',
    ngoBg: 'bg-purple-600 text-white',
  },
};

export const StudentOpportunitiesPage = () => {
  const { profile, role } = useAuth();

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedFormats, setSelectedFormats] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillSuggestionsOpen, setSkillSuggestionsOpen] = useState(false);
  const [sortBy, setSortBy] = useState('relevant');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Taxonomy & Recommendations Metadata
  const [masterSkills, setMasterSkills] = useState(FALLBACK_SKILLS);
  const [recommendationScoresMap, setRecommendationScoresMap] = useState({});

  // Feed & Cursor Pagination States
  const [rawEvents, setRawEvents] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [usingDemoData, setUsingDemoData] = useState(false);

  const loadMoreSentinelRef = useRef(null);
  const skillPopoverRef = useRef(null);
  const liveBackendActiveRef = useRef(false);

  // Close skill popover when clicking outside
  useEffect(() => {
    const handleOutside = (e) => {
      if (skillPopoverRef.current && !skillPopoverRef.current.contains(e.target)) {
        setSkillSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Load Master Skills & Personalized AI Recommendations on mount
  useEffect(() => {
    let mounted = true;
    const loadMeta = async () => {
      try {
        const skillsRes = await eventsApi.getSkillTags();
        if (mounted && skillsRes?.success && Array.isArray(skillsRes.data) && skillsRes.data.length > 0) {
          setMasterSkills(skillsRes.data);
        }
      } catch {
        // Retain fallback skill tags
      }

      if (role === 'volunteer') {
        try {
          const recRes = await eventsApi.getRecommendations({ limit: 30 });
          if (mounted && recRes?.success && Array.isArray(recRes.data?.recommendations)) {
            const scores = {};
            for (const rec of recRes.data.recommendations) {
              scores[rec._id] = rec.recommendationScore;
            }
            setRecommendationScoresMap(scores);
          }
        } catch {
          // Graceful client-side match computation remains available
        }
      }
    };

    loadMeta();
    return () => {
      mounted = false;
    };
  }, [role]);

  // Cursor-based page fetcher (supports both live MongoDB API and cursor-simulated demo feed)
  const fetchEventsPage = useCallback(
    async ({ cursor = null, reset = false, cityVal = selectedCity, skillsVal = selectedSkills }) => {
      if (reset) {
        setLoadingInitial(true);
      } else {
        setLoadingMore(true);
      }

      // If single live MongoDB ObjectId skill is selected, also push down to backend filter
      const singleSkillId =
        skillsVal.length === 1 && /^[0-9a-fA-F]{24}$/.test(String(skillsVal[0]?._id))
          ? skillsVal[0]._id
          : null;

      try {
        const params = buildEventsQueryParams({
          cursor,
          limit: DISCOVERY_PAGE_SIZE,
          city: cityVal,
          skillTagId: singleSkillId,
        });

        const res = await eventsApi.getEvents(params);
        const serverEvents = res?.data?.events || [];
        const pagination = res?.data?.pagination || {};

        if (serverEvents.length > 0) {
          liveBackendActiveRef.current = true;
        }

        // Render live backend stream when events exist OR live DB returned empty page for a filter/cursor
        if (res?.success && (serverEvents.length > 0 || liveBackendActiveRef.current || cursor)) {
          setUsingDemoData(false);
          setRawEvents((prev) => (reset ? serverEvents : mergeCursorPages(prev, serverEvents)));
          setNextCursor(pagination.nextCursor || null);
          setHasNextPage(Boolean(pagination.hasNextPage));
          return;
        }
      } catch {
        // Fall through cleanly to demo cursor simulation when backend is offline
      } finally {
        setLoadingInitial(false);
        setLoadingMore(false);
      }

      // Demo / empty-DB cursor fallback so cursor infinite scroll & filters always function
      setUsingDemoData(true);
      const startIndex = cursor
        ? Math.max(
            0,
            DEMO_DISCOVERY_EVENTS.findIndex((ev) => ev._id === cursor) + 1
          )
        : 0;
      const slice = DEMO_DISCOVERY_EVENTS.slice(startIndex, startIndex + DISCOVERY_PAGE_SIZE);
      const moreAvailable = startIndex + DISCOVERY_PAGE_SIZE < DEMO_DISCOVERY_EVENTS.length;
      const tailCursor = slice.length > 0 ? slice[slice.length - 1]._id : null;

      setRawEvents((prev) => (reset ? slice : mergeCursorPages(prev, slice)));
      setNextCursor(moreAvailable ? tailCursor : null);
      setHasNextPage(moreAvailable);
      setLoadingInitial(false);
      setLoadingMore(false);
    },
    [selectedCity, selectedSkills]
  );

  // Trigger initial & server-filter reset fetches whenever City or backend skill filter changes
  useEffect(() => {
    fetchEventsPage({
      cursor: null,
      reset: true,
      cityVal: selectedCity,
      skillsVal: selectedSkills,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity, selectedSkills]);

  // Automatic Cursor Infinite Scroll via IntersectionObserver
  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || !hasNextPage || loadingInitial || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !loadingMore && nextCursor) {
          fetchEventsPage({ cursor: nextCursor, reset: false });
        }
      },
      { rootMargin: '160px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, loadingInitial, loadingMore, nextCursor, fetchEventsPage]);

  // Enrich raw events with any backend recommendation scores, then apply filters & sorting
  const displayedEvents = useMemo(() => {
    const mergedScores = rawEvents.map((ev) =>
      recommendationScoresMap[ev._id] !== undefined
        ? { ...ev, recommendationScore: recommendationScoresMap[ev._id] }
        : ev
    );

    return filterAndSortEvents(mergedScores, {
      searchQuery,
      city: selectedCity,
      categories: selectedCategories,
      formats: selectedFormats,
      selectedSkills,
      sortBy,
      studentSkills: profile?.skillTags || ['programming', 'teaching', 'web development'],
      studentCity: profile?.city || '',
    });
  }, [
    rawEvents,
    recommendationScoresMap,
    searchQuery,
    selectedCity,
    selectedCategories,
    selectedFormats,
    selectedSkills,
    sortBy,
    profile,
  ]);

  // Available skills dropdown filter
  const skillSuggestions = useMemo(() => {
    const chosen = new Set(selectedSkills.map((s) => s.name.toLowerCase()));
    const q = skillInput.trim().toLowerCase();
    return masterSkills
      .filter((s) => !chosen.has(s.name.toLowerCase()))
      .filter((s) => s.name.toLowerCase().includes(q));
  }, [masterSkills, selectedSkills, skillInput]);

  // Toggle Helpers
  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId]
    );
  };

  const toggleFormat = (fmt) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  };

  const addSkillFilter = (skillObj) => {
    if (!selectedSkills.some((s) => s.name.toLowerCase() === skillObj.name.toLowerCase())) {
      setSelectedSkills((prev) => [...prev, skillObj]);
    }
    setSkillInput('');
    setSkillSuggestionsOpen(false);
  };

  const removeSkillFilter = (skillName) => {
    setSelectedSkills((prev) =>
      prev.filter((s) => s.name.toLowerCase() !== skillName.toLowerCase())
    );
  };

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedCity('All Cities');
    setSelectedCategories([]);
    setSelectedFormats([]);
    setSelectedSkills([]);
    setSortBy('relevant');
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedCity !== 'All Cities' ||
    selectedCategories.length > 0 ||
    selectedFormats.length > 0 ||
    selectedSkills.length > 0;

  return (
    <div className="space-y-8 pb-8">
      {/* ── Centered Hero Header & Search Pill (Matches UI/Student Opportunities.png) ── */}
      <div className="text-center max-w-2xl mx-auto space-y-3 pt-2">
        <h1 className="text-3xl sm:text-4xl font-black text-surface-900 tracking-tight">
          Find Your Next Impact
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 max-w-lg mx-auto leading-relaxed">
          Discover AI-matched volunteer opportunities tailored to your skills and availability.
        </p>

        {/* Big Search Input */}
        <div className="pt-2">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search opportunities, NGOs, skills..."
              aria-label="Search volunteer opportunities"
              className="w-full pl-12 pr-10 py-3.5 bg-white border border-surface-200/90 rounded-full shadow-card text-sm text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Clickable Search Suggestion Pill */}
          <div className="flex justify-center mt-3">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('coding');
                setSelectedCity('Islamabad');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-brand-600" />
              <span>Try: &quot;Coding mentorship in Islamabad&quot;</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main 3-Column Discovery Grid (Matches UI/Student Opportunities.png) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================= */}
        {/* LEFT FILTER PANEL (3/12)                                      */}
        {/* ============================================================= */}
        <aside className="lg:col-span-3 space-y-5">
          <Card className="p-5 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-surface-900">Filters</h2>
              <button
                type="button"
                onClick={handleClearAllFilters}
                disabled={!hasActiveFilters}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Clear all
              </button>
            </div>

            {/* City Filter (VT-FE-10 Required Server/Client Filter) */}
            <div className="space-y-2">
              <label
                htmlFor="filter-city"
                className="block text-xs font-bold text-surface-700"
              >
                City / Location
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="filter-city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full appearance-none text-xs font-medium bg-surface-50 border border-surface-200 rounded-xl pl-8 pr-8 py-2 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {DISCOVERY_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-surface-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Categories Checkboxes */}
            <div className="space-y-2.5 pt-1 border-t border-surface-100">
              <p className="text-xs font-bold text-surface-700 pt-2">Categories</p>
              <div className="space-y-2">
                {DISCOVERY_CATEGORIES.map((cat) => {
                  const checked = selectedCategories.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className="flex items-center gap-2.5 text-xs text-surface-700 cursor-pointer select-none group"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat.id)}
                        className="w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                      />
                      <span className={checked ? 'font-semibold text-surface-900' : 'group-hover:text-surface-900'}>
                        {cat.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Format Pills */}
            <div className="space-y-2.5 pt-1 border-t border-surface-100">
              <p className="text-xs font-bold text-surface-700 pt-2">Format</p>
              <div className="flex flex-wrap gap-1.5">
                {DISCOVERY_FORMATS.map((fmt) => {
                  const active = selectedFormats.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleFormat(fmt)}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-semibold border transition-all',
                        active
                          ? 'bg-brand-600 text-white border-brand-600 shadow-2xs'
                          : 'bg-white hover:bg-surface-50 text-surface-700 border-surface-200'
                      )}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Required Skills Filter + Chips */}
            <div className="space-y-2.5 pt-1 border-t border-surface-100 relative" ref={skillPopoverRef}>
              <p className="text-xs font-bold text-surface-700 pt-2">Required Skills</p>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={skillInput}
                  onFocus={() => setSkillSuggestionsOpen(true)}
                  onChange={(e) => {
                    setSkillInput(e.target.value);
                    setSkillSuggestionsOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && skillInput.trim()) {
                      e.preventDefault();
                      addSkillFilter({ name: skillInput.trim().toLowerCase() });
                    }
                  }}
                  placeholder="Add skill..."
                  className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl pl-8 pr-3 py-2 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Autocomplete Skill Popover */}
              {skillSuggestionsOpen && skillSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-surface-200 rounded-xl shadow-dropdown z-30 max-h-44 overflow-y-auto p-1.5 space-y-0.5">
                  {skillSuggestions.map((skill) => (
                    <button
                      key={skill._id || skill.name}
                      type="button"
                      onClick={() => addSkillFilter(skill)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-brand-50 text-surface-700 hover:text-brand-700 flex items-center justify-between"
                    >
                      <span className="capitalize font-medium">{skill.name}</span>
                      <span className="text-[10px] text-surface-400">{skill.category}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected Skill Filter Chips */}
              {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedSkills.map((skill) => (
                    <span
                      key={skill.name}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-100 border border-surface-200 text-surface-700 text-[11px] font-semibold"
                    >
                      <span className="capitalize">{skill.name}</span>
                      <button
                        type="button"
                        onClick={() => removeSkillFilter(skill.name)}
                        aria-label={`Remove filter ${skill.name}`}
                        className="text-surface-400 hover:text-surface-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </aside>

        {/* ============================================================= */}
        {/* CENTER DISCOVERY FEED (6/12)                                  */}
        {/* ============================================================= */}
        <section className="lg:col-span-6 space-y-5">
          {/* Top Results Count + View Switcher + Sort Control */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-surface-900">
                {displayedEvents.length}{' '}
                {displayedEvents.length === 1 ? 'Opportunity' : 'Opportunities'} Found
              </h2>
              {usingDemoData && (
                <Badge variant="neutral" size="sm">
                  Demo Feed
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Grid / List View Switcher */}
              <div className="inline-flex items-center p-0.5 bg-white border border-surface-200 rounded-xl shadow-2xs">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    viewMode === 'grid'
                      ? 'bg-brand-50 text-brand-600'
                      : 'text-surface-400 hover:text-surface-700'
                  )}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    viewMode === 'list'
                      ? 'bg-brand-50 text-brand-600'
                      : 'text-surface-400 hover:text-surface-700'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <select
                  aria-label="Sort opportunities"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none text-xs font-semibold bg-white border border-surface-200 rounded-xl pl-3 pr-8 py-2 text-surface-700 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-surface-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* AI Recommendation Highlight Banner (Matches UI/Student Opportunities.png) */}
          <Card className="p-4 flex items-start gap-3.5 shadow-card border-brand-100/90 bg-white">
            <div className="w-9 h-9 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <p className="font-bold text-surface-900">AI Recommendation</p>
              <p className="text-surface-500 mt-0.5 leading-relaxed">
                {profile?.city
                  ? `Based on your skills and profile in ${profile.city}, we ranked verified events prioritizing nearby impact and capacity availability.`
                  : 'Events are ranked by TF-IDF skill overlap, city proximity boost, and real-time seat availability.'}
              </p>
            </div>
          </Card>

          {/* Loading Skeleton */}
          {loadingInitial ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx} className="p-0 overflow-hidden animate-pulse">
                  <div className="h-28 bg-surface-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-24 bg-surface-200 rounded" />
                    <div className="h-4 w-3/4 bg-surface-200 rounded" />
                    <div className="h-3 w-1/2 bg-surface-100 rounded" />
                    <div className="h-2 w-full bg-surface-100 rounded-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : displayedEvents.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <Search className="w-8 h-8 text-surface-300 mx-auto" />
              <h3 className="text-base font-bold text-surface-900">
                No matching opportunities found
              </h3>
              <p className="text-xs text-surface-500 max-w-sm mx-auto">
                Try clearing a city or skill filter, or broaden your search keyword to see more active events.
              </p>
              <Button variant="outline" size="sm" onClick={handleClearAllFilters}>
                Reset All Filters
              </Button>
            </Card>
          ) : (
            <div
              className={cn(
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                  : 'space-y-4'
              )}
            >
              {displayedEvents.map((event) => {
                const category = inferEventCategory(event);
                const theme =
                  ACCENT_BANNER_THEMES[category] || ACCENT_BANNER_THEMES.Environmental;
                const ThemeIcon = theme.icon;
                const capacity = getCapacityStatus(
                  event.currentVolunteers,
                  event.maxVolunteers
                );
                const ngoName =
                  event.ngoProfileId?.organizationName ||
                  event.organizationName ||
                  'Verified NGO Partner';
                const eventCity = event.location?.city || 'Pakistan';
                const eventAddress = event.location?.address || eventCity;

                return (
                  <Card
                    key={event._id}
                    hover
                    className={cn(
                      'p-0 overflow-hidden flex flex-col justify-between bg-white',
                      viewMode === 'list' && 'sm:flex-row'
                    )}
                  >
                    {/* Card Visual Header */}
                    <div
                      className={cn(
                        'relative bg-gradient-to-br flex items-center justify-center shrink-0',
                        theme.gradient,
                        viewMode === 'grid' ? 'h-28 w-full' : 'h-32 sm:h-auto sm:w-44'
                      )}
                    >
                      <ThemeIcon className={cn('w-10 h-10', theme.iconColor)} />

                      {/* AI Match Pill (Top Right matching mockup) */}
                      <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-600 text-white text-[11px] font-bold shadow-sm">
                        <span>{event._computedMatch}% Match</span>
                      </div>

                      {/* Format / Hours Badge (Top Left) */}
                      <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-surface-700 text-[10px] font-bold">
                        {event.hoursAwarded ? `${event.hoursAwarded} hrs` : event.format || 'On-Site'}
                      </div>

                      {/* Overlapping NGO Mini Emblem */}
                      <div
                        className={cn(
                          'absolute -bottom-3.5 left-4 w-8 h-8 rounded-lg border-2 border-white flex items-center justify-center text-xs font-extrabold shadow-sm',
                          theme.ngoBg
                        )}
                      >
                        {ngoName.charAt(0)}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 pt-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        {/* NGO + Verified Check */}
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold text-surface-600 flex items-center gap-1 truncate">
                            <Building2 className="w-3 h-3 text-surface-400 shrink-0" />
                            <span className="truncate">{ngoName}</span>
                            <BadgeCheck className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                          </p>
                          <Badge variant={capacity.badgeVariant} size="sm">
                            {capacity.label}
                          </Badge>
                        </div>

                        {/* Title */}
                        <h3 className="text-sm font-extrabold text-surface-900 leading-snug line-clamp-2">
                          {event.title}
                        </h3>

                        {/* Date & Location */}
                        <div className="space-y-1 text-[11px] text-surface-500">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                            <span className="truncate">
                              {new Date(event.startDate).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}{' '}
                              •{' '}
                              {new Date(event.startDate).toLocaleTimeString(undefined, {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                            <span className="truncate">
                              {eventAddress}, {eventCity}
                            </span>
                          </div>
                        </div>

                        {/* Required Skills Badges */}
                        {Array.isArray(event.skillTags) && event.skillTags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {event.skillTags.slice(0, 2).map((tag, idx) => {
                              const label = typeof tag === 'object' ? tag.name : tag;
                              return (
                                <span
                                  key={`${event._id}-tag-${idx}`}
                                  className="px-2 py-0.5 rounded-md bg-surface-100 text-surface-600 text-[10px] font-semibold capitalize"
                                >
                                  {label}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Capacity Progress & Details Button */}
                      <div className="space-y-2.5 pt-2 border-t border-surface-100">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-surface-500 font-medium">Spots filled</span>
                            <span className="font-bold text-surface-800">
                              {capacity.filled} / {capacity.total}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all duration-300',
                                capacity.barColorClass
                              )}
                              style={{ width: `${capacity.percentage}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-[11px] font-semibold text-surface-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{event.format || category}</span>
                          </span>
                          <Link
                            to={`/student/events/details/${event._id}`}
                            state={{ event }}
                            className={cn(
                              'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors',
                              capacity.state === 'full'
                                ? 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                                : 'bg-surface-900 text-white hover:bg-brand-600'
                            )}
                          >
                            {capacity.state === 'full' ? 'View Full' : 'Details'}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Cursor Infinite Scroll Sentinel + Manual Load More Trigger */}
          <div ref={loadMoreSentinelRef} className="pt-3 flex flex-col items-center justify-center gap-2">
            {loadingMore ? (
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-surface-500 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span>Loading more opportunities...</span>
              </div>
            ) : hasNextPage ? (
              <button
                type="button"
                onClick={() => fetchEventsPage({ cursor: nextCursor, reset: false })}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-800 shadow-2xs transition-colors"
              >
                <span>Load More</span>
                <RotateCw className="w-3.5 h-3.5 text-surface-500" />
              </button>
            ) : (
              displayedEvents.length > 0 && (
                <p className="text-xs text-surface-400 font-medium py-1">
                  Showing all {displayedEvents.length} opportunities
                </p>
              )
            )}
          </div>
        </section>

        {/* ============================================================= */}
        {/* RIGHT PULSE & TRENDING SIDEBAR (3/12)                         */}
        {/* ============================================================= */}
        <aside className="lg:col-span-3 space-y-5">
          {/* Platform Pulse Card */}
          <Card className="p-5 shadow-card space-y-4">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-surface-400">
              Platform Pulse
            </h3>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <p className="text-lg font-black text-surface-900 leading-none">
                  {usingDemoData ? '2,405' : rawEvents.length}
                </p>
                <p className="text-[11px] text-surface-500 mt-1">
                  Active Opportunities
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-surface-100">
              <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-lg font-black text-surface-900 leading-none">15.2k</p>
                <p className="text-[11px] text-surface-500 mt-1">Volunteers Placed</p>
              </div>
            </div>
          </Card>

          {/* Trending Searches Card */}
          <Card className="p-5 shadow-card space-y-3">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-surface-400">
              Trending Searches
            </h3>

            <div className="space-y-1.5">
              {TRENDING_SEARCHES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSearchQuery(item.query)}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-surface-50 flex items-center justify-between gap-2 text-xs font-medium text-surface-700 hover:text-brand-700 transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    {item.isNew ? (
                      <TrendingUp className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    ) : (
                      <Search className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.isNew && (
                    <span className="px-2 py-0.5 rounded-full bg-surface-100 text-surface-600 text-[10px] font-bold shrink-0">
                      New
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default StudentOpportunitiesPage;
