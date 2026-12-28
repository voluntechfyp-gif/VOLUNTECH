import React, { useState } from 'react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TagSelector } from './TagSelector';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Hash,
  MapPin,
  Globe,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const DEFAULT_FOCUS_AREAS = [
  'Education',
  'Healthcare & Medicine',
  'Climate & Environment',
  'Poverty Alleviation',
  'Youth Development',
  'Women Empowerment',
  'Animal Welfare',
  'Disaster Response',
  'Community Arts',
];

export const NgoRegisterForm = ({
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
    organizationName: '',
    registrationNumber: '',
    contactEmail: initialEmail,
    sameAsAccountEmail: true,
    city: '',
    website: '',
    description: '',
    focusAreas: ['Education', 'Youth Development'],
    certifyLegal: false,
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      // If synced, update contactEmail when account email changes
      if (field === 'email' && prev.sameAsAccountEmail) {
        next.contactEmail = value;
      }
      return next;
    });

    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleToggleSameEmail = (e) => {
    const isSame = e.target.checked;
    setFormData((prev) => ({
      ...prev,
      sameAsAccountEmail: isSame,
      contactEmail: isSame ? prev.email : prev.contactEmail,
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Representative name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Account login email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid login email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.organizationName.trim()) {
      newErrors.organizationName = 'Official organization name is required';
    }

    if (!formData.registrationNumber.trim()) {
      newErrors.registrationNumber = 'Official NGO registration number is required';
    }

    const contactEmailToTest = formData.sameAsAccountEmail
      ? formData.email.trim()
      : formData.contactEmail.trim();

    if (!contactEmailToTest) {
      newErrors.contactEmail = 'Official contact email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmailToTest)) {
      newErrors.contactEmail = 'Please provide a valid official contact email';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'Operating headquarters city is required';
    }

    if (!formData.certifyLegal) {
      newErrors.certifyLegal = 'You must certify legal representation of this NGO';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      role: 'NGO',
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      organizationName: formData.organizationName.trim(),
      registrationNumber: formData.registrationNumber.trim(),
      contactEmail: (formData.sameAsAccountEmail ? formData.email : formData.contactEmail).trim().toLowerCase(),
      city: formData.city.trim(),
      website: formData.website.trim() || undefined,
      description: formData.description.trim() || undefined,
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

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Building2 className="w-3.5 h-3.5" />
          NGO Organization
        </span>
      </div>

      <div className="space-y-1 mb-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-surface-900 tracking-tight">
          Register Non-Governmental Organization
        </h2>
        <p className="text-xs text-surface-500">
          Partner with universities to post volunteer events and access student talent.
        </p>
      </div>

      {/* Accreditation Notice Alert Banner */}
      <div className="mb-6 p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start gap-3 text-xs text-amber-800">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <div className="space-y-1">
          <p className="font-bold text-amber-900">Platform Accreditation Requirement</p>
          <p className="text-[11px] text-amber-700 leading-relaxed">
            All registered NGOs undergo administrative verification before volunteer events can be published to students. You can complete your profile setup immediately upon registering.
          </p>
        </div>
      </div>

      {fromGoogle && !apiError && (
        <div className="mb-6 p-3.5 rounded-xl bg-brand-50 border border-brand-200 flex items-start gap-2.5 text-xs text-brand-800">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-brand-600" />
          <span>
            Google account verified! Your name and email are pre-filled — finish your organization details and set a password below.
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
        {/* Section 1: Representative Credentials */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Representative / Login Details</span>
          </div>

          <Input
            label="Representative Full Name"
            placeholder="e.g. Fatima Tariq (Director of Outreach)"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            leftIcon={User}
            error={errors.name}
            required
          />

          <Input
            label="Account Login Email"
            type="email"
            placeholder="fatima@helpinghands.org"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            leftIcon={Mail}
            error={errors.email}
            helperText="This email will be used to log in to the NGO management portal."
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

        {/* Section 2: Organization Profile */}
        <div className="space-y-4 pt-2 border-t border-surface-100">
          <div className="flex items-center gap-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Organization Profile</span>
          </div>

          <Input
            label="Organization Name"
            placeholder="e.g. Helping Hands Foundation"
            value={formData.organizationName}
            onChange={(e) => handleChange('organizationName', e.target.value)}
            leftIcon={Building2}
            error={errors.organizationName}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Official Registration / NTN #"
              placeholder="e.g. REG-NGO-2024-912"
              value={formData.registrationNumber}
              onChange={(e) => handleChange('registrationNumber', e.target.value)}
              leftIcon={Hash}
              error={errors.registrationNumber}
              helperText="Government or Trust Registration ID."
              required
            />

            <Input
              label="Headquarters City"
              placeholder="e.g. Islamabad, Lahore, Karachi"
              value={formData.city}
              onChange={(e) => handleChange('city', e.target.value)}
              leftIcon={MapPin}
              error={errors.city}
              required
            />
          </div>

          {/* Contact Email & Same As Account Checkbox */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-surface-700">Official Contact Email</label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs text-surface-500">
                <input
                  type="checkbox"
                  checked={formData.sameAsAccountEmail}
                  onChange={handleToggleSameEmail}
                  className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-surface-300"
                />
                <span>Same as account email</span>
              </label>
            </div>

            <Input
              placeholder="contact@helpinghands.org"
              value={formData.sameAsAccountEmail ? formData.email : formData.contactEmail}
              onChange={(e) => handleChange('contactEmail', e.target.value)}
              disabled={formData.sameAsAccountEmail}
              leftIcon={Mail}
              error={errors.contactEmail}
              required
            />
          </div>

          <Input
            label="Official Website or Social Profile (Optional)"
            placeholder="https://helpinghands.org"
            value={formData.website}
            onChange={(e) => handleChange('website', e.target.value)}
            leftIcon={Globe}
          />

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-surface-700">
                Organization Mission & Summary (Optional)
              </label>
              <span className="text-[10px] text-surface-400">
                {formData.description.length}/1500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder="Briefly describe your organization's mission and regular community volunteer activities..."
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full text-sm bg-white border border-surface-200 rounded-xl py-2.5 px-3.5 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors shadow-sm"
            />
          </div>

          {/* Focus Areas Tag Selector */}
          <TagSelector
            label="Primary Focus Areas"
            helperText="Select causes your NGO addresses"
            availableTags={DEFAULT_FOCUS_AREAS}
            selectedTags={formData.focusAreas}
            onChange={(tags) => handleChange('focusAreas', tags)}
            maxTags={6}
            colorScheme="emerald"
          />
        </div>

        {/* Legal Certification Checkbox */}
        <div className="pt-2">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.certifyLegal}
              onChange={(e) => handleChange('certifyLegal', e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 border-surface-300"
            />
            <span className="text-xs text-surface-600 leading-snug">
              I certify that I am an authorized representative of this legally registered non-governmental organization, and agree to the{' '}
              <a href="#terms" className="font-semibold text-emerald-600 hover:underline">
                Platform Terms
              </a>{' '}
              and volunteer safety protocols.
            </span>
          </label>
          {errors.certifyLegal && (
            <p className="text-xs text-rose-500 font-medium mt-1">{errors.certifyLegal}</p>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full py-3.5 text-sm sm:text-base font-bold bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-md"
          isLoading={isLoading}
          rightIcon={ArrowRight}
        >
          Submit NGO Registration
        </Button>
      </form>
    </Card>
  );
};
