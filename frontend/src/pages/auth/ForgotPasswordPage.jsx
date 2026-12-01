import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please provide your registered email address.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.forgotPassword(cleanEmail);
      if (res?.success) {
        setOtpSent(true);
      } else {
        setError(res?.message || 'Could not send verification code.');
      }
    } catch (err) {
      setError(err?.message || 'Request could not be completed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProceedToOtp = () => {
    navigate(`/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* ── Left Ambient Brand Card (Matches UI/Html → Body-12.png) ── */}
      <div className="hidden md:flex md:col-span-5 p-8 rounded-3xl bg-gradient-to-br from-brand-600 via-indigo-600 to-purple-700 text-white shadow-xl flex-col justify-between min-h-[440px]">
        <div className="space-y-6">
          {/* Logo */}
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-sm border border-white/20">
            <svg
              className="w-7 h-7 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="5" r="1.5" fill="currentColor" />
              <path d="M5 8.5L12 20L19 8.5" />
            </svg>
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-extrabold tracking-tight">VolunTech</h2>
            <p className="text-xs text-white/80 leading-relaxed">
              Empowering communities through intelligent, verified impact. Securely access your account to continue making a difference.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 space-y-2 text-xs text-white/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>Time-limited 6-digit OTP security</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>Zero account enumeration protection</span>
          </div>
        </div>
      </div>

      {/* ── Right Form Card (Matches UI/Html → Body-12.png) ── */}
      <Card className="md:col-span-7 p-8 sm:p-10 shadow-elevated border-surface-200 bg-white rounded-3xl">
        {/* Top Key Icon */}
        <div className="text-center space-y-3 mb-6">
          <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs border border-blue-100">
            <KeyRound className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Reset Password
            </h1>
            <p className="text-xs sm:text-sm text-surface-500">
              Enter your email to receive a verification code.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {otpSent ? (
          /* Success notification & Next Step */
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-extrabold text-sm text-emerald-950">Verification Code Dispatched</p>
              <p className="text-emerald-700 text-xs">
                If an account exists for <strong className="text-emerald-950">{email}</strong>, a 6-digit One-Time Password has been sent (expires in 15 mins).
              </p>
            </div>

            <Button
              type="button"
              onClick={handleProceedToOtp}
              className="w-full py-3.5 text-sm font-bold bg-brand-600 hover:bg-brand-700 shadow-md text-white rounded-xl"
              rightIcon={ArrowRight}
            >
              Enter 6-Digit OTP Code
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="text-xs font-semibold text-surface-500 hover:text-surface-800"
              >
                Entered wrong email? Try again
              </button>
            </div>
          </div>
        ) : (
          /* Email Input Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email Address"
              type="email"
              placeholder="name@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={Mail}
              required
              autoFocus
            />

            <Button
              type="submit"
              className="w-full py-3.5 text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md text-white rounded-xl"
              isLoading={isLoading}
              rightIcon={ArrowRight}
            >
              Send OTP
            </Button>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-500 hover:text-brand-600 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};
