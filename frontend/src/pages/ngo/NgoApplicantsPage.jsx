import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Check, X, Sparkles, Building2, Download } from 'lucide-react';

export const NgoApplicantsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
            Manage Event Applicants
          </h1>
          <p className="text-xs text-surface-500 mt-1">
            Review volunteer applications and manage atomic capacity slots.
          </p>
        </div>
        <Button variant="secondary" leftIcon={Download}>
          Export Applicants CSV
        </Button>
      </div>

      {/* Applicant Card Matching "Manage Event Applications.png" */}
      <Card className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-base">
            AH
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-surface-900">Ahmed Hassan</h3>
              <Badge variant="primary">95% AI Match</Badge>
            </div>
            <p className="text-xs text-surface-500">
              Univ. of Agriculture Faisalabad • Software Engineering
            </p>
            <p className="text-xs text-brand-700 font-semibold">
              Matched Skills: Programming, Leadership, Mentoring
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Button variant="success" size="sm" leftIcon={Check} onClick={() => alert('Applicant Accepted')}>
            Accept
          </Button>
          <Button variant="danger" size="sm" leftIcon={X} onClick={() => alert('Applicant Rejected')}>
            Reject
          </Button>
        </div>
      </Card>
    </div>
  );
};
