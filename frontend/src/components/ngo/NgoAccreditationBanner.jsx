import React from 'react';
import {
  ShieldCheck,
  Clock,
  AlertCircle,
  FileCheck2,
  ExternalLink,
  UploadCloud,
} from 'lucide-react';
import { cn } from '../../utils/cn';

export const NgoAccreditationBanner = ({
  status = 'Pending',
  regDocUrl = null,
  onReuploadClick,
}) => {
  const normalizedStatus = status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : 'Pending';
  const hasDocument = Boolean(regDocUrl);

  if (normalizedStatus === 'Approved') {
    return (
      <div className="p-5 rounded-3xl bg-emerald-50/90 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-emerald-950">
                Verified NGO Partner
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-200 text-emerald-800">
                Accredited
              </span>
            </div>
            <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
              Your organization is verified by university administrators. You can publish public volunteering drives and launch live QR attendance stations.
            </p>
          </div>
        </div>

        {regDocUrl && (
          <a
            href={regDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-100/60 shadow-xs transition-colors shrink-0"
          >
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            <span>View Accredited Certificate</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
          </a>
        )}
      </div>
    );
  }

  if (normalizedStatus === 'Rejected') {
    return (
      <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-rose-950">
                Accreditation Review: Action Required
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-200 text-rose-800">
                Rejected
              </span>
            </div>
            <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
              Your previous registration document could not be validated. Please upload a clear official government registration certificate or NTN document below.
            </p>
          </div>
        </div>

        {onReuploadClick && (
          <button
            type="button"
            onClick={onReuploadClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors shrink-0"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Re-upload Document</span>
          </button>
        )}
      </div>
    );
  }

  // Pending State
  if (hasDocument) {
    return (
      <div className="p-5 rounded-3xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-amber-950">
                Accreditation Review in Progress
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-200 text-amber-800">
                Under Review
              </span>
            </div>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
              Your official document is currently queued for institutional administrative review. Estimated review time is 24–48 hours.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={regDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-amber-900 border border-amber-300 hover:bg-amber-100/60 shadow-xs transition-colors"
          >
            <FileCheck2 className="w-4 h-4 text-amber-600" />
            <span>View Uploaded File</span>
            <ExternalLink className="w-3.5 h-3.5 text-amber-500" />
          </a>
        </div>
      </div>
    );
  }

  // Pending State without any document uploaded yet
  return (
    <div className="p-5 rounded-3xl bg-blue-50/90 border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
          <UploadCloud className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-sm sm:text-base text-blue-950">
              Registration Document Required
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-200 text-blue-800">
              Action Needed
            </span>
          </div>
          <p className="text-xs text-blue-700 mt-0.5 leading-relaxed">
            Please submit your official NGO registration certificate (e.g. Societies Act, Trust Deed, or NTN) below to initiate administrative accreditation.
          </p>
        </div>
      </div>
    </div>
  );
};
