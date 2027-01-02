import React, { useState } from 'react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TagSelector } from './TagSelector';
import { PasswordStrengthMeter, calculatePasswordStrength } from './PasswordStrengthMeter';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Building,
  Hash,
  MapPin,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const DEFAULT_SKILLS = [
  'Teaching',
  'Software Development',
  'Graphic Design',
  'Event Management',
  'First Aid',
  'Photography',
  'Social Media',
  'Content Writing',
  'Data Entry',
];

const DEFAULT_INTERESTS = [
  'Education',
  'Healthcare',
  'Environment & Climate',
  'Poverty Alleviation',
  'Animal Welfare',
  'Disaster Relief',
  'Community Service',
];

const POPULAR_UNIVERSITIES = [
  'UCP',
  'FAST-NUCES',
  'NUST',
  'UAF',
  'COMSATS',
  'GIKI',
  'LUMS',
  'UET',
];

export const StudentRegisterForm = ({
  onSubmit,
  onBackToRoles,
  isLoading = false,
  apiError = '',
  initialName = '',
  initialEmail = '',
  fromGoogle = false,
}) => {
  const [formData, setFormData] = useState({
    name: initialName,
    email: initialEmail,
    password: '',
    confirmPassword: '',
    universityName: '',
    registrationNumber: '',
    department: '',
    city: '',
    skillTags: ['Teaching'],
    interests: ['Education'],
    agreeToTerms: false,
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.universityName.trim()) {
      newErrors.universityName = 'University name is required';
    }

    if (!formData.registrationNumber.trim()) {
      newErrors.registrationNumber = 'Student roll / registration number is required';
    }

    if (!formData.department.trim()) {
      newErrors.department = 'Department / Major is required';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must accept the terms of service and honor code';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      role: 'Student',
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      universityName: formData.universityName.trim(),
      registrationNumber: formData.registrationNumber.trim().toUpperCase(),
      department: formData.department.trim(),
      city: formData.city.trim(),
      skillTags: formData.skillTags,
      interests: formData.interests,
    });
  };

  return (
    <Card className="w-full max-w-2xl p-6 sm:p-8 shadow-elevated border-surface-200">
      {/* Header & Back Navigation */}
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-surface-100">
        <button
          type="button"
          onClick={onBackToRoles}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-500 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Account Type</span>
        </button>

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200">
          <GraduationCap className="w-3.5 h-3.5" />
          Student Volunteer
        </span>
      </div>

      <div className="space-y-1 mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-surface-900 tracking-tight">
          Create Volunteer Account
        </h2>
        <p className="text-xs text-surface-500">
          Provide your academic credentials to unlock verified community events and AI matching.
        </p>
      </div>

      {fromGoogle && !apiError && (
        <div className="mb-6 p-3.5 rounded-xl bg-brand-50 border border-brand-200 flex items-start gap-2.5 text-xs text-brand-800">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-brand-600" />
          <span>
            Google account verified! Your name and email are pre-filled — finish your academic details and set a password below to complete sign-up.
          </span>
        </div>
      )}

      {/* Global API Error */}
      {apiError && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <div className="space-y-1">
            <p className="font-semibold">{apiError}</p>
            {apiError.toLowerCase().includes('already exists') && (
              <p className="text-[11px] text-rose-600">
                Already registered?{' '}
                <Link to="/login" className="font-bold underline">
                  Sign in here
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Personal & Login Credentials */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Account Credentials</span>
          </div>

          <Input
            label="Full Name"
            placeholder="e.g. Ashfaq Haider"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            leftIcon={User}
            error={errors.name}
            required
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="ashfaq@university.edu"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            leftIcon={Mail}
            error={errors.email}
            helperText="We'll send event invitations and verified certificate links to this address."
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                leftIcon={Lock}
                error={errors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-surface-400 hover:text-surface-600 p-1"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                required
              />
              <PasswordStrengthMeter password={formData.password} showRules={false} />
            </div>

            <Input
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              leftIcon={Lock}
              error={errors.confirmPassword}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-surface-400 hover:text-surface-600 p-1"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />
          </div>
        </div>

        {/* Section 2: Academic Profile */}
        <div className="space-y-4 pt-2 border-t border-surface-100">
          <div className="flex items-center gap-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Academic & Location Details</span>
          </div>

          <div className="space-y-2">
            <Input
              label="University / Institution Name"
              placeholder="e.g. FAST-NUCES"
              value={formData.universityName}
              onChange={(e) => handleChange('universityName', e.target.value)}
              leftIcon={Building}
              error={errors.universityName}
              required
            />
            {/* Quick-select university pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-semibold text-surface-400">Popular:</span>
              {POPULAR_UNIVERSITIES.map((uni) => (
                <button
                  key={uni}
                  type="button"
                  onClick={() => handleChange('universityName', uni)}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-surface-100 text-surface-600 hover:bg-brand-50 hover:text-brand-600 border border-surface-200 transition-colors"
                >
                  {uni}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Roll / Registration Number"
              placeholder="e.g. 21F-9082"
              value={formData.registrationNumber}
              onChange={(e) => handleChange('registrationNumber', e.target.value.toUpperCase())}
              leftIcon={Hash}
              error={errors.registrationNumber}
              helperText="Must match your university ID card."
              required
            />

            <Input
              label="Department / Degree"
              placeholder="e.g. Software Engineering"
              value={formData.department}
              onChange={(e) => handleChange('department', e.target.value)}
              leftIcon={BookOpen}
              error={errors.department}
              required
            />
          </div>

          <Input
            label="City"
            placeholder="e.g. Islamabad, Lahore, Faisalabad"
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            leftIcon={MapPin}
            error={errors.city}
            required
          />
        </div>

        {/* Section 3: Skills & Interests (Feeds AI Recommendation Model) */}
        <div className="space-y-4 pt-2 border-t border-surface-100">
          <div className="flex items-center gap-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center text-[10px]">
              3
            </span>
            <span className="flex items-center gap-1">
              Skills & Interests <Sparkles className="w-3.5 h-3.5 text-brand-500" />
            </span>
          </div>
          <p className="text-[11px] text-surface-500 -mt-2">
            Our AI recommendation engine uses these tags to match you with nearby volunteer opportunities.
          </p>

          <TagSelector
            label="Your Skills"
            helperText="Click tags to select"
            availableTags={DEFAULT_SKILLS}
            selectedTags={formData.skillTags}
            onChange={(tags) => handleChange('skillTags', tags)}
            maxTags={10}
            colorScheme="brand"
          />

          <TagSelector
            label="Causes You Care About"
            helperText="Click causes to select"
            availableTags={DEFAULT_INTERESTS}
            selectedTags={formData.interests}
            onChange={(tags) => handleChange('interests', tags)}
            maxTags={8}
            colorScheme="brand"
          />
        </div>

        {/* Agreement Checkbox */}
        <div className="pt-2">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.agreeToTerms}
              onChange={(e) => handleChange('agreeToTerms', e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded text-brand-600 focus:ring-brand-500 border-surface-300"
            />
            <span className="text-xs text-surface-600 leading-snug">
              I agree to the{' '}
              <a href="#terms" className="font-semibold text-brand-600 hover:underline">
                Terms of Service
              </a>{' '}
              and the Volunteer Honor Code regarding truthful attendance and university credit.
            </span>
          </label>
          {errors.agreeToTerms && (
            <p className="text-xs text-rose-500 font-medium mt-1">{errors.agreeToTerms}</p>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full py-3.5 text-sm sm:text-base font-bold shadow-md"
          isLoading={isLoading}
          rightIcon={ArrowRight}
        >
          Complete Student Registration
        </Button>
      </form>
    </Card>
  );
};
