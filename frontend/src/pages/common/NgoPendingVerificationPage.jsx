import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Link } from 'react-router-dom';
import { Clock, ShieldCheck, ArrowLeft, Mail } from 'lucide-react';

export const NgoPendingVerificationPage = () => {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-6 text-center">
      <Card className="max-w-md w-full p-8 space-y-5 border-amber-200 shadow-elevated">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-100 flex items-center justify-center text-amber-600">
          <Clock className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Accreditation Pending
          </h1>
          <p className="text-xs text-surface-500 mt-2">
            <strong>{profile?.organizationName || 'Your Organization'}</strong> is currently in the administrative verification queue.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 text-left space-y-1.5">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="w-4 h-4 text-amber-700" />
            <span>Institutional Review Required</span>
          </div>
          <p className="text-amber-800">
            Publishing public volunteering drives and projecting live 30-second TOTP QR codes requires accredited NGO verification by University & System Administrators.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Link to="/ngo/settings" className="btn-primary w-full inline-flex font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>Upload / View Legal Documents</span>
          </Link>
          <Link to="/ngo/dashboard" className="btn-secondary w-full inline-flex">
            <ArrowLeft className="w-4 h-4" />
            <span>Go to NGO Overview</span>
          </Link>
          <a
            href="mailto:admin@voluntech.org"
            className="btn-secondary w-full inline-flex text-xs"
          >
            <Mail className="w-4 h-4" />
            <span>Inquire Regarding Review Status</span>
          </a>
        </div>
      </Card>
    </div>
  );
};
