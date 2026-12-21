'use client';

import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { kycAPI } from '@/lib/api';
import { X, Upload, CheckCircle, AlertCircle, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface DocSlot {
  type: 'IDENTITY' | 'ADDRESS' | 'SELFIE';
  label: string;
  description: string;
  accept: string;
}

const DOC_SLOTS: DocSlot[] = [
  {
    type: 'IDENTITY',
    label: "Pièce d'identité",
    description: 'CIN, Passeport ou Permis de conduire (JPG, PNG, PDF)',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
  },
  {
    type: 'ADDRESS',
    label: 'Justificatif de domicile',
    description: 'Facture récente ou relevé bancaire (JPG, PNG, PDF)',
    accept: 'image/jpeg,image/png,image/webp,application/pdf',
  },
  {
    type: 'SELFIE',
    label: 'Selfie avec pièce d\'identité',
    description: 'Photo de vous tenant votre pièce d\'identité (JPG, PNG)',
    accept: 'image/jpeg,image/png,image/webp',
  },
];

interface UploadedDoc {
  type: DocSlot['type'];
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
}

interface Props {
  onClose: () => void;
}

export default function KycModal({ onClose }: Props) {
  const queryClient = useQueryClient();
  const [uploadedDocs, setUploadedDocs] = useState<Partial<Record<DocSlot['type'], UploadedDoc>>>({});
  const [uploadingType, setUploadingType] = useState<DocSlot['type'] | null>(null);
  const fileInputRefs = useRef<Partial<Record<DocSlot['type'], HTMLInputElement | null>>>({});

  const submitMutation = useMutation({
    mutationFn: () => {
      const documents = Object.values(uploadedDocs).map((d) => ({
        type: d!.type,
        url: d!.url,
        fileName: d!.fileName,
        mimeType: d!.mimeType,
        size: d!.size,
      }));
      return kycAPI.submitKyc(documents);
    },
    onSuccess: () => {
      toast.success('Vérification KYC soumise avec succès ! Notre équipe va examiner vos documents.');
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      onClose();
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erreur lors de la soumission KYC');
    },
  });

  const handleFileChange = async (type: DocSlot['type'], file: File | null) => {
    if (!file) return;
    setUploadingType(type);
    try {
      const result = await kycAPI.uploadDocument(file);
      setUploadedDocs((prev) => ({
        ...prev,
        [type]: { type, ...result },
      }));
      toast.success('Document uploadé avec succès');
    } catch (err: any) {
      toast.error(err?.message || "Erreur lors de l'upload");
    } finally {
      setUploadingType(null);
    }
  };

  const allUploaded = DOC_SLOTS.every((s) => uploadedDocs[s.type]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] sm:max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b flex-shrink-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl font-bold truncate">Vérification d'identité (KYC)</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5 sm:mt-1">Uploadez vos documents pour valider votre compte</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0 ml-2">
            <X size={20} />
          </button>
        </div>

        {/* Document slots - scrollable content */}
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 overflow-y-auto flex-1 min-h-0">
          {DOC_SLOTS.map((slot) => {
            const uploaded = uploadedDocs[slot.type];
            const isUploading = uploadingType === slot.type;

            return (
              <div
                key={slot.type}
                className={`border-2 rounded-lg sm:rounded-xl p-3 sm:p-4 transition-colors ${
                  uploaded
                    ? 'border-green-400 bg-green-50'
                    : 'border-dashed border-gray-300 hover:border-primary/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
                    <div className={`mt-0.5 flex-shrink-0 ${uploaded ? 'text-green-500' : 'text-gray-400'}`}>
                      {uploaded ? <CheckCircle size={20} /> : <FileText size={20} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-xs sm:text-sm">{slot.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{slot.description}</p>
                      {uploaded && (
                        <p className="text-xs text-green-600 mt-1 truncate">✓ {uploaded.fileName}</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => fileInputRefs.current[slot.type]?.click()}
                    disabled={isUploading}
                    className={`flex-shrink-0 flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      uploaded
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-primary text-white hover:bg-primary/90'
                    }`}
                  >
                    {isUploading ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Upload size={12} />
                    )}
                    <span className="hidden sm:inline">{isUploading ? 'Upload...' : uploaded ? 'Changer' : 'Choisir'}</span>
                    <span className="sm:hidden">{isUploading ? '...' : uploaded ? '✓' : '📁'}</span>
                  </button>

                  <input
                    ref={(el) => { fileInputRefs.current[slot.type] = el; }}
                    type="file"
                    accept={slot.accept}
                    className="hidden"
                    onChange={(e) => handleFileChange(slot.type, e.target.files?.[0] ?? null)}
                  />
                </div>
              </div>
            );
          })}

          {!allUploaded && (
            <div className="flex items-center gap-2 p-2 sm:p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs sm:text-sm text-amber-700">
              <AlertCircle size={14} className="flex-shrink-0" />
              <span>Veuillez uploader les 3 documents avant de soumettre.</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 sm:gap-3 p-4 sm:p-6 border-t bg-gray-50 rounded-b-2xl flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2 sm:py-2.5 border border-gray-300 rounded-lg text-xs sm:text-sm font-medium hover:bg-gray-100 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={() => submitMutation.mutate()}
            disabled={!allUploaded || submitMutation.isPending}
            className="flex-1 py-2 sm:py-2.5 bg-primary text-white rounded-lg text-xs sm:text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {submitMutation.isPending && <Loader2 size={14} className="animate-spin" />}
            <span className="hidden sm:inline">{submitMutation.isPending ? 'Soumission...' : 'Soumettre ma vérification'}</span>
            <span className="sm:hidden">{submitMutation.isPending ? 'Envoi...' : 'Soumettre'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
