import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ShieldBan, Mail, LogOut } from 'lucide-react';

export const AccountSuspendedPage = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-6 text-center">
      <Card className="max-w-md w-full p-8 space-y-5 border-rose-200 shadow-elevated">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-100 flex items-center justify-center text-rose-600">
          <ShieldBan className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Account Suspended
          </h1>
          <p className="text-xs text-surface-500 mt-2">
            The account belonging to <strong>{user?.email}</strong> has been temporarily suspended
            due to institutional administrative policy.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-surface-50 border border-surface-200 text-xs text-surface-600 text-left space-y-1.5">
          <p className="font-bold text-surface-800">What does this mean?</p>
          <p>
            Your access to event RSVPs, hours verification, and platform tools has been halted. To appeal
            this decision or request review, contact your campus Directorate of Student Affairs or the VOLUNTECH support desk.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <a
            href="mailto:support@voluntech.org?subject=Account%20Suspension%20Appeal"
            className="btn-primary w-full inline-flex"
          >
            <Mail className="w-4 h-4" />
            <span>Contact Support Desk</span>
          </a>
          <Button variant="ghost" onClick={logout} className="w-full text-xs">
            <LogOut className="w-4 h-4" />
            <span>Sign Out of Account</span>
          </Button>
        </div>
      </Card>
    </div>
  );
};
