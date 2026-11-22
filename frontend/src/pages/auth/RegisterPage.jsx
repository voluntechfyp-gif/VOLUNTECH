import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { UserCheck, Building2, ArrowRight, AlertCircle, Mail, Lock, User } from 'lucide-react';
import { cn } from '../../utils/cn';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('Student'); // 'Student' or 'NGO'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    // Student specific
    universityName: '',
    registrationNumber: '',
    department: '',
    city: '',
    // NGO specific
    organizationName: '',
    contactEmail: '',
  });

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    setIsLoading(true);
    try {
      const payload = {
        role,
        name: formData.name,
        email: formData.email,
        password: formData.password,
        city: formData.city,
      };

      if (role === 'Student') {
        payload.universityName = formData.universityName;
        payload.registrationNumber = formData.registrationNumber;
        payload.department = formData.department;
      } else {
        payload.organizationName = formData.organizationName;
        payload.registrationNumber = formData.registrationNumber;
        payload.contactEmail = formData.contactEmail || formData.email;
      }

      const res = await register(payload);
      if (res?.success) {
        if (role === 'Student') navigate('/student/dashboard');
        else navigate('/ngo/dashboard');
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err) {
      setError(err?.message || 'Registration failed. Please check your information.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-lg p-8 shadow-elevated border-surface-200">
      <div className="text-center space-y-2 mb-6">
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Create Your Account
        </h1>
        <p className="text-xs text-surface-500">
          Join VOLUNTECH to empower communities through verified impact.
        </p>
      </div>

      {/* Role Selector Matching "Add NGO and University Buttons.png" */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          type="button"
          onClick={() => setRole('Student')}
          className={cn(
            'flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all text-center',
            role === 'Student'
              ? 'border-brand-600 bg-brand-50/50 text-brand-700 shadow-sm'
              : 'border-surface-200 hover:border-surface-300 text-surface-600'
          )}
        >
          <UserCheck className="w-5 h-5 mb-1.5 text-brand-600" />
          <span className="font-bold text-xs">Student Volunteer</span>
          <span className="text-[10px] text-surface-400">Track & verify hours</span>
        </button>

        <button
          type="button"
          onClick={() => setRole('NGO')}
          className={cn(
            'flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all text-center',
            role === 'NGO'
              ? 'border-brand-600 bg-brand-50/50 text-brand-700 shadow-sm'
              : 'border-surface-200 hover:border-surface-300 text-surface-600'
          )}
        >
          <Building2 className="w-5 h-5 mb-1.5 text-brand-600" />
          <span className="font-bold text-xs">NGO Organization</span>
          <span className="text-[10px] text-surface-400">Post & host events</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label="Full Name"
          name="name"
          placeholder="e.g. Zainab Ahmed"
          value={formData.name}
          onChange={handleChange}
          leftIcon={User}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="name@example.com"
            value={formData.email}
            onChange={handleChange}
            leftIcon={Mail}
            required
          />

          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Min 6 characters"
            value={formData.password}
            onChange={handleChange}
            leftIcon={Lock}
            required
          />
        </div>

        {/* Conditional Student Fields */}
        {role === 'Student' && (
          <>
            <Input
              label="University Name"
              name="universityName"
              placeholder="e.g. NUST / UAF / FAST"
              value={formData.universityName}
              onChange={handleChange}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Roll / Registration No."
                name="registrationNumber"
                placeholder="e.g. NUST-CS-2023-089"
                value={formData.registrationNumber}
                onChange={handleChange}
                required
              />
              <Input
                label="Department"
                name="department"
                placeholder="e.g. Computer Science"
                value={formData.department}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              label="City"
              name="city"
              placeholder="e.g. Islamabad, Lahore, Faisalabad"
              value={formData.city}
              onChange={handleChange}
              required
            />
          </>
        )}

        {/* Conditional NGO Fields */}
        {role === 'NGO' && (
          <>
            <Input
              label="Organization Name"
              name="organizationName"
              placeholder="e.g. Helping Hands Foundation"
              value={formData.organizationName}
              onChange={handleChange}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Official NGO Reg. Number"
                name="registrationNumber"
                placeholder="e.g. REG-NGO-2026"
                value={formData.registrationNumber}
                onChange={handleChange}
                required
              />
              <Input
                label="City Headquartered"
                name="city"
                placeholder="e.g. Lahore, Karachi"
                value={formData.city}
                onChange={handleChange}
                required
              />
            </div>
          </>
        )}

        <Button
          type="submit"
          className="w-full py-3 mt-4"
          isLoading={isLoading}
          rightIcon={ArrowRight}
        >
          Create Account
        </Button>
      </form>

      <div className="mt-6 text-center text-xs text-surface-500">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-brand-600 hover:underline">
          Sign In
        </Link>
      </div>
    </Card>
  );
};
