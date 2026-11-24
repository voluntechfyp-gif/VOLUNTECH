import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import {
  ShieldAlert,
  Mail,
  LogOut,
  HelpCircle,
  FileWarning,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';

export const AccountSuspendedPage = () => {
  const { user, logout } = useAuth();
  const caseId = user?.id ? `CASE-${user.id.slice(-6).toUpperCase()}` : 'CASE-SUSP-9082';

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4 sm:p-6 text-center">
      <Card className="max-w-lg w-full p-8 sm:p-10 space-y-6 border-rose-200 shadow-elevated bg-white rounded-3xl">
        {/* Warning Icon Badge */}
        <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-sm">
          <ShieldAlert className="w-9 h-9" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase tracking-wider">
            Administrative Suspension
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
            Account Suspended
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 max-w-sm mx-auto">
            The account for <strong className="text-surface-800">{user?.email || 'this user'}</strong> has been temporarily suspended by platform administration.
          </p>
        </div>

        {/* Informational Guidance Box */}
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-50 border border-surface-200 text-xs text-surface-600 text-left space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-surface-200/80">
            <span className="font-bold text-surface-800 flex items-center gap-1.5">
              <FileWarning className="w-4 h-4 text-amber-600" />
              <span>Reference Case ID</span>
            </span>
            <span className="font-mono font-bold text-surface-900 bg-white px-2 py-0.5 rounded-md border border-surface-200">
              {caseId}
            </span>
          </div>

          <div className="space-y-1.5 text-[11px] leading-relaxed">
            <p className="font-bold text-surface-700">Common Causes for Account Suspension:</p>
            <ul className="list-disc list-inside space-y-0.5 text-surface-500 pl-1">
              <li>Attendance anti-fraud discrepancy (e.g. repeated QR scans outside geofenced radius)</li>
              <li>Unverified identity or conflicting student/NGO credentials</li>
              <li>Pending resolution of an institutional dispute filed by an event host or university admin</li>
            </ul>
          </div>

          <p className="text-[11px] text-surface-500 pt-1 border-t border-surface-200/60">
            While suspended, your profile, active event RSVPs, hours logging, and transcript generation are temporarily restricted.
          </p>
        </div>

        {/* Action Controls */}
        <div className="space-y-2.5 pt-1">
          <a
            href={`mailto:support@voluntech.org?subject=Account%20Suspension%20Appeal%20(${caseId})&body=Hello%20VolunTech%20Disciplinary%20Committee,%0A%0AMy%20account%20(${encodeURIComponent(
              user?.email || ''
            )})%20has%20been%20suspended%20under%20reference%20${caseId}.%20I%20would%20like%20to%20request%20an%20administrative%20review.`}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
          >
            <Mail className="w-4 h-4" />
            <span>Submit Appeal to Support Desk</span>
          </a>

          <Button
            variant="ghost"
            onClick={logout}
            className="w-full text-xs font-semibold text-rose-600 hover:bg-rose-50"
            leftIcon={LogOut}
          >
            Sign Out of Account
          </Button>
        </div>
      </Card>
    </div>
  );
};
