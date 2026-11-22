import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import { PlusCircle, Users, QrCode, ArrowRight } from 'lucide-react';

export const NgoEventsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Manage Event Initiatives
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Oversee active volunteering programs, applicant quotas, and live sessions.
          </p>
        </div>
        <Link to="/ngo/create-event" className="btn-primary">
          <PlusCircle className="w-4 h-4" />
          <span>Create New Event</span>
        </Link>
      </div>

      {/* Events Table / Cards Matching "Events-1.png" */}
      <div className="space-y-3">
        <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="success">Active / Published</Badge>
              <span className="text-xs text-surface-400">Oct 12, 2026 • Tech Hub</span>
            </div>
            <h3 className="text-base font-bold text-surface-900">Community Coding Bootcamp 2026</h3>
            <div className="flex items-center gap-4 text-xs text-surface-500">
              <span>Capacity: <strong>34 / 50 Filled</strong></span>
              <span>Awarded: <strong>6.0 Hours</strong></span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/ngo/applicants" className="btn-secondary text-xs">
              <Users className="w-3.5 h-3.5" />
              <span>Applicants (12 Pending)</span>
            </Link>
            <Link to="/ngo/attendance" className="btn-primary text-xs">
              <QrCode className="w-3.5 h-3.5" />
              <span>Launch QR Station</span>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
