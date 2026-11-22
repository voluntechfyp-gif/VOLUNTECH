import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await authApi.forgotPassword(email);
      if (res?.success) {
        setSent(true);
      } else {
        setError(res?.message || 'Could not send reset OTP.');
      }
    } catch (err) {
      setError(err?.message || 'Request failed. Please verify the email address.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-8 shadow-elevated border-surface-200">
      <div className="text-center space-y-2 mb-6">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 mb-2">
          <Mail className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Reset Password
        </h1>
        <p className="text-xs text-surface-500">
          Enter your email to receive a verification OTP code.
        </p>
      </div>

      {sent ? (
        <div className="text-center space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <p className="font-semibold">OTP Code Dispatched</p>
            <p className="text-emerald-600">
              We sent a verification code to <strong>{email}</strong>.
            </p>
          </div>
          <Link
            to={`/reset-password?email=${encodeURIComponent(email)}`}
            className="btn-primary w-full inline-flex"
          >
            Enter Verification Code
          </Link>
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
            placeholder="name@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={Mail}
            required
          />

          <Button
            type="submit"
            className="w-full py-3"
            isLoading={isLoading}
            rightIcon={ArrowRight}
          >
            Send OTP
          </Button>

          <div className="text-center pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-500 hover:text-surface-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </form>
      )}
    </Card>
  );
};
