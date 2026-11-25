import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { MapboxPinDrop } from '../../components/maps/MapboxPinDrop';
import {
  FileEdit,
  Sparkles,
  ImagePlus,
  Calendar,
  MapPin,
  Users,
  Clock,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
  Bold,
  Italic,
  List,
  Link2,
  Eye,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  WIZARD_STEPS,
  EVENT_CATEGORIES,
  PRESET_CITIES,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  validateBasicInfoStep,
  validateEventSchedule,
  validateEventLocation,
  validateBannerFile,
  buildCreateEventPayload,
  formatCoordinatesLabel,
} from '../../utils/eventCreation';

const DRAFT_STORAGE_KEY = 'voluntech_ngo_event_draft';

const FALLBACK_SKILLS = [
  { _id: 'fallback-1', name: 'tree plantation', category: 'Environmental' },
  { _id: 'fallback-2', name: 'waste management', category: 'Environmental' },
  { _id: 'fallback-3', name: 'wildlife conservation', category: 'Environmental' },
  { _id: 'fallback-4', name: 'web development', category: 'Technical' },
  { _id: 'fallback-5', name: 'python', category: 'Technical' },
  { _id: 'fallback-6', name: 'graphic design', category: 'Technical' },
  { _id: 'fallback-7', name: 'digital marketing', category: 'Technical' },
  { _id: 'fallback-8', name: 'teaching', category: 'Education' },
  { _id: 'fallback-9', name: 'stem mentorship', category: 'Education' },
  { _id: 'fallback-10', name: 'first aid', category: 'Healthcare' },
  { _id: 'fallback-11', name: 'blood donation management', category: 'Healthcare' },
  { _id: 'fallback-12', name: 'food distribution', category: 'Humanitarian' },
  { _id: 'fallback-13', name: 'disaster response', category: 'Humanitarian' },
  { _id: 'fallback-14', name: 'event coordination', category: 'Management' },
];

/**
 * Formats a Date into local YYYY-MM-DDTHH:mm string for <input type="datetime-local">
 */
function toDateTimeLocalString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getDefaultSchedule() {
  const start = new Date();
  start.setDate(start.getDate() + 2);
  start.setHours(9, 0, 0, 0);
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  return {
    startDate: toDateTimeLocalString(start),
    endDate: toDateTimeLocalString(end),
  };
}

export const NgoCreateEventPage = () => {
  const { profile } = useAuth();
  const defaultTimes = useMemo(() => getDefaultSchedule(), []);

  // Wizard step state (1: Basic Info, 2: Logistics, 3: Location, 4: Review)
  const [step, setStep] = useState(1);

  // Core Form State
  const [formData, setFormData] = useState(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) return JSON.parse(savedDraft);
    } catch {
      // ignore invalid draft JSON
    }
    return {
      title: '',
      category: 'Environmental',
      description: '',
      startDate: defaultTimes.startDate,
      endDate: defaultTimes.endDate,
      maxVolunteers: 30,
      hoursAwarded: 4,
      city: profile?.city || 'Islamabad',
      address: 'Jinnah Avenue, Blue Area, Islamabad',
      coordinates: [73.0479, 33.6844], // GeoJSON [lng, lat]
    };
  });

  const [selectedSkills, setSelectedSkills] = useState([]);
  const [availableSkills, setAvailableSkills] = useState(FALLBACK_SKILLS);
  const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
  const [skillQuery, setSkillQuery] = useState('');

  // Optional banner preview state (matches UI/Create New Event.png)
  const [bannerPreview, setBannerPreview] = useState(null);
  const [bannerName, setBannerName] = useState('');
  const [bannerError, setBannerError] = useState(null);
  const [isDraggingBanner, setIsDraggingBanner] = useState(false);

  // UI & Submission Feedback State
  const [touchedErrors, setTouchedErrors] = useState({});
  const [statusBanner, setStatusBanner] = useState(null); // { type: 'success' | 'error' | 'info', message }
  const [submitting, setSubmitting] = useState(false);
  const [publishedEvent, setPublishedEvent] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const skillsDropdownRef = useRef(null);
  const descriptionRef = useRef(null);
  const bannerInputRef = useRef(null);

  // Close skills dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (skillsDropdownRef.current && !skillsDropdownRef.current.contains(e.target)) {
        setSkillsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Load master SkillTags from backend API
  useEffect(() => {
    let active = true;
    const loadSkills = async () => {
      try {
        const res = await eventsApi.getSkillTags();
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailableSkills(res.data);
        }
      } catch {
        // Fallback taxonomy stays active if offline
      }
    };
    loadSkills();
    return () => {
      active = false;
    };
  }, []);

  // Live validations per step
  const basicValidation = useMemo(
    () => validateBasicInfoStep(formData),
    [formData]
  );

  const scheduleValidation = useMemo(
    () => validateEventSchedule(formData),
    [formData]
  );

  const locationValidation = useMemo(
    () => validateEventLocation(formData),
    [formData]
  );

  const activeCategoryConfig = useMemo(
    () => EVENT_CATEGORIES.find((c) => c.value === formData.category) || EVENT_CATEGORIES[0],
    [formData.category]
  );

  const filteredSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return availableSkills.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
    );
  }, [availableSkills, skillQuery]);

  // ── Field Helpers ─────────────────────────────────────────────────────────
  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touchedErrors[field]) {
      setTouchedErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const toggleSkill = (skillObj) => {
    setSelectedSkills((prev) => {
      const exists = prev.some((s) => s.name.toLowerCase() === skillObj.name.toLowerCase());
      if (exists) {
        return prev.filter((s) => s.name.toLowerCase() !== skillObj.name.toLowerCase());
      }
      if (prev.length >= 10) return prev;
      return [...prev, skillObj];
    });
  };

  const applyAiSuggestedTag = () => {
    const suggestedNames = activeCategoryConfig.suggestedTags || [];
    const matchingSkill =
      availableSkills.find((s) => suggestedNames.includes(s.name.toLowerCase())) || {
        _id: `suggested-${activeCategoryConfig.value.toLowerCase()}`,
        name: suggestedNames[0] || activeCategoryConfig.value.toLowerCase(),
        category: activeCategoryConfig.value,
      };

    if (!selectedSkills.some((s) => s.name.toLowerCase() === matchingSkill.name.toLowerCase())) {
      setSelectedSkills((prev) => [...prev, matchingSkill]);
    }
    setStatusBanner({
      type: 'info',
      message: `Applied "${matchingSkill.name}" skill tag to boost AI student match visibility.`,
    });
  };

  // Rich-text formatting helper for Description toolbar
  const applyMarkdownFormatting = (prefix, suffix = '') => {
    const textarea = descriptionRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = formData.description || '';
    const selected = current.slice(start, end) || 'text';
    const nextText =
      current.slice(0, start) + prefix + selected + suffix + current.slice(end);
    updateField('description', nextText.slice(0, MAX_DESCRIPTION_LENGTH));
  };

  // Banner Upload Handler
  const handleBannerFile = (file) => {
    if (!file) return;
    const { valid, error } = validateBannerFile(file);
    if (!valid) {
      setBannerError(error);
      return;
    }
    setBannerError(null);
    setBannerName(file.name);
    const reader = new FileReader();
    reader.onload = () => setBannerPreview(reader.result);
    reader.readAsDataURL(file);
  };

  // Quick Duration Preset in Step 2
  const applyDurationHours = (hours) => {
    if (!formData.startDate) return;
    const startMs = new Date(formData.startDate).getTime();
    if (Number.isNaN(startMs)) return;
    const nextEnd = new Date(startMs + hours * 60 * 60 * 1000);
    setFormData((prev) => ({
      ...prev,
      endDate: toDateTimeLocalString(nextEnd),
      hoursAwarded: hours,
    }));
  };

  // City Fly-To Preset in Step 3
  const selectPresetCity = (preset) => {
    setFormData((prev) => ({
      ...prev,
      city: preset.name,
      address: preset.defaultAddress,
      coordinates: [preset.lng, preset.lat],
    }));
    setTouchedErrors((prev) => {
      const next = { ...prev };
      delete next.city;
      delete next.address;
      delete next.coordinates;
      return next;
    });
  };

  // ── Navigation & Action Handlers ──────────────────────────────────────────
  const handleNextStep = () => {
    setStatusBanner(null);
    if (step === 1) {
      if (!basicValidation.isValid) {
        setTouchedErrors(basicValidation.errors);
        return;
      }
    } else if (step === 2) {
      if (!scheduleValidation.isValid) {
        setTouchedErrors(scheduleValidation.errors);
        return;
      }
    } else if (step === 3) {
      if (!locationValidation.isValid) {
        setTouchedErrors(locationValidation.errors);
        return;
      }
    }
    setTouchedErrors({});
    setStep((s) => Math.min(4, s + 1));
  };

  const handleDiscard = () => {
    const resetTimes = getDefaultSchedule();
    setFormData({
      title: '',
      category: 'Environmental',
      description: '',
      startDate: resetTimes.startDate,
      endDate: resetTimes.endDate,
      maxVolunteers: 30,
      hoursAwarded: 4,
      city: profile?.city || 'Islamabad',
      address: 'Jinnah Avenue, Blue Area, Islamabad',
      coordinates: [73.0479, 33.6844],
    });
    setSelectedSkills([]);
    setBannerPreview(null);
    setBannerName('');
    setBannerError(null);
    setTouchedErrors({});
    setStep(1);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setStatusBanner({
      type: 'info',
      message: 'Draft discarded and form reset to defaults.',
    });
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      setStatusBanner({
        type: 'info',
        message: 'Event draft saved locally. You can resume editing anytime.',
      });
    } catch {
      setStatusBanner({
        type: 'error',
        message: 'Unable to save draft to browser storage.',
      });
    }
  };

  const handlePublishEvent = async () => {
    setStatusBanner(null);

    // Run full cross-step validation
    if (!basicValidation.isValid) {
      setTouchedErrors(basicValidation.errors);
      setStep(1);
      setStatusBanner({
        type: 'error',
        message: 'Please complete all required Basic Info fields before publishing.',
      });
      return;
    }

    if (!scheduleValidation.isValid) {
      setTouchedErrors(scheduleValidation.errors);
      setStep(2);
      setStatusBanner({
        type: 'error',
        message: Object.values(scheduleValidation.errors)[0],
      });
      return;
    }

    if (!locationValidation.isValid) {
      setTouchedErrors(locationValidation.errors);
      setStep(3);
      setStatusBanner({
        type: 'error',
        message: Object.values(locationValidation.errors)[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildCreateEventPayload(formData, selectedSkills);
      const res = await eventsApi.createEvent(payload);

      if (res?.success) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setPublishedEvent(res.data || payload);
        setStatusBanner(null);
      } else {
        setStatusBanner({
          type: 'error',
          message: res?.message || 'Unable to publish event.',
        });
      }
    } catch (err) {
      setStatusBanner({
        type: 'error',
        message:
          err?.message ||
          'Failed to publish event. Ensure your NGO account is verified and the backend server is reachable.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Published Confirmation Screen ─────────────────────────────────────────
  if (publishedEvent) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="p-8 text-center space-y-5 border-emerald-200 bg-white shadow-elevated">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-1.5">
            <Badge variant="success" size="md" dot>
              Event Published Live
            </Badge>
            <h2 className="text-2xl font-extrabold text-surface-900">
              {publishedEvent.title || formData.title}
            </h2>
            <p className="text-sm text-surface-500">
              Your volunteering drive is now visible to matched students near{' '}
              <span className="font-semibold text-surface-700">{formData.city}</span>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left bg-surface-50 p-4 rounded-xl border border-surface-200/80 text-xs">
            <div>
              <p className="text-surface-400 font-semibold">Pinned Coordinates</p>
              <p className="font-bold text-surface-800 mt-0.5">
                {formatCoordinatesLabel(formData.coordinates)}
              </p>
            </div>
            <div>
              <p className="text-surface-400 font-semibold">Capacity</p>
              <p className="font-bold text-surface-800 mt-0.5">
                {formData.maxVolunteers} Volunteers
              </p>
            </div>
            <div>
              <p className="text-surface-400 font-semibold">Verified Hours</p>
              <p className="font-bold text-surface-800 mt-0.5">
                {formData.hoursAwarded} Credit Hours
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/ngo/events">
              <Button variant="primary">View All NGO Events</Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setPublishedEvent(null);
                handleDiscard();
              }}
            >
              Create Another Event
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* ── Top Header & Global Action Toolbar (Matches UI/Create New Event.png) ── */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
            <FileEdit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight leading-tight">
              Create Volunteer Opportunity
            </h1>
            <p className="text-xs sm:text-sm text-surface-500 mt-1">
              Create, manage, and publish volunteer opportunities for students.
            </p>
          </div>
        </div>

        {/* Action Pill Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDiscard}
            className="px-4 py-2 rounded-full bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold transition-colors shadow-2xs"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2 rounded-full bg-brand-50 border border-brand-200 hover:bg-brand-100 text-brand-700 text-xs font-semibold transition-colors"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2 rounded-full bg-brand-50 border border-brand-200 hover:bg-brand-100 text-brand-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={submitting}
            onClick={handlePublishEvent}
            className="rounded-full px-5 py-2 text-xs font-bold shadow-sm shadow-brand-500/25"
          >
            Publish Event
          </Button>
        </div>
      </div>

      {/* Status Alert Banner */}
      {statusBanner && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm shadow-xs',
            statusBanner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-brand-50 border-brand-200 text-brand-800'
          )}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
            )}
            <span className="font-medium">{statusBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-current opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── 4-Step Wizard Tabs (Matches UI/Create New Event.png) ── */}
      <div className="flex items-center gap-4 sm:gap-8 border-b border-surface-200 overflow-x-auto">
        {WIZARD_STEPS.map((s) => {
          const isActive = step === s.id;
          const isCompleted =
            (s.id === 1 && basicValidation.isValid && step > 1) ||
            (s.id === 2 && scheduleValidation.isValid && step > 2) ||
            (s.id === 3 && locationValidation.isValid && step > 3);

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setTouchedErrors({});
                setStep(s.id);
              }}
              className={cn(
                'flex items-center gap-2 pb-3 px-1 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap',
                isActive
                  ? 'border-brand-600 text-brand-600 font-bold'
                  : isCompleted
                  ? 'border-transparent text-emerald-700 hover:text-emerald-800'
                  : 'border-transparent text-surface-400 hover:text-surface-700'
              )}
            >
              <span
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : isCompleted
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-surface-100 text-surface-500 border border-surface-200'
                )}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.id}
              </span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── MAIN STEP CONTENT GRID (2 Columns matching UI/Create New Event.png) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================= */}
        {/* LEFT MAIN CARD (8/12)                                         */}
        {/* ============================================================= */}
        <div className="lg:col-span-8">
          {/* ---------------- STEP 1: BASIC INFO ---------------- */}
          {step === 1 && (
            <Card className="p-6 space-y-5 shadow-card">
              {/* Event Title */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="event-title"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Event Title
                  </label>
                  <span className="text-[11px] text-surface-400">
                    {formData.title.length}/{MAX_TITLE_LENGTH}
                  </span>
                </div>
                <input
                  id="event-title"
                  type="text"
                  maxLength={MAX_TITLE_LENGTH}
                  value={formData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="e.g. Community Garden Cleanup"
                  className={cn(
                    'w-full text-sm bg-white border rounded-full px-4 py-2.5 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 transition-all shadow-2xs',
                    touchedErrors.title
                      ? 'border-rose-400 focus:ring-rose-400'
                      : 'border-surface-200 focus:ring-brand-500'
                  )}
                />
                {touchedErrors.title && (
                  <p className="text-xs text-rose-500 font-medium">{touchedErrors.title}</p>
                )}
              </div>

              {/* Category + Required Skills Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category Select */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="event-category"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Category
                  </label>
                  <div className="relative">
                    <select
                      id="event-category"
                      value={formData.category}
                      onChange={(e) => updateField('category', e.target.value)}
                      className="w-full appearance-none text-sm bg-white border border-surface-200 rounded-full px-4 py-2.5 pr-9 text-surface-800 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                    >
                      {EVENT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-surface-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Required Skills Multi-Select */}
                <div className="space-y-1.5 relative" ref={skillsDropdownRef}>
                  <label className="block text-xs font-semibold text-surface-700">
                    Required Skills
                  </label>
                  <button
                    type="button"
                    onClick={() => setSkillsDropdownOpen(!skillsDropdownOpen)}
                    className="w-full text-left flex items-center justify-between text-sm bg-white border border-surface-200 rounded-full px-4 py-2.5 text-surface-700 hover:border-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                  >
                    <span className={selectedSkills.length === 0 ? 'text-surface-400' : 'text-surface-800 font-medium truncate'}>
                      {selectedSkills.length === 0
                        ? 'Select skills...'
                        : `${selectedSkills.length} skill${selectedSkills.length === 1 ? '' : 's'} selected`}
                    </span>
                    <ChevronDown className="w-4 h-4 text-surface-400 shrink-0" />
                  </button>

                  {skillsDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-surface-200 rounded-2xl shadow-dropdown z-30 p-2.5 space-y-2">
                      <input
                        type="text"
                        value={skillQuery}
                        onChange={(e) => setSkillQuery(e.target.value)}
                        placeholder="Search master skill tags..."
                        className="w-full text-xs px-3 py-1.5 border border-surface-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                      <div className="max-h-48 overflow-y-auto space-y-1">
                        {filteredSkills.map((skill) => {
                          const isSelected = selectedSkills.some(
                            (s) => s.name.toLowerCase() === skill.name.toLowerCase()
                          );
                          return (
                            <button
                              key={skill._id || skill.name}
                              type="button"
                              onClick={() => toggleSkill(skill)}
                              className={cn(
                                'w-full text-left px-3 py-1.5 text-xs rounded-xl flex items-center justify-between transition-colors',
                                isSelected
                                  ? 'bg-brand-50 text-brand-700 font-semibold'
                                  : 'hover:bg-surface-50 text-surface-700'
                              )}
                            >
                              <span className="capitalize">{skill.name}</span>
                              <span className="flex items-center gap-1.5">
                                <span className="text-[10px] text-surface-400">{skill.category}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-brand-600" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Skill Chips */}
              {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedSkills.map((skill) => (
                    <span
                      key={skill.name}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold"
                    >
                      <span className="capitalize">{skill.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        aria-label={`Remove ${skill.name}`}
                        className="hover:text-brand-900"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Description with Rich-Text Toolbar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="event-description"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Description
                  </label>
                  <span className="text-[11px] text-surface-400">
                    {formData.description.length}/{MAX_DESCRIPTION_LENGTH}
                  </span>
                </div>

                <div
                  className={cn(
                    'rounded-2xl border overflow-hidden bg-white transition-all shadow-2xs',
                    touchedErrors.description
                      ? 'border-rose-400'
                      : 'border-surface-200 focus-within:ring-2 focus-within:ring-brand-500'
                  )}
                >
                  {/* Toolbar */}
                  <div className="flex items-center gap-1 px-3 py-2 bg-surface-50 border-b border-surface-200/80 text-surface-600">
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormatting('**', '**')}
                      className="p-1.5 rounded-lg hover:bg-surface-200/60 hover:text-surface-900"
                      title="Bold"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormatting('*', '*')}
                      className="p-1.5 rounded-lg hover:bg-surface-200/60 hover:text-surface-900"
                      title="Italic"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-px h-4 bg-surface-200 mx-1" />
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormatting('\n• ')}
                      className="p-1.5 rounded-lg hover:bg-surface-200/60 hover:text-surface-900"
                      title="Bullet Point"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormatting('[', '](https://)')}
                      className="p-1.5 rounded-lg hover:bg-surface-200/60 hover:text-surface-900"
                      title="Insert Link"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <textarea
                    id="event-description"
                    ref={descriptionRef}
                    rows={6}
                    maxLength={MAX_DESCRIPTION_LENGTH}
                    value={formData.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Describe the volunteer opportunity..."
                    className="w-full text-sm p-4 text-surface-800 placeholder:text-surface-400 focus:outline-none resize-y"
                  />
                </div>
                {touchedErrors.description && (
                  <p className="text-xs text-rose-500 font-medium">
                    {touchedErrors.description}
                  </p>
                )}
              </div>
            </Card>
          )}

          {/* ---------------- STEP 2: LOGISTICS & TIME VALIDATION ---------------- */}
          {step === 2 && (
            <Card className="p-6 space-y-6 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-surface-100">
                <div>
                  <h2 className="text-base font-bold text-surface-900">
                    Schedule, Start/End Times & Capacity
                  </h2>
                  <p className="text-xs text-surface-500 mt-0.5">
                    Set exact start and end timestamps to calculate verified service hours.
                  </p>
                </div>
                {scheduleValidation.isValid && (
                  <Badge variant="success" size="md" dot>
                    Duration: {scheduleValidation.scheduleInfo.formattedDuration}
                  </Badge>
                )}
              </div>

              {/* Start & End Date-Time Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="start-datetime"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Start Date & Time
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="start-datetime"
                      type="datetime-local"
                      value={formData.startDate}
                      onChange={(e) => updateField('startDate', e.target.value)}
                      className={cn(
                        'w-full text-sm bg-white border rounded-xl pl-10 pr-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 shadow-2xs',
                        touchedErrors.startDate || scheduleValidation.errors.startDate
                          ? 'border-rose-400 focus:ring-rose-400'
                          : 'border-surface-200 focus:ring-brand-500'
                      )}
                    />
                  </div>
                  {(touchedErrors.startDate || scheduleValidation.errors.startDate) && (
                    <p className="text-xs text-rose-500 font-medium">
                      {touchedErrors.startDate || scheduleValidation.errors.startDate}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="end-datetime"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    End Date & Time
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="end-datetime"
                      type="datetime-local"
                      value={formData.endDate}
                      min={formData.startDate}
                      onChange={(e) => updateField('endDate', e.target.value)}
                      className={cn(
                        'w-full text-sm bg-white border rounded-xl pl-10 pr-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 shadow-2xs',
                        touchedErrors.endDate || scheduleValidation.errors.endDate
                          ? 'border-rose-400 focus:ring-rose-400'
                          : 'border-surface-200 focus:ring-brand-500'
                      )}
                    />
                  </div>
                  {(touchedErrors.endDate || scheduleValidation.errors.endDate) && (
                    <p className="text-xs text-rose-500 font-medium">
                      {touchedErrors.endDate || scheduleValidation.errors.endDate}
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Duration Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-surface-500 font-semibold">Quick duration presets:</span>
                {[2, 4, 6, 8].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => applyDurationHours(hrs)}
                    className="px-3 py-1 rounded-full bg-surface-100 hover:bg-brand-50 hover:text-brand-700 text-surface-700 font-semibold transition-colors"
                  >
                    +{hrs} hrs
                  </button>
                ))}
              </div>

              {/* Volunteers Capacity & Verified Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-surface-100">
                <div className="space-y-1.5">
                  <label
                    htmlFor="max-volunteers"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Maximum Volunteers
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="max-volunteers"
                      type="number"
                      min={1}
                      max={5000}
                      value={formData.maxVolunteers}
                      onChange={(e) => updateField('maxVolunteers', e.target.value)}
                      className="w-full text-sm bg-white border border-surface-200 rounded-xl pl-10 pr-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                    />
                  </div>
                  {(touchedErrors.maxVolunteers || scheduleValidation.errors.maxVolunteers) && (
                    <p className="text-xs text-rose-500 font-medium">
                      {touchedErrors.maxVolunteers || scheduleValidation.errors.maxVolunteers}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="hours-awarded"
                      className="block text-xs font-semibold text-surface-700"
                    >
                      Awarded Verified Hours
                    </label>
                    {scheduleValidation.scheduleInfo.durationHours > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'hoursAwarded',
                            scheduleValidation.scheduleInfo.durationHours
                          )
                        }
                        className="text-[11px] font-bold text-brand-600 hover:text-brand-700"
                      >
                        Sync ({scheduleValidation.scheduleInfo.durationHours}h)
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="hours-awarded"
                      type="number"
                      min={0}
                      step="0.5"
                      value={formData.hoursAwarded}
                      onChange={(e) => updateField('hoursAwarded', e.target.value)}
                      className="w-full text-sm bg-white border border-surface-200 rounded-xl pl-10 pr-3.5 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                    />
                  </div>
                  {(touchedErrors.hoursAwarded || scheduleValidation.errors.hoursAwarded) && (
                    <p className="text-xs text-rose-500 font-medium">
                      {touchedErrors.hoursAwarded || scheduleValidation.errors.hoursAwarded}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* ---------------- STEP 3: LOCATION & MAPBOX PIN-DROP ---------------- */}
          {step === 3 && (
            <Card className="p-6 space-y-5 shadow-card">
              <div>
                <h2 className="text-base font-bold text-surface-900">
                  Venue Location & Mapbox Pin-Drop
                </h2>
                <p className="text-xs text-surface-500 mt-0.5">
                  Drop a precise pin on the map. Students must be within 200m of this coordinate to scan QR attendance.
                </p>
              </div>

              {/* City Quick-Select Chips */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-surface-500 uppercase tracking-wider">
                  Quick City Fly-To:
                </span>
                {PRESET_CITIES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => selectPresetCity(preset)}
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-semibold transition-all',
                      formData.city.toLowerCase() === preset.name.toLowerCase()
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-surface-100 hover:bg-surface-200 text-surface-700'
                    )}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {/* City & Venue Address Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-1">
                  <label
                    htmlFor="event-city"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    City
                  </label>
                  <input
                    id="event-city"
                    type="text"
                    value={formData.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="e.g. Islamabad"
                    className={cn(
                      'w-full text-sm bg-white border rounded-xl px-3.5 py-2 text-surface-800 focus:outline-none focus:ring-2 shadow-2xs',
                      touchedErrors.city
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-surface-200 focus:ring-brand-500'
                    )}
                  />
                  {touchedErrors.city && (
                    <p className="text-xs text-rose-500 font-medium">{touchedErrors.city}</p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="event-address"
                    className="block text-xs font-semibold text-surface-700"
                  >
                    Venue Street Address / Landmark
                  </label>
                  <input
                    id="event-address"
                    type="text"
                    value={formData.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="e.g. Trail 5 Parking Area, Margalla Road"
                    className={cn(
                      'w-full text-sm bg-white border rounded-xl px-3.5 py-2 text-surface-800 focus:outline-none focus:ring-2 shadow-2xs',
                      touchedErrors.address
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-surface-200 focus:ring-brand-500'
                    )}
                  />
                  {touchedErrors.address && (
                    <p className="text-xs text-rose-500 font-medium">{touchedErrors.address}</p>
                  )}
                </div>
              </div>

              {/* Mapbox Pin-Drop Map */}
              <MapboxPinDrop
                coordinates={formData.coordinates}
                city={formData.city}
                onCoordinatesChange={(coords) => updateField('coordinates', coords)}
                onAddressDetected={({ address, city: detectedCity }) => {
                  setFormData((prev) => ({
                    ...prev,
                    ...(address ? { address } : {}),
                    ...(detectedCity ? { city: detectedCity } : {}),
                  }));
                }}
              />

              {touchedErrors.coordinates && (
                <p className="text-xs text-rose-500 font-medium">
                  {touchedErrors.coordinates}
                </p>
              )}
            </Card>
          )}

          {/* ---------------- STEP 4: REVIEW & PUBLISH ---------------- */}
          {step === 4 && (
            <Card className="p-6 space-y-6 shadow-card">
              <div className="flex items-center justify-between border-b border-surface-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-surface-900">
                    Review Opportunity Before Publishing
                  </h2>
                  <p className="text-xs text-surface-500 mt-0.5">
                    Double-check title, start/end timestamps, skill tags, and GPS pin coordinates.
                  </p>
                </div>
                <Badge
                  variant={
                    basicValidation.isValid &&
                    scheduleValidation.isValid &&
                    locationValidation.isValid
                      ? 'success'
                      : 'warning'
                  }
                  size="md"
                  dot
                >
                  {basicValidation.isValid &&
                  scheduleValidation.isValid &&
                  locationValidation.isValid
                    ? 'Ready to Publish'
                    : 'Action Needed'}
                </Badge>
              </div>

              {bannerPreview && (
                <div className="rounded-xl overflow-hidden border border-surface-200 h-44">
                  <img
                    src={bannerPreview}
                    alt="Event banner preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Section 1: Basic Info Review */}
              <div className="p-4 rounded-xl bg-surface-50 border border-surface-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-surface-500">
                    1. Basic Information
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-base font-bold text-surface-900">
                  {formData.title || <span className="text-rose-500">Missing Title</span>}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="primary" size="sm">
                    {formData.category}
                  </Badge>
                  {selectedSkills.map((s) => (
                    <Badge key={s.name} variant="neutral" size="sm">
                      {s.name}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-surface-600 whitespace-pre-line pt-1">
                  {formData.description || (
                    <span className="text-rose-500">Missing Description</span>
                  )}
                </p>
              </div>

              {/* Section 2: Logistics Review */}
              <div className="p-4 rounded-xl bg-surface-50 border border-surface-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-surface-500">
                    2. Schedule & Capacity
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-surface-400">Starts</p>
                    <p className="font-bold text-surface-800 mt-0.5">
                      {formData.startDate
                        ? new Date(formData.startDate).toLocaleString()
                        : 'Not set'}
                    </p>
                  </div>
                  <div>
                    <p className="text-surface-400">Ends</p>
                    <p className="font-bold text-surface-800 mt-0.5">
                      {formData.endDate ? new Date(formData.endDate).toLocaleString() : 'Not set'}
                    </p>
                  </div>
                  <div>
                    <p className="text-surface-400">Max Volunteers</p>
                    <p className="font-bold text-surface-800 mt-0.5">
                      {formData.maxVolunteers} seats
                    </p>
                  </div>
                  <div>
                    <p className="text-surface-400">Verified Credit</p>
                    <p className="font-bold text-brand-700 mt-0.5">
                      {formData.hoursAwarded} Hours
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 3: Location Review */}
              <div className="p-4 rounded-xl bg-surface-50 border border-surface-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-surface-500">
                    3. Pinned GeoJSON Location
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    Adjust Pin
                  </button>
                </div>
                <p className="text-sm font-bold text-surface-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-brand-600" />
                  <span>
                    {formData.address}, {formData.city}
                  </span>
                </p>
                <p className="text-xs font-mono text-surface-500">
                  GeoJSON Point: [{formData.coordinates[0]}, {formData.coordinates[1]}] •{' '}
                  {formatCoordinatesLabel(formData.coordinates)}
                </p>
              </div>
            </Card>
          )}
        </div>

        {/* ============================================================= */}
        {/* RIGHT SIDEBAR CARDS (4/12 — Matches UI/Create New Event.png)  */}
        {/* ============================================================= */}
        <div className="lg:col-span-4 space-y-5">
          {/* Card 1: Upload Event Banner (Drag & Drop PNG/JPG/GIF up to 5MB) */}
          <Card
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingBanner(true);
            }}
            onDragLeave={() => setIsDraggingBanner(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingBanner(false);
              handleBannerFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'p-5 border-2 border-dashed transition-all text-center',
              isDraggingBanner
                ? 'border-brand-500 bg-brand-50/50'
                : 'border-surface-200 hover:border-brand-300 bg-white'
            )}
          >
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/png,image/jpeg,image/gif"
              className="hidden"
              onChange={(e) => handleBannerFile(e.target.files?.[0])}
            />

            {bannerPreview ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden h-36 border border-surface-200">
                  <img
                    src={bannerPreview}
                    alt="Uploaded event banner"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBannerPreview(null);
                      setBannerName('');
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-surface-900/75 text-white hover:bg-surface-900"
                    title="Remove banner"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs font-semibold text-surface-700 truncate">{bannerName}</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="w-full py-5 flex flex-col items-center justify-center space-y-2 focus:outline-none"
              >
                <div className="w-11 h-11 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-surface-900">Upload Event Banner</p>
                  <p className="text-[11px] text-surface-400 mt-0.5">
                    PNG, JPG, or GIF up to 5MB
                  </p>
                </div>
              </button>
            )}

            {bannerError && (
              <p className="text-xs text-rose-500 font-medium mt-2">{bannerError}</p>
            )}
          </Card>

          {/* Card 2: AI Suggestion Card (Matches UI/Create New Event.png) */}
          <Card className="p-5 border-t-4 border-t-brand-600 shadow-card space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-extrabold text-surface-900">
                  AI Suggestion
                </h3>
                <p className="text-xs text-surface-600 leading-relaxed">
                  {activeCategoryConfig.aiSuggestion}
                </p>
                <button
                  type="button"
                  onClick={applyAiSuggestedTag}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline inline-block pt-0.5"
                >
                  Apply Tag
                </button>
              </div>
            </div>
          </Card>

          {/* Contextual Card 3: Live Readiness / Geo-Verification Info */}
          <Card className="p-5 bg-surface-50/70 border border-surface-200/80 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-surface-800 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Checklist & Anti-Fraud Status</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-surface-600">Basic Details</span>
                <span className={basicValidation.isValid ? 'text-emerald-600 font-bold' : 'text-surface-400'}>
                  {basicValidation.isValid ? 'Complete' : 'Incomplete'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-surface-600">Valid Start & End Window</span>
                <span className={scheduleValidation.isValid ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold'}>
                  {scheduleValidation.isValid
                    ? scheduleValidation.scheduleInfo.formattedDuration
                    : 'Check Dates'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-surface-600">Mapbox GPS Pin</span>
                <span className={locationValidation.isValid ? 'text-emerald-600 font-bold' : 'text-surface-400'}>
                  {locationValidation.isValid ? formData.city : 'Not Pinned'}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* ── Bottom Stepper Navigation Bar (Matches UI/Create New Event.png) ── */}
      <div className="flex items-center justify-between pt-5 border-t border-surface-200/80">
        {step > 1 ? (
          <Button
            type="button"
            variant="secondary"
            leftIcon={ArrowLeft}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-full px-5"
          >
            Back
          </Button>
        ) : (
          <div />
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-surface-900 hover:bg-surface-800 active:bg-black text-white text-xs sm:text-sm font-bold shadow-md transition-all"
          >
            <span>{WIZARD_STEPS[step - 1].nextLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <Button
            type="button"
            variant="primary"
            isLoading={submitting}
            rightIcon={CheckCircle2}
            onClick={handlePublishEvent}
            className="rounded-full px-7 py-2.5 text-sm font-bold shadow-md"
          >
            Publish Opportunity
          </Button>
        )}
      </div>

      {/* ── Event Preview Modal ── */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-surface-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-dropdown border border-surface-200 animate-fadeIn">
            {bannerPreview ? (
              <img src={bannerPreview} alt="Banner" className="w-full h-44 object-cover" />
            ) : (
              <div className="w-full h-32 bg-gradient-to-r from-brand-600 to-indigo-600 p-5 flex items-end">
                <Badge variant="neutral" className="bg-white/90 text-surface-900">
                  {formData.category}
                </Badge>
              </div>
            )}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-surface-900">
                    {formData.title || 'Untitled Volunteer Opportunity'}
                  </h3>
                  <p className="text-xs text-brand-600 font-semibold mt-0.5">
                    {profile?.organizationName || 'Verified NGO Partner'} • {formData.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-surface-600 leading-relaxed whitespace-pre-line">
                {formData.description || 'Event description will appear here once entered.'}
              </p>

              <div className="grid grid-cols-2 gap-3 bg-surface-50 p-3 rounded-xl text-xs">
                <div>
                  <span className="text-surface-400">Schedule:</span>
                  <p className="font-semibold text-surface-800 mt-0.5">
                    {formData.startDate
                      ? new Date(formData.startDate).toLocaleDateString()
                      : 'TBD'}
                  </p>
                </div>
                <div>
                  <span className="text-surface-400">Credits & Seats:</span>
                  <p className="font-semibold text-surface-800 mt-0.5">
                    {formData.hoursAwarded} hrs • {formData.maxVolunteers} slots
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" onClick={() => setShowPreviewModal(false)}>
                  Close Preview
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NgoCreateEventPage;
