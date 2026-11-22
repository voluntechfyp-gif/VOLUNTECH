import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ShieldCheck, FileText, Check, X, Building2, MapPin } from 'lucide-react';

export const AdminNgoVerificationPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          NGO Accreditation & Verification Queue
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Review legal registration certificates and NTN documents before approving NGO publishing access.
        </p>
      </div>

      {/* Review Card Matching "Html → Body-5.png" */}
      <Card className="p-6 space-y-5 border-2 border-surface-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-surface-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 font-bold">
              HH
            </div>
            <div>
              <h3 className="text-base font-bold text-surface-900">Helping Hands Foundation</h3>
              <p className="text-xs text-surface-500 flex items-center gap-2 mt-0.5">
                <span>Registration No: REG-HH-LHR-2026</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-surface-400" />
                  Lahore, Pakistan
                </span>
              </p>
            </div>
          </div>
          <Badge variant="warning" size="md">
            Pending Admin Review
          </Badge>
        </div>

        {/* Dossier */}
        <div className="space-y-2 text-xs">
          <h4 className="font-bold text-surface-700 uppercase tracking-wider text-[11px]">
            Organization Mission
          </h4>
          <p className="text-surface-600 leading-relaxed bg-surface-50 p-3.5 rounded-xl border border-surface-100">
            Dedicated to primary education and vocational skills for underprivileged youth in suburban Lahore.
            Seeking platform accreditation to recruit university engineering students for literacy workshops.
          </p>
        </div>

        {/* Attached Verification Documents */}
        <div className="space-y-2 text-xs">
          <h4 className="font-bold text-surface-700 uppercase tracking-wider text-[11px]">
            Submitted Legal Documents
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-surface-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-brand-600" />
                <span>NGO_Registration_Certificate.pdf</span>
              </div>
              <Button size="sm" variant="ghost" className="text-xs">
                Inspect
              </Button>
            </div>
            <div className="p-3 rounded-xl border border-surface-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-brand-600" />
                <span>Tax_Exemption_NTN_Proof.pdf</span>
              </div>
              <Button size="sm" variant="ghost" className="text-xs">
                Inspect
              </Button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-surface-100 flex justify-end gap-3">
          <Button variant="danger" leftIcon={X} onClick={() => alert('NGO Rejected and email sent.')}>
            Reject Application
          </Button>
          <Button variant="success" leftIcon={Check} onClick={() => alert('NGO Approved and email sent.')}>
            Approve & Grant Event Access
          </Button>
        </div>
      </Card>
    </div>
  );
};
