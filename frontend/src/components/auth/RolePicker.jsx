import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import {
  GraduationCap,
  Building2,
  CheckCircle2,
  Sparkles,
  QrCode,
  Award,
  Users,
  ShieldCheck,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * High-Fidelity Role Selection Screen
 * Matches VolunTech visual branding and layout
 */
export const RolePicker = ({
  selectedRole,
  onSelectRole,
  onProceed,
}) => {
  return (
    <Card className="w-full max-w-2xl p-6 sm:p-10 shadow-elevated border-surface-200">
      {/* Brand Header */}
      <div className="text-center space-y-2 mb-8">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-sm shadow-brand-500/30">
          V
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
          Join Volun<span className="text-brand-600">Tech</span>
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 max-w-md mx-auto">
          Choose your account type to begin making or managing verified social impact.
        </p>
      </div>

      {/* Role Option Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-8">
        {/* Role 1: Student Volunteer */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectRole('Student')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectRole('Student');
            }
          }}
          className={cn(
            'relative flex flex-col justify-between p-5 sm:p-6 rounded-2xl border-2 cursor-pointer transition-all duration-200 text-left select-none group',
            selectedRole === 'Student'
              ? 'border-brand-600 bg-brand-50/40 shadow-md ring-2 ring-brand-500/20'
              : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50/60 bg-white'
          )}
        >
          {/* Top selection radio badge */}
          <div className="flex items-center justify-between mb-4">
            <div
              className={cn(
                'w-12 h-12 rounded-2xl flex items-center justify-center transition-colors',
                selectedRole === 'Student'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-brand-100 text-brand-600 group-hover:bg-brand-200'
              )}
            >
              <GraduationCap className="w-6 h-6" />
            </div>

            <div
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
                selectedRole === 'Student'
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-surface-300 bg-white'
              )}
            >
              {selectedRole === 'Student' && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          {/* Role Details */}
          <div className="space-y-1.5 mb-5">
            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-100 text-brand-700">
              For Students
            </span>
            <h3 className="text-lg font-bold text-surface-900">Student Volunteer</h3>
            <p className="text-xs text-surface-500 leading-relaxed">
              Find verified volunteering opportunities, get AI-tailored matches, and earn university-endorsed certificates.
            </p>
          </div>

          {/* Key Value Points */}
          <div className="space-y-2 pt-3 border-t border-surface-200/70 text-xs text-surface-600">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-brand-500 shrink-0" />
              <span>AI recommendations by skills & interests</span>
            </div>
            <div className="flex items-center gap-2">
              <QrCode className="w-3.5 h-3.5 text-brand-500 shrink-0" />
              <span>Anti-fraud QR & GPS attendance check-in</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-3.5 h-3.5 text-brand-500 shrink-0" />
              <span>Official certificates & verified transcript</span>
            </div>
          </div>
        </div>

        {/* Role 2: NGO Organization */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectRole('NGO')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectRole('NGO');
            }
          }}
          className={cn(
            'relative flex flex-col justify-between p-5 sm:p-6 rounded-2xl border-2 cursor-pointer transition-all duration-200 text-left select-none group',
            selectedRole === 'NGO'
              ? 'border-emerald-600 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20'
              : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50/60 bg-white'
          )}
        >
          {/* Top selection radio badge */}
          <div className="flex items-center justify-between mb-4">
            <div
              className={cn(
                'w-12 h-12 rounded-2xl flex items-center justify-center transition-colors',
                selectedRole === 'NGO'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200'
              )}
            >
              <Building2 className="w-6 h-6" />
            </div>

            <div
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
                selectedRole === 'NGO'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-surface-300 bg-white'
              )}
            >
              {selectedRole === 'NGO' && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          {/* Role Details */}
          <div className="space-y-1.5 mb-5">
            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700">
              For Non-Profits
            </span>
            <h3 className="text-lg font-bold text-surface-900">Community NGO</h3>
            <p className="text-xs text-surface-500 leading-relaxed">
              Recruit passionate student volunteers, verify attendance in real-time, and broadcast events effortlessly.
            </p>
          </div>

          {/* Key Value Points */}
          <div className="space-y-2 pt-3 border-t border-surface-200/70 text-xs text-surface-600">
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Automated volunteer rosters & headcounts</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Dynamic rotating QR codes & fraud prevention</span>
            </div>
            <div className="flex items-center gap-2">
              <Megaphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Direct broadcasts & analytics reporting</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <Button
        type="button"
        onClick={onProceed}
        className={cn(
          'w-full py-3.5 text-sm sm:text-base font-bold shadow-md transition-all',
          selectedRole === 'NGO'
            ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
            : 'bg-brand-600 hover:bg-brand-700 active:bg-brand-800'
        )}
        rightIcon={ArrowRight}
      >
        Continue as {selectedRole === 'Student' ? 'Student Volunteer' : 'NGO Organization'}
      </Button>

      {/* Footer Link to Login */}
      <div className="mt-6 pt-5 border-t border-surface-100 text-center">
        <p className="text-xs text-surface-500">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </Card>
  );
};
