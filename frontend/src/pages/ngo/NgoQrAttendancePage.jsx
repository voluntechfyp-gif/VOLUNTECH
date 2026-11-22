import React, { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { QrCode, Radio, Clock, ShieldAlert, CheckCircle2, UserCheck } from 'lucide-react';

export const NgoQrAttendancePage = () => {
  const [timeLeft, setTimeLeft] = useState(25);
  const [mode, setMode] = useState('check-in'); // 'check-in' or 'check-out'

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 30 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          QR Attendance Station (Live Projector)
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Dynamic 30-second rotating TOTP QR code with GPS geofence and anti-spoofing enforcement.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* QR Projector Card Matching "Html → Body.png" */}
        <Card className="md:col-span-2 p-8 text-center space-y-5 border-2 border-brand-100">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-xl bg-surface-100 p-1 border border-surface-200 text-xs font-bold">
            <button
              onClick={() => setMode('check-in')}
              className={`px-4 py-1.5 rounded-lg transition-all ${
                mode === 'check-in' ? 'bg-brand-600 text-white shadow-sm' : 'text-surface-600'
              }`}
            >
              Check-In Mode
            </button>
            <button
              onClick={() => setMode('check-out')}
              className={`px-4 py-1.5 rounded-lg transition-all ${
                mode === 'check-out' ? 'bg-brand-600 text-white shadow-sm' : 'text-surface-600'
              }`}
            >
              Check-Out Mode
            </button>
          </div>

          {/* Big QR Placeholder */}
          <div className="w-64 h-64 mx-auto bg-white border-4 border-surface-900 rounded-3xl p-6 flex flex-col items-center justify-center shadow-elevated">
            <QrCode className="w-48 h-48 text-surface-900" />
          </div>

          <div className="space-y-2">
            <Badge variant="primary" size="lg" dot>
              REFRESHING IN {timeLeft}s • DYNAMIC TOTP
            </Badge>
            <p className="text-xs text-surface-400 font-medium">
              📍 50m Geofence Active (Accuracy ≤ 20m required)
            </p>
          </div>
        </Card>

        {/* Live Socket.io Attendance Feed */}
        <div className="space-y-4">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-400">
                Live Broadcast
              </span>
              <Badge variant="success" dot>
                Socket.io Connected
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center pt-2">
              <div className="p-3 rounded-xl bg-surface-50">
                <p className="text-2xl font-black text-surface-900">42</p>
                <p className="text-[10px] uppercase font-bold text-surface-400">Checked In</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-50">
                <p className="text-2xl font-black text-surface-900">18</p>
                <p className="text-[10px] uppercase font-bold text-surface-400">Checked Out</p>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              Manual Attendance Override
            </h3>
            <p className="text-xs text-surface-500">
              Manually mark attendance if student mobile device died or experienced GPS glitch.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => alert('Manual override prompt')}
            >
              Open Override Tool
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
