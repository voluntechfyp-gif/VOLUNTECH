import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { RolePicker, StudentRegisterForm, NgoRegisterForm } from '../../components/auth';

/**
 * RegisterPage Orchestrator
 * Seamlessly manages Role Selection and Role-Specific Sign-Up Flows
 */
export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [prefillName] = useState(() => location.state?.prefillName || '');
  const [prefillEmail] = useState(() => location.state?.prefillEmail || '');
  const [fromGoogle] = useState(() => Boolean(location.state?.fromGoogle));

  // Determine initial role from URL query param (?role=student or ?role=ngo)
  const initialRoleParam = searchParams.get('role')?.toLowerCase();
  const initialRole =
    initialRoleParam === 'ngo' ? 'NGO' : initialRoleParam === 'student' ? 'Student' : 'Student';
  const initialMode = initialRoleParam ? 'form' : 'picker';

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [viewMode, setViewMode] = useState(initialMode); // 'picker' | 'form'
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Synchronize role state if URL parameter changes
  useEffect(() => {
    const roleParam = searchParams.get('role')?.toLowerCase();
    if (roleParam === 'ngo') {
      setSelectedRole('NGO');
      setViewMode('form');
    } else if (roleParam === 'student') {
      setSelectedRole('Student');
      setViewMode('form');
    }
  }, [searchParams]);

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setApiError('');
  };

  const handleProceedToForm = () => {
    setViewMode('form');
    setSearchParams({ role: selectedRole.toLowerCase() });
    setApiError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToRoles = () => {
    setViewMode('picker');
    setSearchParams({});
    setApiError('');
  };

  const handleRegisterSubmit = async (payload) => {
    setIsLoading(true);
    setApiError('');

    try {
      const res = await register(payload);

      if (res?.success) {
        navigate('/login', {
          replace: true,
          state: {
            registeredEmail: payload.email,
            registeredMessage: 'Account created successfully! Please sign in to continue.',
          },
        });
      } else {
        const errorMsg =
          res?.message || 'Registration failed. Please check the provided details.';
        setApiError(errorMsg);
      }
    } catch (err) {
      const errorMsg =
        err?.message || 'Registration request could not be completed. Please try again.';
      setApiError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  if (viewMode === 'picker') {
    return (
      <RolePicker
        selectedRole={selectedRole}
        onSelectRole={handleSelectRole}
        onProceed={handleProceedToForm}
      />
    );
  }

  if (selectedRole === 'NGO') {
    return (
      <NgoRegisterForm
        onSubmit={handleRegisterSubmit}
        onBackToRoles={handleBackToRoles}
        isLoading={isLoading}
        apiError={apiError}
        initialName={prefillName}
        initialEmail={prefillEmail}
        fromGoogle={fromGoogle}
      />
    );
  }

  return (
    <StudentRegisterForm
      onSubmit={handleRegisterSubmit}
      onBackToRoles={handleBackToRoles}
      isLoading={isLoading}
      apiError={apiError}
      initialName={prefillName}
      initialEmail={prefillEmail}
      fromGoogle={fromGoogle}
    />
  );
};
