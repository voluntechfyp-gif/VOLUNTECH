import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { studentApi } from '../../api/student';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import {
  MapPin,
  Sparkles,
  Plus,
  X,
  Star,
  CheckCircle2,
  Circle,
  RefreshCw,
  ChevronDown,
  Check,
  AlertCircle,
  Sliders,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  DEFAULT_CITIES,
  AVAILABLE_INTERESTS,
  DAYS_OF_WEEK,
  MAX_SKILLS,
  MAX_INTERESTS,
  calculateProfileCompletion,
  calculateAiRecommendationImpact,
  validateProfilePayload,
} from '../../utils/studentProfile';

// Fallback master skills taxonomy in case backend network is offline or unseeded
const FALLBACK_MASTER_SKILLS = [
  { name: 'programming', category: 'Technical' },
  { name: 'teaching', category: 'Education' },
  { name: 'leadership', category: 'Management' },
  { name: 'web development', category: 'Technical' },
  { name: 'python', category: 'Technical' },
  { name: 'graphic design', category: 'Technical' },
  { name: 'digital marketing', category: 'Technical' },
  { name: 'first aid', category: 'Healthcare' },
  { name: 'blood donation management', category: 'Healthcare' },
  { name: 'stem mentorship', category: 'Education' },
  { name: 'tree plantation', category: 'Environment' },
  { name: 'waste management', category: 'Environment' },
  { name: 'food distribution', category: 'Humanitarian' },
  { name: 'disaster response', category: 'Humanitarian' },
  { name: 'event coordination', category: 'Management' },
];

export const StudentProfilePage = () => {
  const { user, profile, updateProfileLocally } = useAuth();

  // Primary form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState('London, UK');
  const [skillTags, setSkillTags] = useState(['programming', 'teaching', 'leadership']);
  const [interests, setInterests] = useState(['Education', 'Tech for Good']);
  const [preferredDays, setPreferredDays] = useState(['tue', 'thu']); // Matching T, T active in UI mockup
  const [travelRadius, setTravelRadius] = useState(15);

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [customCityInput, setCustomCityInput] = useState('');
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [masterSkills, setMasterSkills] = useState(FALLBACK_MASTER_SKILLS);

  // Baseline state for dirty check and discard
  const [initialState, setInitialState] = useState(null);

  const cityDropdownRef = useRef(null);
  const skillDropdownRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) {
        setCityDropdownOpen(false);
      }
      if (skillDropdownRef.current && !skillDropdownRef.current.contains(e.target)) {
        setIsAddingSkill(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch initial profile and master skills from backend
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setLoading(true);
      try {
        // Fetch Master Skill Tags
        try {
          const skillsRes = await studentApi.getSkillTags();
          if (isMounted && skillsRes?.success && Array.isArray(skillsRes.data) && skillsRes.data.length > 0) {
            setMasterSkills(skillsRes.data);
          }
        } catch {
          // Keep fallback skills if request fails
        }

        // Fetch Student Profile from server or use current context
        let currentProfile = profile;
        try {
          const profileRes = await studentApi.getProfile();
          if (profileRes?.success && profileRes.data) {
            currentProfile = profileRes.data;
          }
        } catch {
          // Use auth context profile if endpoint is unauthenticated in demo mode
        }

        if (isMounted) {
          // Split user name into First & Last Name
          const rawName = user?.name || 'Ashfaq Haider Khan';
          const nameParts = rawName.trim().split(' ');
          const initialFirst = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : nameParts[0] || 'Ashfaq Haider';
          const initialLast = nameParts.length > 1 ? nameParts[nameParts.length - 1] : 'Khan';
          const initialEmail = user?.email || 'ashfaq.khan@example.com';
          const initialDept = currentProfile?.department || 'Software Engineering Student';
          const initialCity = currentProfile?.city || 'London, UK';
          const initialSkills = currentProfile?.skillTags && currentProfile.skillTags.length > 0
            ? currentProfile.skillTags
            : ['programming', 'teaching', 'leadership'];
          const initialInterests = currentProfile?.interests && currentProfile.interests.length > 0
            ? currentProfile.interests
            : ['Education', 'Tech for Good'];

          // Load availability preferences from local storage if saved
          let savedAvailability = null;
          try {
            const stored = localStorage.getItem('voluntech_student_availability');
            if (stored) savedAvailability = JSON.parse(stored);
          } catch {
            // ignore
          }

          const initialDays = savedAvailability?.days || ['tue', 'thu'];
          const initialRadius = savedAvailability?.radius || 15;

          setFirstName(initialFirst);
          setLastName(initialLast);
          setEmail(initialEmail);
          setDepartment(initialDept);
          setCity(initialCity);
          setSkillTags(initialSkills);
          setInterests(initialInterests);
          setPreferredDays(initialDays);
          setTravelRadius(initialRadius);

          setInitialState({
            firstName: initialFirst,
            lastName: initialLast,
            department: initialDept,
            city: initialCity,
            skillTags: initialSkills,
            interests: initialInterests,
            preferredDays: initialDays,
            travelRadius: initialRadius,
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [user, profile]);

  // Dirty state checking
  const isDirty = useMemo(() => {
    if (!initialState) return false;
    return (
      firstName !== initialState.firstName ||
      lastName !== initialState.lastName ||
      department !== initialState.department ||
      city !== initialState.city ||
      travelRadius !== initialState.travelRadius ||
      JSON.stringify(skillTags) !== JSON.stringify(initialState.skillTags) ||
      JSON.stringify(interests) !== JSON.stringify(initialState.interests) ||
      JSON.stringify(preferredDays) !== JSON.stringify(initialState.preferredDays)
    );
  }, [firstName, lastName, department, city, travelRadius, skillTags, interests, preferredDays, initialState]);

  // Dynamic Profile Completion calculation
  const completion = useMemo(() => {
    return calculateProfileCompletion({
      name: `${firstName} ${lastName}`.trim(),
      email,
      department,
      city,
      skillTags,
      availability: { days: preferredDays, radius: travelRadius },
    });
  }, [firstName, lastName, email, department, city, skillTags, preferredDays, travelRadius]);

  // Dynamic AI Recommendation Impact calculation
  const aiImpact = useMemo(() => {
    return calculateAiRecommendationImpact({
      skillTags,
      city,
      interests,
      radius: travelRadius,
    });
  }, [skillTags, city, interests, travelRadius]);

  // Skill Management
  const handleRemoveSkill = (skillToRemove) => {
    setSkillTags((prev) => prev.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase()));
  };

  const handleAddSkill = (skillToAdd) => {
    const normalized = skillToAdd.trim().toLowerCase();
    if (!normalized) return;
    if (skillTags.length >= MAX_SKILLS) return;
    if (skillTags.some((s) => s.toLowerCase() === normalized)) return;

    setSkillTags((prev) => [...prev, normalized]);
    setSkillSearchQuery('');
    setIsAddingSkill(false);
  };

  // Filter master skills for autocomplete
  const availableSkillsToAdd = useMemo(() => {
    const existing = new Set(skillTags.map((s) => s.toLowerCase()));
    return masterSkills
      .filter((s) => !existing.has(s.name.toLowerCase()))
      .filter((s) => s.name.toLowerCase().includes(skillSearchQuery.toLowerCase()));
  }, [masterSkills, skillTags, skillSearchQuery]);

  // Interests Toggle
  const handleToggleInterest = (interestName) => {
    setInterests((prev) => {
      if (prev.includes(interestName)) {
        return prev.filter((i) => i !== interestName);
      }
      if (prev.length >= MAX_INTERESTS) return prev;
      return [...prev, interestName];
    });
  };

  // Day Toggle
  const handleToggleDay = (dayId) => {
    setPreferredDays((prev) => {
      if (prev.includes(dayId)) {
        return prev.filter((d) => d !== dayId);
      }
      return [...prev, dayId];
    });
  };

  // Recalculate Profile Simulation
  const handleRecalculateAi = () => {
    setRecalculating(true);
    setTimeout(() => {
      setRecalculating(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 700);
  };

  // Discard changes
  const handleDiscard = () => {
    if (!initialState) return;
    setFirstName(initialState.firstName);
    setLastName(initialState.lastName);
    setDepartment(initialState.department);
    setCity(initialState.city);
    setSkillTags(initialState.skillTags);
    setInterests(initialState.interests);
    setPreferredDays(initialState.preferredDays);
    setTravelRadius(initialState.travelRadius);
    setSaveError(null);
  };

  // Save changes
  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const payload = {
        department,
        city,
        skillTags,
        interests,
      };

      const { isValid, errors, sanitized } = validateProfilePayload(payload);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        setSaveError(firstError || 'Validation failed. Please review your input.');
        setSaving(false);
        return;
      }

      // Send update to backend
      let updatedData = sanitized;
      try {
        const res = await studentApi.updateProfile(sanitized);
        if (res?.success && res.data) {
          updatedData = res.data;
        }
      } catch (apiErr) {
        // If in test or demo sandbox without backend DB active, proceed with sanitized data
        console.warn('API PATCH /students/profile warning:', apiErr?.message);
      }

      // Update AuthContext locally so user sees updated details immediately
      if (updateProfileLocally) {
        updateProfileLocally(updatedData);
      }

      // Persist client preferences (availability days and radius)
      localStorage.setItem(
        'voluntech_student_availability',
        JSON.stringify({ days: preferredDays, radius: travelRadius })
      );

      // Refresh initial state baseline
      setInitialState({
        firstName,
        lastName,
        department,
        city,
        skillTags,
        interests,
        preferredDays,
        travelRadius,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      setSaveError(err?.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const fullName = `${firstName} ${lastName}`.trim() || 'Ashfaq Haider Khan';

  return (
    <div className="space-y-6 pb-24">
      {/* Page Title & Subtitle */}
      <div>
        <h1 className="text-3xl font-extrabold text-surface-900 tracking-tight">
          My Profile
        </h1>
        <p className="text-sm text-surface-500 mt-1">
          Manage your personal information, skills, and AI preferences.
        </p>
      </div>

      {/* Status Banners */}
      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-semibold">Profile preferences updated successfully!</span>
          </div>
          <button
            onClick={() => setSaveSuccess(false)}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {saveError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>{saveError}</span>
          </div>
          <button
            onClick={() => setSaveError(null)}
            className="text-rose-600 hover:text-rose-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: Identity Card & Profile Completion Card       */}
        {/* ========================================================= */}
        <div className="lg:col-span-3 space-y-6">
          {/* Identity Card */}
          <Card className="p-6 text-center space-y-4 shadow-card">
            <div className="relative w-24 h-24 mx-auto">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-md border-4 border-white overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80"
                  alt={fullName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback to initials if Unsplash image fails to load
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="select-none">{fullName.charAt(0)}</span>
              </div>
              {/* Gold star badge icon in the bottom-right of the avatar */}
              <div
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-amber-400 rounded-full border-2 border-white flex items-center justify-center text-white shadow-sm ring-1 ring-amber-300"
                title="Verified Student Volunteer"
              >
                <Star className="w-3.5 h-3.5 fill-current" />
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-surface-900 leading-snug">
                {fullName}
              </h2>
              <p className="text-xs text-brand-600 font-medium mt-0.5">
                {department || 'Software Engineering Student'}
              </p>
              <div className="mt-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-100 text-surface-600 text-xs font-semibold rounded-full">
                  <MapPin className="w-3 h-3 text-surface-400" />
                  <span>{city}</span>
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-surface-100 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-surface-400">Roll Number:</span>
                <span className="font-bold text-surface-800">
                  {profile?.registrationNumber || '2022-SE-042'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-400">University:</span>
                <span className="font-bold text-surface-800 truncate max-w-[140px]" title={profile?.universityName || 'National University'}>
                  {profile?.universityName || 'NUST University'}
                </span>
              </div>
            </div>
          </Card>

          {/* Profile Completion Card */}
          <Card className="p-5 shadow-card space-y-4">
            <h3 className="text-xs font-bold text-surface-900 tracking-wide">
              Profile Completion
            </h3>

            <div className="flex items-center gap-3.5">
              {/* Progress Radial Arc */}
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-surface-100"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-brand-600 transition-all duration-500 ease-out"
                    strokeDasharray={`${completion.percentage}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute text-xs font-black text-surface-900">
                  {completion.percentage}%
                </span>
              </div>

              <p className="text-xs text-surface-600 leading-snug">
                Complete your profile to unlock better AI recommendations.
              </p>
            </div>

            {/* Checklist */}
            <div className="space-y-2 pt-3 border-t border-surface-100">
              {completion.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  {item.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-surface-300 shrink-0" />
                  )}
                  <span
                    className={
                      item.completed
                        ? 'font-semibold text-surface-800'
                        : 'text-surface-500'
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ========================================================= */}
        {/* CENTER COLUMN: Personal Info, Skills & Interests, Availability */}
        {/* ========================================================= */}
        <div className="lg:col-span-6 space-y-6">
          {/* Card 1: Personal Information */}
          <Card className="p-6 shadow-card space-y-5">
            <h3 className="text-base font-bold text-surface-900">
              Personal Information
            </h3>

            {/* Row 1: First Name & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First Name"
                  className="w-full text-sm font-medium bg-surface-50 border border-surface-200 rounded-xl px-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all shadow-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last Name"
                  className="w-full text-sm font-medium bg-surface-50 border border-surface-200 rounded-xl px-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Row 2: Email Address */}
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full text-sm font-medium bg-surface-100/60 border border-surface-200 text-surface-600 rounded-xl px-3.5 py-2.5 cursor-not-allowed shadow-sm"
              />
            </div>

            {/* Row 3: LOCATION with dropdown */}
            <div className="space-y-1 relative" ref={cityDropdownRef}>
              <label className="block text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                Location
              </label>
              <button
                type="button"
                onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
                className="w-full text-left flex items-center justify-between text-sm font-medium bg-surface-50 border border-surface-200 rounded-xl px-3.5 py-2.5 text-surface-800 hover:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all shadow-sm"
              >
                <span>{city}</span>
                <ChevronDown className="w-4 h-4 text-surface-400" />
              </button>

              {/* City Selection Popover */}
              {cityDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-surface-200 rounded-xl shadow-dropdown z-30 p-2 space-y-2 animate-fadeIn">
                  <div className="px-2 py-1 text-xs font-bold text-surface-400 uppercase tracking-wider">
                    Select Standard City
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {DEFAULT_CITIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setCity(c);
                          setCityDropdownOpen(false);
                        }}
                        className={cn(
                          'w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between transition-colors',
                          city === c
                            ? 'bg-brand-50 text-brand-700 font-bold'
                            : 'hover:bg-surface-50 text-surface-700 font-medium'
                        )}
                      >
                        <span>{c}</span>
                        {city === c && <Check className="w-3.5 h-3.5 text-brand-600" />}
                      </button>
                    ))}
                  </div>

                  {/* Custom city input */}
                  <div className="pt-2 border-t border-surface-100 flex gap-2 px-1">
                    <input
                      type="text"
                      placeholder="Or enter custom city..."
                      value={customCityInput}
                      onChange={(e) => setCustomCityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customCityInput.trim()) {
                          setCity(customCityInput.trim());
                          setCustomCityInput('');
                          setCityDropdownOpen(false);
                        }
                      }}
                      className="flex-1 text-xs px-2.5 py-1.5 border border-surface-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        if (customCityInput.trim()) {
                          setCity(customCityInput.trim());
                          setCustomCityInput('');
                          setCityDropdownOpen(false);
                        }
                      }}
                    >
                      Set
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* AI Location Impact Prompt Card */}
            <div className="bg-brand-50/70 border border-brand-100 rounded-xl p-3.5 flex items-start gap-3 mt-3">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-brand-500/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-surface-900">AI Location Impact</h4>
                <p className="text-xs text-surface-600 mt-0.5 leading-relaxed">
                  {aiImpact.locationImpactText}
                </p>
              </div>
            </div>
          </Card>

          {/* Card 2: Skills & Interests */}
          <Card className="p-6 shadow-card space-y-5">
            <div>
              <h3 className="text-base font-bold text-surface-900">
                Skills & Interests
              </h3>
              <p className="text-xs text-surface-500 mt-0.5">
                Help us match you with the perfect opportunities.
              </p>
            </div>

            {/* Professional Skills Multi-Tag Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-surface-600 uppercase tracking-wider">
                  Professional Skills
                </label>
                <span className="text-[11px] text-surface-400 font-medium">
                  {skillTags.length} / {MAX_SKILLS} tags
                </span>
              </div>

              {/* Tag Chips + Add Skill Button */}
              <div className="flex flex-wrap items-center gap-2">
                {skillTags.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-100 hover:bg-surface-200/80 text-surface-800 text-xs font-semibold rounded-full border border-surface-200/60 transition-colors shadow-2xs"
                  >
                    <span className="capitalize">{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-surface-400 hover:text-surface-700 hover:bg-surface-300/50 rounded-full p-0.5 transition-colors focus:outline-none"
                      aria-label={`Remove skill ${skill}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}

                {/* + Add Skill Button and Dropdown */}
                <div className="relative inline-block" ref={skillDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsAddingSkill(!isAddingSkill)}
                    disabled={skillTags.length >= MAX_SKILLS}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-dashed border-brand-400 text-brand-600 hover:bg-brand-50 active:bg-brand-100 text-xs font-semibold rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Skill</span>
                  </button>

                  {/* Autocomplete / Taxonomy Dropdown */}
                  {isAddingSkill && (
                    <div className="absolute left-0 top-full mt-2 w-64 bg-white border border-surface-200 rounded-xl shadow-dropdown z-40 p-2 space-y-2 animate-fadeIn">
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Search or type skill..."
                          value={skillSearchQuery}
                          onChange={(e) => setSkillSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && skillSearchQuery.trim()) {
                              handleAddSkill(skillSearchQuery);
                            }
                          }}
                          autoFocus
                          className="w-full text-xs px-3 py-1.5 border border-surface-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 placeholder:text-surface-400"
                        />
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-0.5">
                        {availableSkillsToAdd.map((skill) => (
                          <button
                            key={skill.name}
                            type="button"
                            onClick={() => handleAddSkill(skill.name)}
                            className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg hover:bg-brand-50 text-surface-700 hover:text-brand-700 flex items-center justify-between transition-colors"
                          >
                            <span className="capitalize">{skill.name}</span>
                            <span className="text-[10px] text-surface-400 font-medium">{skill.category}</span>
                          </button>
                        ))}

                        {skillSearchQuery.trim() &&
                          !availableSkillsToAdd.some(
                            (s) => s.name.toLowerCase() === skillSearchQuery.trim().toLowerCase()
                          ) && (
                            <button
                              type="button"
                              onClick={() => handleAddSkill(skillSearchQuery)}
                              className="w-full text-left px-2.5 py-1.5 text-xs rounded-lg bg-surface-50 hover:bg-brand-50 text-brand-600 font-semibold flex items-center gap-1.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add custom "{skillSearchQuery.trim()}"</span>
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Volunteer Interests Pills */}
            <div className="space-y-2 pt-2">
              <label className="text-[11px] font-bold text-surface-600 uppercase tracking-wider block">
                Volunteer Interests
              </label>

              <div className="flex flex-wrap gap-2">
                {AVAILABLE_INTERESTS.map((interest) => {
                  const isSelected = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => handleToggleInterest(interest)}
                      className={cn(
                        'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150',
                        isSelected
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25 ring-1 ring-brand-600'
                          : 'bg-surface-100 hover:bg-surface-200 text-surface-700 border border-surface-200/60'
                      )}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Card 3: Availability */}
          <Card className="p-6 shadow-card space-y-5">
            <h3 className="text-base font-bold text-surface-900">
              Availability
            </h3>

            {/* Preferred Days */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-surface-500 uppercase tracking-wider block">
                Preferred Days
              </label>

              <div className="flex items-center gap-2">
                {DAYS_OF_WEEK.map((day) => {
                  const isSelected = preferredDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => handleToggleDay(day.id)}
                      title={day.name}
                      className={cn(
                        'w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-150',
                        isSelected
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                          : 'bg-surface-100 hover:bg-surface-200 text-surface-700 font-medium'
                      )}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Travel Radius */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                  Travel Radius
                </label>
                <span className="text-sm font-extrabold text-brand-600">
                  {travelRadius} Miles
                </span>
              </div>

              <input
                type="range"
                min="5"
                max="50"
                step="1"
                value={travelRadius}
                onChange={(e) => setTravelRadius(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-surface-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
              />
            </div>
          </Card>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: AI Recommendation Impact Card               */}
        {/* ========================================================= */}
        <div className="lg:col-span-3">
          <div className="bg-gradient-to-br from-indigo-200/90 via-indigo-100 to-indigo-300/80 border border-indigo-200/90 rounded-2xl p-5 shadow-sm text-surface-900 space-y-4">
            <div className="flex items-center gap-2 text-brand-700">
              <Sparkles className="w-4 h-4 fill-current" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider">
                Recommendation Impact
              </span>
            </div>

            <p className="text-xs text-indigo-950/80 leading-relaxed font-normal">
              Based on your current profile settings, here is how our AI models you.
            </p>

            {/* Metric 1: Match Accuracy */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-950">
                <span>Match Accuracy</span>
                <span>{aiImpact.matchAccuracy}%</span>
              </div>
              <div className="w-full h-2 bg-indigo-950/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${aiImpact.matchAccuracy}%` }}
                />
              </div>
            </div>

            {/* Metric 2: Recommended Events */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-indigo-950">
                Recommended Events
              </span>
              <span className="text-2xl font-black text-indigo-950">
                {aiImpact.recommendedEvents}
              </span>
            </div>

            {/* Last Synced Text */}
            <p className="text-[11px] text-indigo-900/60 font-medium pt-1">
              AI engine last synced: {aiImpact.lastSyncedText}
            </p>

            {/* Recalculate Profile Button */}
            <button
              type="button"
              onClick={handleRecalculateAi}
              disabled={recalculating}
              className="w-full py-2 px-3 bg-white/80 hover:bg-white active:bg-white/95 border border-indigo-200/90 text-indigo-900 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-2xs hover:shadow-sm"
            >
              <RefreshCw
                className={cn('w-3.5 h-3.5', recalculating && 'animate-spin text-brand-600')}
              />
              <span>{recalculating ? 'Syncing Profile...' : 'Recalculate Profile'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOTTOM STICKY ACTION BAR                                  */}
      {/* ========================================================= */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/90 backdrop-blur-md border-t border-surface-200/80 px-4 sm:px-6 pt-3.5 pb-safe shadow-lg flex items-center justify-end gap-3 lg:pl-72">
        <Button
          type="button"
          variant="outline"
          onClick={handleDiscard}
          disabled={!isDirty || saving}
        >
          Discard Changes
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={handleSave}
          isLoading={saving}
          disabled={!isDirty || saving}
        >
          Save Profile
        </Button>
      </div>
    </div>
  );
};

export default StudentProfilePage;
