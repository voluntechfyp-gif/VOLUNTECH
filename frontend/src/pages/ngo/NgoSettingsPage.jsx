import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { FileDropzone } from '../../components/common/FileDropzone';
import { NgoAccreditationBanner } from '../../components/ngo/NgoAccreditationBanner';
import { ngoApi } from '../../api/ngo';
import {
  Building2,
  FileCheck,
  ShieldCheck,
  HelpCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Hash,
} from 'lucide-react';

export const NgoSettingsPage = () => {
  const { profile, updateProfileLocally } = useAuth();

  const [activeTab, setActiveTab] = useState('accreditation'); // 'accreditation' | 'profile'
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadNotification, setUploadNotification] = useState(null);

  const verificationStatus = profile?.verificationStatus || 'Pending';
  const regDocUrl = profile?.regDocUrl || null;

  const handleDocumentUpload = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);
    setUploadNotification(null);

    try {
      const response = await ngoApi.uploadRegistrationDocument(file, (progress) => {
        setUploadProgress(progress);
      });

      const updatedNgo = response?.data?.ngo || response?.ngo;
      const newDocUrl = updatedNgo?.regDocUrl || URL.createObjectURL(file);

      // Update local profile state across entire app
      if (updateProfileLocally) {
        updateProfileLocally({
          ...profile,
          regDocUrl: newDocUrl,
          verificationStatus: 'Pending',
        });
      }

      setUploadNotification({
        type: 'success',
        message: 'Your registration document was uploaded successfully and is now queued for administrative verification.',
      });
    } catch (err) {
      setUploadNotification({
        type: 'error',
        message: err?.message || 'Failed to upload document. Please ensure the file is under 10MB and in PDF, PNG, or JPG format.',
      });
      throw err;
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
          Settings & Accreditation Portal
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 mt-1">
          Manage your organization profile, legal verification credentials, and university accreditation.
        </p>
      </div>

      {/* ── Status Banner (Matches VT-FE-05) ── */}
      <NgoAccreditationBanner
        status={verificationStatus}
        regDocUrl={regDocUrl}
        onReuploadClick={() => {
          setActiveTab('accreditation');
          window.scrollTo({ top: 300, behavior: 'smooth' });
        }}
      />

      {/* ── Navigation Tabs ── */}
      <div className="flex items-center gap-2 border-b border-surface-200">
        <button
          type="button"
          onClick={() => setActiveTab('accreditation')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'accreditation'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-surface-500 hover:text-surface-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Accreditation & Document Upload</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-surface-500 hover:text-surface-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Organization Profile</span>
        </button>
      </div>

      {/* ── Tab 1: Accreditation & Document Upload Portal ── */}
      {activeTab === 'accreditation' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns: Drag and Drop Upload Zone */}
            <div className="lg:col-span-2 space-y-5">
              <Card className="p-6 sm:p-8 bg-white border border-surface-200 rounded-3xl shadow-sm space-y-5">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-surface-900 flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-brand-600" />
                    <span>Upload Registration Document</span>
                  </h2>
                  <p className="text-xs text-surface-500 leading-relaxed">
                    Upload your official government-issued NGO Certificate, NTN Certificate, or Trust Deed to prove legal status.
                  </p>
                </div>

                {/* Upload Notification */}
                {uploadNotification && (
                  <div
                    className={`p-4 rounded-2xl flex items-start gap-3 text-xs animate-in fade-in duration-200 ${
                      uploadNotification.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border border-rose-200 text-rose-800'
                    }`}
                  >
                    {uploadNotification.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{uploadNotification.message}</span>
                  </div>
                )}

                {/* Drag-and-Drop Dropzone Component */}
                <FileDropzone
                  onUpload={handleDocumentUpload}
                  isUploading={isUploading}
                  uploadProgress={uploadProgress}
                  currentDocUrl={regDocUrl}
                />
              </Card>

              {/* Current Document Card (if document exists) */}
              {regDocUrl && (
                <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
                      CURRENT ATTACHED DOCUMENT
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-100 text-surface-600">
                      On Record
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-50 border border-surface-200">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold text-surface-900 truncate">
                          {profile?.organizationName || 'NGO'}_Registration_Doc
                        </p>
                        <p className="text-[11px] text-surface-400">
                          Submitted for University Admin Accreditation
                        </p>
                      </div>
                    </div>

                    <a
                      href={regDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-brand-600 border border-surface-200 hover:bg-surface-50 transition-colors shrink-0"
                    >
                      <span>Preview</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </Card>
              )}
            </div>

            {/* Right 1 Column: Compliance Guidelines & Verification Rules */}
            <div className="space-y-6">
              <Card className="p-6 bg-gradient-to-br from-blue-50/50 via-white to-surface-50 border border-blue-100 rounded-3xl shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-600" />
                  <h3 className="font-extrabold text-sm text-surface-900">
                    Accreditation Guidelines
                  </h3>
                </div>

                <div className="space-y-3 text-xs text-surface-600">
                  <div className="space-y-1">
                    <p className="font-bold text-surface-800">Accepted Document Types:</p>
                    <ul className="list-disc list-inside space-y-1 pl-1 text-surface-600 text-[11px]">
                      <li>Societies Registration Act XXI of 1860</li>
                      <li>Voluntary Social Welfare Agencies Ordinance</li>
                      <li>Trust Act 1882 Registered Deed</li>
                      <li>Section 42 Non-Profit License (SECP)</li>
                      <li>Official FBR NTN Registration Certificate</li>
                    </ul>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-surface-200/60">
                    <p className="font-bold text-surface-800">File Requirements:</p>
                    <p className="text-[11px] text-surface-500">
                      Clear color scan or PDF. Max file size: <strong>10MB</strong>. Must show official seal, registration number, and authority signature.
                    </p>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-surface-200/60">
                    <p className="font-bold text-surface-800">Verification Turnaround:</p>
                    <p className="text-[11px] text-surface-500">
                      Submissions are verified within <strong>24–48 hours</strong> by affiliated University Administrators.
                    </p>
                  </div>
                </div>
              </Card>

              {/* Need Assistance Card */}
              <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-surface-900 font-bold text-xs">
                  <HelpCircle className="w-4 h-4 text-surface-400" />
                  <span>Questions about Accreditation?</span>
                </div>
                <p className="text-[11px] text-surface-500 leading-relaxed">
                  If your organization operates under special charter or international affiliation, reach out to our verification committee.
                </p>
                <a
                  href="mailto:admin@voluntech.org"
                  className="inline-block text-xs font-bold text-brand-600 hover:underline pt-1"
                >
                  Contact Support →
                </a>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 2: Organization Profile Info ── */}
      {activeTab === 'profile' && (
        <Card className="p-6 sm:p-8 bg-white border border-surface-200 rounded-3xl shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-surface-900">Organization Profile Details</h2>
            <p className="text-xs text-surface-500">
              Information displayed to students and university administrators on volunteer opportunity cards.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="Organization Name"
              value={profile?.organizationName || 'Helping Hands Foundation'}
              leftIcon={Building2}
              readOnly
            />

            <Input
              label="Official Registration Number"
              value={profile?.registrationNumber || 'REG-NGO-2024-912'}
              leftIcon={Hash}
              readOnly
            />

            <Input
              label="Official Contact Email"
              value={profile?.contactEmail || 'contact@helpinghands.org'}
              leftIcon={Mail}
              readOnly
            />

            <Input
              label="Headquarters City"
              value={profile?.city || 'Islamabad'}
              leftIcon={MapPin}
              readOnly
            />
          </div>

          <Input
            label="Official Website or Social Profile"
            value={profile?.website || 'https://helpinghands.org'}
            leftIcon={Globe}
            readOnly
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-surface-700">
              Organization Mission & Description
            </label>
            <textarea
              rows={4}
              readOnly
              value={
                profile?.description ||
                'Empowering youth and community welfare through certified volunteer programs and educational drives.'
              }
              className="w-full text-sm bg-surface-50 border border-surface-200 rounded-xl py-2.5 px-3.5 text-surface-700 focus:outline-none cursor-default"
            />
          </div>
        </Card>
      )}
    </div>
  );
};
