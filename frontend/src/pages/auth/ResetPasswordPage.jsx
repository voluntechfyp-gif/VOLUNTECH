import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Lock, KeyRound, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await authApi.resetPassword(email, otp, newPassword);
      if (res?.success) {
        setSuccess(true);
        setTimeout(() => navigate('/login'), 2500);
      } else {
        setError(res?.message || 'Password reset failed.');
      }
    } catch (err) {
      setError(err?.message || 'Invalid or expired OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-8 shadow-elevated border-surface-200">
      <div className="text-center space-y-2 mb-6">
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Enter New Password
        </h1>
        <p className="text-xs text-surface-500">
          Enter the OTP code sent to your email and create a new secure password.
        </p>
      </div>

      {success ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs text-emerald-800 space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <p className="font-bold text-sm">Password Updated Successfully!</p>
          <p className="text-emerald-600">Redirecting to login in a moment...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="6-Digit OTP Code"
            type="text"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            leftIcon={KeyRound}
            required
          />

          <Input
            label="New Password"
            type="password"
            placeholder="Min 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            leftIcon={Lock}
            required
          />

          <Button
            type="submit"
            className="w-full py-3 mt-2"
            isLoading={isLoading}
            rightIcon={ArrowRight}
          >
            Update Password
          </Button>

          <div className="text-center pt-2">
            <Link to="/login" className="text-xs font-semibold text-brand-600 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </Card>
  );
};
