import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { OtpInput } from '../../components/auth/OtpInput';
import { PasswordStrengthMeter } from '../../components/auth/PasswordStrengthMeter';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  KeyRound,
} from 'lucide-react';

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialEmail = searchParams.get('email') || '';
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Countdown timer for Resend OTP
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending || !email.trim()) return;
    setError('');
    setIsResending(true);

    try {
      const res = await authApi.forgotPassword(email.trim().toLowerCase());
      if (res?.success) {
        setResendCooldown(60);
      } else {
        setError(res?.message || 'Could not resend verification code.');
      }
    } catch (err) {
      setError(err?.message || 'Resend request failed. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Email address is required.');
      return;
    }

    if (otp.length < 6) {
      setError('Please enter the complete 6-digit OTP code.');
      return;
    }

    if (!newPassword) {
      setError('Please provide a new password.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter confirm password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.resetPassword(cleanEmail, otp, newPassword);
      if (res?.success) {
        setSuccess(true);
      } else {
        setError(res?.message || 'Password reset failed.');
      }
    } catch (err) {
      setError(err?.message || 'Invalid or expired OTP code. Please request a new one.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <Card className="w-full p-8 sm:p-10 shadow-elevated border-surface-200 bg-white rounded-3xl">
        {/* Top Header */}
        <div className="text-center space-y-3 mb-6">
          <div className="w-12 h-12 mx-auto rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs border border-indigo-100">
            <Lock className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Create New Password
            </h1>
            <p className="text-xs sm:text-sm text-surface-500">
              Enter the 6-digit code sent to your email to verify and reset.
            </p>
          </div>

          {email && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-100 text-surface-700 text-xs font-semibold">
              <span className="truncate max-w-[200px]">{email}</span>
              <Link
                to="/forgot-password"
                className="text-brand-600 hover:underline font-bold text-[11px]"
              >
                Change
              </Link>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          /* Success Screen */
          <div className="space-y-5 text-center animate-in fade-in duration-200">
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="font-extrabold text-base text-emerald-950">Password Updated Successfully!</h3>
              <p className="text-emerald-700">
                Your account password has been changed. You can now log in with your new credentials.
              </p>
            </div>

            <Button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-3.5 font-bold shadow-md bg-brand-600 hover:bg-brand-700 text-white rounded-xl"
              rightIcon={ArrowRight}
            >
              Sign In to Your Account
            </Button>
          </div>
        ) : (
          /* Reset Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* If email wasn't passed in URL, allow entering it */}
            {!initialEmail && (
              <Input
                label="Registered Email"
                type="email"
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            )}

            {/* 6-Digit OTP Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-surface-700">
                <span>Enter 6-Digit Verification Code</span>
                {resendCooldown > 0 ? (
                  <span className="text-[11px] text-surface-400 font-normal">
                    Resend in {resendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isResending}
                    className="text-[11px] font-bold text-brand-600 hover:underline inline-flex items-center gap-1"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Resend OTP</span>
                  </button>
                )}
              </div>

              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={isLoading}
              />
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <Input
                label="New Password (min 8 characters)"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={Lock}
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
              <PasswordStrengthMeter password={newPassword} showRules={false} />
            </div>

            {/* Confirm New Password */}
            <Input
              label="Confirm New Password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leftIcon={Lock}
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

            <Button
              type="submit"
              className="w-full py-3.5 text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md text-white rounded-xl"
              isLoading={isLoading}
              rightIcon={ArrowRight}
            >
              Update Password
            </Button>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-500 hover:text-brand-600 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Cancel & Back to Sign In</span>
              </Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};
