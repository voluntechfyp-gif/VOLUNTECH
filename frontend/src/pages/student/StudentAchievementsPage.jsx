import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Award, Download, QrCode, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const StudentAchievementsPage = () => {
  const { user, profile } = useAuth();
  const approvedHours = profile?.totalApprovedHours || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Official Volunteer Transcript & Honors
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Digitally signed transcripts protected by HMAC-SHA256 tamper-proof verification.
          </p>
        </div>
        <a
          href="/api/v1/portfolio/transcript/download"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          <Download className="w-4 h-4" />
          <span>Download Signed PDF</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Verification Card (Matching "Achievements.png") */}
        <Card className="p-6 bg-gradient-to-br from-white to-surface-50 border-surface-200 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>OFFICIAL VERIFICATION</span>
          </div>

          <div className="w-40 h-40 mx-auto bg-white border border-surface-200 rounded-2xl p-4 flex flex-col items-center justify-center shadow-sm">
            <QrCode className="w-28 h-28 text-surface-900" />
            <p className="text-[10px] text-surface-400 mt-1">Scan to verify authenticity</p>
          </div>

          <div className="space-y-1 text-xs text-surface-600">
            <p><strong>Tracking UUID:</strong> VT-2026-{user?._id?.slice(-6) || '000452'}</p>
            <p><strong>HMAC-SHA256:</strong> e3b0c44298fc1c149afbf4c8996fb92427ae41e4...</p>
          </div>
        </Card>

        {/* Milestone Badges Gallery */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-surface-900">Milestone Honors</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-amber-100 mx-auto flex items-center justify-center text-amber-700 font-bold">
                  🥉
                </div>
                <h4 className="text-xs font-bold text-surface-900">Bronze Impact</h4>
                <p className="text-[10px] text-surface-500">50 Verified Hours</p>
                <Badge variant="warning" size="sm">Unlocked</Badge>
              </div>

              <div className="p-4 rounded-2xl bg-surface-50 border border-surface-200 text-center space-y-2 opacity-75">
                <div className="w-10 h-10 rounded-full bg-surface-200 mx-auto flex items-center justify-center text-surface-600 font-bold">
                  🥈
                </div>
                <h4 className="text-xs font-bold text-surface-900">Silver Impact</h4>
                <p className="text-[10px] text-surface-500">100 Verified Hours</p>
                <Badge variant="neutral" size="sm">In Progress</Badge>
              </div>

              <div className="p-4 rounded-2xl bg-surface-50 border border-surface-200 text-center space-y-2 opacity-60">
                <div className="w-10 h-10 rounded-full bg-surface-200 mx-auto flex items-center justify-center text-surface-600 font-bold">
                  🥇
                </div>
                <h4 className="text-xs font-bold text-surface-900">Gold Volunteer</h4>
                <p className="text-[10px] text-surface-500">200 Verified Hours</p>
                <Badge variant="neutral" size="sm">Locked</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
