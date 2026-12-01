import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { validateUploadFile, formatBytes, ALLOWED_DOC_EXTENSIONS } from '../../utils/uploadValidation';
import { cn } from '../../utils/cn';

export const FileDropzone = ({
  onUpload,
  isUploading = false,
  uploadProgress = 0,
  currentDocUrl = null,
  disabled = false,
}) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragOver(true);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const processFile = (file) => {
    setValidationError('');
    setUploadSuccess(false);

    if (!file) return;

    const validation = validateUploadFile(file);
    if (!validation.valid) {
      setValidationError(validation.error);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (disabled || isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setValidationError('');
    setUploadSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTriggerUpload = async () => {
    if (!selectedFile || isUploading) return;
    setValidationError('');

    try {
      await onUpload(selectedFile);
      setUploadSuccess(true);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setValidationError(err?.message || 'Upload failed. Please try again.');
    }
  };

  const isPdf = selectedFile?.name?.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-4">
      {/* Hidden Native File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_DOC_EXTENSIONS.join(',')}
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {/* Dropzone Container */}
      {!selectedFile ? (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          className={cn(
            'relative border-2 border-dashed rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all duration-200 select-none group',
            isDragOver
              ? 'border-brand-500 bg-brand-50/60 scale-[1.01] shadow-md ring-4 ring-brand-500/10'
              : 'border-surface-300 hover:border-brand-400 hover:bg-surface-50/80 bg-surface-50/30',
            disabled && 'opacity-60 cursor-not-allowed hover:border-surface-300 hover:bg-surface-50/30'
          )}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            <div
              className={cn(
                'w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-200 shadow-sm',
                isDragOver
                  ? 'bg-brand-600 text-white scale-110'
                  : 'bg-white text-brand-600 border border-surface-200 group-hover:bg-brand-50 group-hover:scale-105'
              )}
            >
              <UploadCloud className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <p className="text-sm sm:text-base font-bold text-surface-900">
                <span className="text-brand-600 hover:underline">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-surface-500">
                Official NGO Registration Certificate, Societies Act, or NTN Document
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] font-semibold text-surface-400">
              <span className="px-2 py-0.5 rounded-md bg-white border border-surface-200 text-surface-600">
                PDF
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-surface-200 text-surface-600">
                PNG
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-surface-200 text-surface-600">
                JPG
              </span>
              <span>• Max 10MB</span>
            </div>
          </div>
        </div>
      ) : (
        /* Selected File Card */
        <div className="p-5 rounded-2xl border-2 border-brand-200 bg-brand-50/30 space-y-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5 overflow-hidden">
              <div
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm',
                  isPdf ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'
                )}
              >
                {isPdf ? <FileText className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
              </div>

              <div className="overflow-hidden">
                <p className="text-sm font-bold text-surface-900 truncate">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-surface-500">
                  {formatBytes(selectedFile.size)} • Ready for upload
                </p>
              </div>
            </div>

            {!isUploading && (
              <button
                type="button"
                onClick={handleRemoveFile}
                className="p-1.5 rounded-lg text-surface-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Remove file"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Progress Bar (during upload) */}
          {isUploading && (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-semibold text-brand-700">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading document to secure storage...</span>
                </span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-surface-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-brand-600 h-2 rounded-full transition-all duration-200 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit Action */}
          {!isUploading && (
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRemoveFile}
              >
                Choose Another File
              </Button>

              <Button
                size="sm"
                onClick={handleTriggerUpload}
                rightIcon={ArrowRight}
                className="font-bold shadow-sm"
              >
                Submit for Verification
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Validation or Upload Error Alert */}
      {validationError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <div className="flex-1 flex items-center justify-between">
            <span>{validationError}</span>
            <button
              type="button"
              onClick={() => setValidationError('')}
              className="text-rose-400 hover:text-rose-700 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Upload Success Feedback */}
      {uploadSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-800 animate-in fade-in duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>
            Document uploaded successfully! It has been submitted to the administrative verification queue.
          </span>
        </div>
      )}
    </div>
  );
};
