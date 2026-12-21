'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  CheckCircle,
  Upload,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { projectsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { ProjectScore, ScoringInput } from '@/types';
import FinancialForm from '@/components/forms/FinancialForm';

// Validation Schemas
const step1Schema = z.object({
  title: z.string().min(5, 'Le titre doit avoir au moins 5 caractères'),
  description: z.string().min(50, 'La description doit avoir au moins 50 caractères'),
  category: z.enum(['TECH', 'IMMOBILIER', 'ENERGIE', 'AGRICULTURE', 'COMMERCE', 'SANTE']),
  riskLevel: z.enum(['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH']),
});

const step2Schema = z.object({
  fundingTarget: z.coerce.number().min(10000, 'L\'objectif minimum est 10 000 TND').max(999999999999.99, 'Le montant est trop eleve'),
  interestRate: z.coerce.number().min(0, 'Le taux doit être supérieur ou égal à 0').max(100, 'Le taux doit être inférieur ou égal à 100'),
  durationMonths: z.coerce.number().min(1, 'La durée doit être au minimum 1 mois').max(120, 'La durée doit être au maximum 120 mois'),
  entityType: z.enum(['PERSONNE_PHYSIQUE', 'PERSONNE_MORALE']).default('PERSONNE_MORALE'),
  ca_n_1: z.coerce.number().positive('Le CA N-1 doit etre superieur a 0'),
  ca_dernier_trimestre: z.coerce.number().nonnegative('Le CA du dernier trimestre doit etre positif ou nul'),
  dettes_contractees: z.coerce.number().nonnegative('Les dettes contractees doivent etre positives ou nulles'),
  fonds_propres_totaux: z.coerce.number().nonnegative('Les fonds propres doivent etre positifs ou nuls'),
  marge_brute: z.coerce.number(),
  marge_nette: z.coerce.number(),
  compte_client: z.coerce.number().nonnegative(),
  stocks: z.coerce.number().nonnegative(),
  dettes_fournisseurs: z.coerce.number().nonnegative(),
  immobilisations_nettes: z.coerce.number().nonnegative(),
  resultat_net: z.coerce.number(),
  nb_salaries: z.coerce.number().int().nonnegative(),
  frais_personnel: z.coerce.number().nonnegative(),
  total_bilan: z.coerce.number().nonnegative(),
  tresorerie_nette: z.coerce.number().nonnegative(),
  dettes_financieres: z.coerce.number().nonnegative(),
  isSpecial: z.boolean().default(false),
  minRate: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : value),
    z.coerce.number().positive('Le taux minimum doit etre superieur a 0').max(999.99, 'Le taux minimum est trop eleve').optional()
  ),
  maxRate: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : value),
    z.coerce.number().positive('Le taux maximum doit etre superieur a 0').max(999.99, 'Le taux maximum est trop eleve').optional()
  ),
}).superRefine((data, ctx) => {
  if (data.isSpecial) {
    if (typeof data.minRate !== 'number') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minRate'],
        message: 'Le taux minimum est requis pour un projet special',
      });
    }
    if (typeof data.maxRate !== 'number') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxRate'],
        message: 'Le taux maximum est requis pour un projet special',
      });
    }
    if (typeof data.minRate === 'number' && typeof data.maxRate === 'number' && data.minRate > data.maxRate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minRate'],
        message: 'Le taux minimum ne peut pas depasser le taux maximum',
      });
    }
  }

});

const step3Schema = z.object({
  producerName: z.string().min(2, 'Le nom est requis'),
  producerEmail: z.string().email(),
  producerPhone: z.string().min(10, 'Un numéro de téléphone valide est requis'),
  businessName: z.string().min(2, 'Le nom de l\'entreprise est requis'),
  registrationNumber: z.string().min(5, 'Le numéro d\'enregistrement est requis'),
  documents: z.array(z.object({
    type: z.enum(['BUSINESS_PLAN', 'LICENSES', 'FINANCIALS', 'OTHER']),
    url: z.string().min(1),
    fileName: z.string().min(1),
    mimeType: z.string().min(1),
    size: z.number().positive(),
  })).optional(),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;
type Step3Data = z.infer<typeof step3Schema>;

type ProjectCreationDocumentType = 'BUSINESS_PLAN' | 'LICENSES' | 'FINANCIALS' | 'OTHER';

type UploadedProjectDocument = {
  type: ProjectCreationDocumentType;
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
};

const requiredProjectDocuments: Array<{ type: ProjectCreationDocumentType; label: string; hint: string }> = [
  { type: 'BUSINESS_PLAN', label: 'Business plan (obligatoire)', hint: 'PDF recommande' },
  { type: 'LICENSES', label: 'Registre de commerce / licence', hint: 'PDF ou image' },
  { type: 'FINANCIALS', label: 'Document fiscal', hint: 'Ex: patente ou attestation fiscale' },
  { type: 'OTHER', label: 'Piece d\'identite du representant', hint: 'CIN/passeport (PDF ou image)' },
];

type CurrentStep = 1 | 2 | 3 | 4;

export default function SubmitProjectPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState<CurrentStep>(1);
  const [formData, setFormData] = useState({
    step1: {} as Partial<Step1Data>,
    step2: {} as Partial<Step2Data>,
    step3: {} as Partial<Step3Data>,
  });
  const [projectImageFile, setProjectImageFile] = useState<File | null>(null);
  const [projectImagePreview, setProjectImagePreview] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [scorePreview, setScorePreview] = useState<ProjectScore | null>(null);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [hasAutoTriggeredAnalysis, setHasAutoTriggeredAnalysis] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async (payload: { projectId: string; scoringInput: ScoringInput }) =>
      projectsAPI.submitProject(payload.projectId, payload.scoringInput),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Projet soumis avec succes!');
      setTimeout(() => {
        router.push('/owner');
      }, 3000);
    },
    onError: (error: any) => {
      const responseData = error?.data || error?.response?.data;

      if (!responseData) {
        toast.error('Impossible de contacter le serveur. Verifiez que les serveurs web et backend sont demarres.');
        return;
      }

      const details = responseData?.details;
      const detailsMessage = (() => {
        if (!details) return null;
        if (Array.isArray(details)) return details.map((item: any) => item?.message || String(item)).join(' | ');
        const flattenedMessages: string[] = [];
        if (Array.isArray(details.formErrors)) {
          flattenedMessages.push(...details.formErrors.filter(Boolean));
        }
        if (details.fieldErrors && typeof details.fieldErrors === 'object') {
          Object.values(details.fieldErrors).forEach((value: any) => {
            if (Array.isArray(value)) {
              flattenedMessages.push(...value.filter(Boolean));
            }
          });
        }
        return flattenedMessages.length ? flattenedMessages.join(' | ') : null;
      })();
      const rawMessage =
        responseData?.error ||
        responseData?.message ||
        detailsMessage ||
        'Erreur lors de la creation';
      const message = rawMessage === 'KYC approval required'
        ? 'Votre KYC doit etre approuve avant de soumettre un projet.'
        : rawMessage;
      toast.error(message);
    },
  });

  useEffect(() => {
    if (!isAnalyzing) return undefined;
    const timer = setInterval(() => {
      setAnalysisProgress((prev) => {
        if (prev >= 92) return prev;
        return prev + Math.max(1, Math.round((100 - prev) / 9));
      });
    }, 180);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    if (currentStep !== 4) {
      setHasAutoTriggeredAnalysis(false);
      return;
    }

    if (hasAutoTriggeredAnalysis || isAnalyzing || scorePreview || submitMutation.isPending) {
      return;
    }

    setHasAutoTriggeredAnalysis(true);
    void handleAnalyze();
  }, [currentStep, hasAutoTriggeredAnalysis, isAnalyzing, scorePreview, submitMutation.isPending]);

  const buildScoringInput = (): ScoringInput => ({
    entityType: (formData.step2.entityType || 'PERSONNE_MORALE') as 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE',
    ca_n_1: Number(formData.step2.ca_n_1 || 0),
    ca_dernier_trimestre: Number(formData.step2.ca_dernier_trimestre || 0),
    dettes_contractees: Number(formData.step2.dettes_contractees || 0),
    fonds_propres_totaux: Number(formData.step2.fonds_propres_totaux || 0),
    marge_brute: Number(formData.step2.marge_brute || 0),
    marge_nette: Number(formData.step2.marge_nette || 0),
    compte_client: Number(formData.step2.compte_client || 0),
    stocks: Number(formData.step2.stocks || 0),
    dettes_fournisseurs: Number(formData.step2.dettes_fournisseurs || 0),
    immobilisations_nettes: Number(formData.step2.immobilisations_nettes || 0),
    resultat_net: Number(formData.step2.resultat_net || 0),
    nb_salaries: Number(formData.step2.nb_salaries || 0),
    frais_personnel: Number(formData.step2.frais_personnel || 0),
    total_bilan: Number(formData.step2.total_bilan || 0),
    tresorerie_nette: Number(formData.step2.tresorerie_nette || 0),
    dettes_financieres: Number(formData.step2.dettes_financieres || 0),
  });

  const createProjectIfNeeded = async (): Promise<string> => {
    if (createdProjectId) return createdProjectId;
    if (!projectImageFile) {
      throw new Error('Veuillez sélectionner une image du projet');
    }

    const finalData = {
      ...formData.step1,
      ...formData.step2,
      ...formData.step3,
    };

    const multipartData = new FormData();
    multipartData.append('image', projectImageFile);
    multipartData.append('title', String(finalData.title || ''));
    multipartData.append('description', String(finalData.description || ''));
    multipartData.append('category', String(finalData.category || ''));
    multipartData.append('riskLevel', String(finalData.riskLevel || 'MODERATE'));
    multipartData.append('fundingTarget', String(finalData.fundingTarget || '0'));
    multipartData.append('minimumInvestment', '100');
    if (finalData.interestRate !== undefined) {
      multipartData.append('interestRate', String(finalData.interestRate));
    }
    if (finalData.durationMonths !== undefined) {
      multipartData.append('durationMonths', String(finalData.durationMonths));
    }
    if (finalData.isSpecial !== undefined) {
      multipartData.append('isSpecial', String(finalData.isSpecial));
    }
    if (finalData.minRate !== undefined) {
      multipartData.append('minRate', String(finalData.minRate));
    }
    if (finalData.maxRate !== undefined) {
      multipartData.append('maxRate', String(finalData.maxRate));
    }
    if (finalData.documents && finalData.documents.length > 0) {
      multipartData.append('documents', JSON.stringify(finalData.documents));
    }

    const createdProject = await projectsAPI.createProject(multipartData);
    setCreatedProjectId(createdProject.id);
    return createdProject.id;
  };

  const handleAnalyze = async () => {
    try {
      setIsAnalyzing(true);
      setAnalysisProgress(8);
      setScorePreview(null);

      const projectId = await createProjectIfNeeded();
      const preview = await projectsAPI.previewProjectScore(projectId, buildScoringInput());
      setAnalysisProgress(100);
      setScorePreview(preview);

      if (preview.verdict === 'ELIMINATED') {
        const redFlags = Array.isArray(preview.logs?.redFlags) ? preview.logs?.redFlags.join(', ') : 'Regles de risque non satisfaites';
        toast.error(`Dossier elimine: ${redFlags}`);
      } else {
        toast.success('Analyse terminee. Verifiez le score puis confirmez la soumission.');
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.error ||
        error?.message ||
        'Erreur lors de l\'analyse du dossier';
      toast.error(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!createdProjectId) {
      toast.error('Veuillez lancer l\'analyse avant de confirmer la soumission');
      return;
    }
    if (!scorePreview) {
      toast.error('Analyse de score manquante');
      return;
    }
    if (scorePreview.verdict === 'ELIMINATED') {
      toast.error('Impossible de soumettre un dossier elimine par le moteur de scoring');
      return;
    }

    submitMutation.mutate({
      projectId: createdProjectId,
      scoringInput: buildScoringInput(),
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link
            href="/owner"
            className="flex items-center text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft size={20} className="mr-2" />
            Retour
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Progress Bar */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold">
              {currentStep === 1 && 'Informations générales'}
              {currentStep === 2 && 'Paramètres financiers'}
              {currentStep === 3 && 'Informations et documents'}
              {currentStep === 4 && 'Projet créé!'}
            </h1>
            <span className="text-sm font-semibold text-gray-600">
              Étape {currentStep}/4
            </span>
          </div>

          {/* Progress Bar Visual */}
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(currentStep / 4) * 100}%` }}
              className="bg-primary h-full"
              transition={{ type: 'spring', stiffness: 100 }}
            />
          </div>
        </motion.div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <Step1
              key="step1"
              onNext={(data) => {
                setFormData((prev) => ({ ...prev, step1: data }));
                setScorePreview(null);
                setAnalysisProgress(0);
                setCurrentStep(2);
              }}
              initialData={formData.step1}
              imagePreview={projectImagePreview}
              onImageSelected={(file, preview) => {
                setProjectImageFile(file);
                setProjectImagePreview(preview);
              }}
            />
          )}

          {currentStep === 2 && (
            <Step2
              key="step2"
              onNext={(data) => {
                setFormData((prev) => ({ ...prev, step2: data }));
                setScorePreview(null);
                setAnalysisProgress(0);
                setCurrentStep(3);
              }}
              onBack={() => setCurrentStep(1)}
              initialData={formData.step2}
            />
          )}

          {currentStep === 3 && (
            <Step3
              key="step3"
              onNext={(data) => {
                setFormData((prev) => ({ ...prev, step3: data }));
                setScorePreview(null);
                setAnalysisProgress(0);
                setCurrentStep(4);
              }}
              onBack={() => setCurrentStep(2)}
              initialData={formData.step3}
            />
          )}

          {currentStep === 4 && (
            <ReviewStep
              key="step4"
              formData={formData}
              onRetryAnalysis={handleAnalyze}
              onConfirm={handleFinalSubmit}
              onBack={() => setCurrentStep(3)}
              isLoading={submitMutation.isPending}
              isAnalyzing={isAnalyzing}
              analysisProgress={analysisProgress}
              scorePreview={scorePreview}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

interface Step1Props {
  onNext: (data: Step1Data) => void;
  initialData: Partial<Step1Data>;
  imagePreview: string;
  onImageSelected: (file: File, previewUrl: string) => void;
}

function Step1({ onNext, initialData, imagePreview, onImageSelected }: Step1Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [imageError, setImageError] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: initialData,
  });

  const validateAndSetImage = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Veuillez sélectionner un fichier image valide');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('La taille max autorisée est 5MB');
      return;
    }

    setImageError('');
    const previewUrl = URL.createObjectURL(file);
    onImageSelected(file, previewUrl);
  };

  const onDropFile: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] || null;
    validateAndSetImage(file);
  };

  const submitStep = (data: Step1Data) => {
    if (!imagePreview) {
      setImageError('Veuillez sélectionner une image du projet');
      return;
    }
    onNext(data);
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      onSubmit={handleSubmit(submitStep)}
      className="space-y-6"
    >
      {/* Title */}
      <div>
        <label className="block text-sm font-medium mb-2">Titre du projet</label>
        <input
          type="text"
          {...register('title')}
          placeholder="Ex: Développement d'une application SaaS"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.title && (
          <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium mb-2">Description</label>
        <textarea
          {...register('description')}
          placeholder="Décrivez votre projet en détail..."
          rows={5}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.description && (
          <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>
        )}
      </div>

      {/* Category */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium mb-2">Catégorie</label>
          <select
            {...register('category')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Sélectionner une catégorie</option>
            <option value="TECH">Technologie</option>
            <option value="IMMOBILIER">Immobilier</option>
            <option value="ENERGIE">Énergie</option>
            <option value="AGRICULTURE">Agriculture</option>
            <option value="COMMERCE">Commerce</option>
            <option value="SANTE">Santé</option>
          </select>
          {errors.category && (
            <p className="text-red-600 text-sm mt-1">{errors.category.message}</p>
          )}
        </div>

        {/* Risk Level */}
        <div>
          <label className="block text-sm font-medium mb-2">Niveau de risque</label>
          <select
            {...register('riskLevel')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Sélectionner un risque</option>
            <option value="VERY_LOW">Très faible</option>
            <option value="LOW">Faible</option>
            <option value="MODERATE">Modéré</option>
            <option value="HIGH">Élevé</option>
            <option value="VERY_HIGH">Très élevé</option>
          </select>
          {errors.riskLevel && (
            <p className="text-red-600 text-sm mt-1">{errors.riskLevel.message}</p>
          )}
        </div>
      </div>

      {/* Image Upload */}
      <div>
        <label className="block text-sm font-medium mb-2">Image du projet</label>
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);
          }}
          onDrop={onDropFile}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition cursor-pointer ${
            dragActive ? 'border-primary bg-primary/10' : 'border-primary hover:bg-primary/5'
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="w-8 h-8 mx-auto mb-2 text-primary" />
          <p className="text-sm text-gray-700 mb-3">Glissez-déposez une image ici ou cliquez pour sélectionner</p>
          <button
            type="button"
            className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            Sélectionner une photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => validateAndSetImage(e.target.files?.[0] || null)}
          />
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full max-h-64 object-cover rounded-lg mt-4"
            />
          )}
        </div>
        {imageError && (
          <p className="text-red-600 text-sm mt-1">{imageError}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-6">
        <button
          type="button"
          onClick={() => {}}
          disabled
          className="px-6 py-2 text-gray-400 cursor-not-allowed"
        >
          Retour
        </button>
        <button
          type="submit"
          className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition"
        >
          Continuer
          <ChevronRight size={18} />
        </button>
      </div>
    </motion.form>
  );
}

interface Step2Props {
  onNext: (data: Step2Data) => void;
  onBack: () => void;
  initialData: Partial<Step2Data>;
}

function Step2({ onNext, onBack, initialData }: Step2Props) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      entityType: 'PERSONNE_MORALE',
      ...initialData,
    },
  });

  const isSpecial = watch('isSpecial');

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      onSubmit={handleSubmit(onNext)}
      className="space-y-6"
    >
      {/* Funding Target */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Objectif de financement (TND)
        </label>
        <input
          type="number"
          {...register('fundingTarget')}
          placeholder="50000"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.fundingTarget && (
          <p className="text-red-600 text-sm mt-1">{errors.fundingTarget.message}</p>
        )}
      </div>

      {/* Interest Rate and Duration */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium mb-2">Taux d'intérêt (%)</label>
          <input
            type="number"
            step="0.01"
            {...register('interestRate')}
            placeholder="8.5"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.interestRate && (
            <p className="text-red-600 text-sm mt-1">{errors.interestRate.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Durée (mois)</label>
          <input
            type="number"
            {...register('durationMonths')}
            placeholder="24"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.durationMonths && (
            <p className="text-red-600 text-sm mt-1">{errors.durationMonths.message}</p>
          )}
        </div>
      </div>

      <FinancialForm<Step2Data>
        register={register}
        watch={watch}
        errors={errors}
      />

      {/* Special Project */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            {...register('isSpecial')}
            className="w-5 h-5 rounded text-primary"
          />
          <span className="font-medium text-blue-900">
            Projet spécial (enchère de taux)
          </span>
        </label>
        <p className="text-sm text-blue-800 mt-2">
          Les investisseurs pourront soumettre des enchères de taux dans votre
          fourchette.
        </p>
      </div>

      {/* Min/Max Rate for Special Projects */}
      {isSpecial && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="grid grid-cols-2 gap-6 bg-amber-50 p-4 rounded-lg border border-amber-200"
        >
          <div>
            <label className="block text-sm font-medium mb-2">Taux minimum (%)</label>
            <input
              type="number"
              step="0.01"
              {...register('minRate')}
              placeholder="5.0"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Taux maximum (%)</label>
            <input
              type="number"
              step="0.01"
              {...register('maxRate')}
              placeholder="12.0"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </motion.div>
      )}

      {/* Actions */}
      <div className="flex justify-between pt-6">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
        >
          Retour
        </button>
        <button
          type="submit"
          className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition"
        >
          Continuer
          <ChevronRight size={18} />
        </button>
      </div>
    </motion.form>
  );
}

interface Step3Props {
  onNext: (data: Step3Data) => void;
  onBack: () => void;
  initialData: Partial<Step3Data>;
}

function Step3({ onNext, onBack, initialData }: Step3Props) {
  const fileInputRefs = useRef<Record<ProjectCreationDocumentType, HTMLInputElement | null>>({
    BUSINESS_PLAN: null,
    LICENSES: null,
    FINANCIALS: null,
    OTHER: null,
  });
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedProjectDocument[]>(
    Array.isArray(initialData.documents) ? (initialData.documents as UploadedProjectDocument[]) : []
  );
  const [uploadingType, setUploadingType] = useState<ProjectCreationDocumentType | null>(null);
  const [documentsError, setDocumentsError] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: initialData,
  });

  const validateDocumentFile = (file: File) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedMimeTypes.includes(file.type)) {
      return 'Seuls les fichiers PDF, JPG, PNG et WEBP sont acceptes';
    }
    if (file.size > 10 * 1024 * 1024) {
      return 'La taille maximale par document est 10MB';
    }
    return null;
  };

  const uploadDocument = async (documentType: ProjectCreationDocumentType, file: File | null) => {
    if (!file) return;

    const fileError = validateDocumentFile(file);
    if (fileError) {
      setDocumentsError(fileError);
      return;
    }

    setDocumentsError('');
    setUploadingType(documentType);

    try {
      const response = await projectsAPI.uploadProjectDocument(file);
      const uploadedDoc: UploadedProjectDocument = {
        type: documentType,
        url: response.url,
        fileName: response.fileName,
        mimeType: response.mimeType,
        size: response.size,
      };

      setUploadedDocuments((prev) => {
        const withoutType = prev.filter((doc) => doc.type !== documentType);
        return [...withoutType, uploadedDoc];
      });
      toast.success('Document televerse avec succes');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Echec du televersement du document';
      setDocumentsError(message);
      toast.error(message);
    } finally {
      setUploadingType(null);
    }
  };

  const submitStep = (data: Step3Data) => {
    const missingDocs = requiredProjectDocuments.filter(
      (requiredDoc) => !uploadedDocuments.some((uploaded) => uploaded.type === requiredDoc.type)
    );

    if (missingDocs.length > 0) {
      setDocumentsError(`Documents obligatoires manquants: ${missingDocs.map((doc) => doc.label).join(', ')}`);
      toast.error('Veuillez televerser tous les documents obligatoires');
      return;
    }

    onNext({
      ...data,
      documents: uploadedDocuments,
    });
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      onSubmit={handleSubmit(submitStep, () => {
        toast.error('Veuillez corriger les champs de l\'etape 3 avant de continuer');
      })}
      className="space-y-6"
    >
      {/* Producer Info */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200 mb-6">
        <h3 className="font-semibold text-blue-900 mb-4">Informations personnelles</h3>

        <div className="grid grid-cols-2 gap-6 mb-4">
          <div>
            <label className="block text-sm font-medium mb-2">Nom complet</label>
            <input
              type="text"
              {...register('producerName')}
              placeholder="Jean Dupont"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {errors.producerName && (
              <p className="text-red-600 text-sm mt-1">{errors.producerName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              {...register('producerEmail')}
              placeholder="jean@example.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {errors.producerEmail && (
              <p className="text-red-600 text-sm mt-1">{errors.producerEmail.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Téléphone</label>
          <input
            type="tel"
            {...register('producerPhone')}
            placeholder="+33612345678"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.producerPhone && (
            <p className="text-red-600 text-sm mt-1">{errors.producerPhone.message}</p>
          )}
        </div>
      </div>

      {/* Business Info */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="font-semibold text-green-900 mb-4">Informations de l'entreprise</h3>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Nom de l'entreprise</label>
          <input
            type="text"
            {...register('businessName')}
            placeholder="Ma Startup SAS"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.businessName && (
            <p className="text-red-600 text-sm mt-1">{errors.businessName.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Numéro d'enregistrement (SIRET/SIREN)
          </label>
          <input
            type="text"
            {...register('registrationNumber')}
            placeholder="123 456 789 00012"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.registrationNumber && (
            <p className="text-red-600 text-sm mt-1">{errors.registrationNumber.message}</p>
          )}
        </div>
      </div>

      <div className="bg-amber-50 p-6 rounded-lg border border-amber-200">
        <h3 className="font-semibold text-amber-900 mb-4">Documents obligatoires du projet</h3>
        <p className="text-sm text-amber-800 mb-4">
          Televersez les pieces necessaires. Chaque document est obligatoire.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requiredProjectDocuments.map((doc) => {
            const uploaded = uploadedDocuments.find((item) => item.type === doc.type);
            const isUploading = uploadingType === doc.type;

            return (
              <div key={doc.type} className="border border-amber-300 bg-white rounded-lg p-4">
                <p className="font-medium text-gray-900">{doc.label}</p>
                <p className="text-xs text-gray-500 mt-1">{doc.hint}</p>

                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRefs.current[doc.type]?.click()}
                    disabled={isUploading}
                    className="px-3 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
                  >
                    {isUploading ? 'Televersement...' : 'Selectionner'}
                  </button>
                  <input
                    ref={(node) => {
                      fileInputRefs.current[doc.type] = node;
                    }}
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      uploadDocument(doc.type, file);
                    }}
                  />
                  {uploaded ? (
                    <span className="text-xs text-green-700 font-medium truncate">{uploaded.fileName}</span>
                  ) : (
                    <span className="text-xs text-gray-500">Aucun fichier</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {documentsError && <p className="text-red-600 text-sm mt-3">{documentsError}</p>}
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-6">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
        >
          Retour
        </button>
        <button
          type="submit"
          className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition"
        >
          Continuer
          <ChevronRight size={18} />
        </button>
      </div>
    </motion.form>
  );
}

interface ReviewStepProps {
  formData: {
    step1: Partial<Step1Data>;
    step2: Partial<Step2Data>;
    step3: Partial<Step3Data>;
  };
  onRetryAnalysis: () => void;
  onConfirm: () => void;
  onBack: () => void;
  isLoading: boolean;
  isAnalyzing: boolean;
  analysisProgress: number;
  scorePreview: ProjectScore | null;
}

function ReviewStep({
  formData,
  onRetryAnalysis,
  onConfirm,
  onBack,
  isLoading,
  isAnalyzing,
  analysisProgress,
  scorePreview,
}: ReviewStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.1 }}
          className="flex justify-center mb-4"
        >
          <CheckCircle className="w-16 h-16 text-green-500" />
        </motion.div>
        <h2 className="text-3xl font-bold mb-2">Prêt à créer votre projet!</h2>
        <p className="text-gray-600">
          Votre scoring se lance automatiquement. Vérifiez ensuite les informations avant de confirmer.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1 Summary */}
        <div className="bg-white p-6 rounded-lg border-2 border-blue-200">
          <h3 className="font-bold text-lg text-blue-900 mb-4">Général</h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-600">Titre</p>
              <p className="font-semibold">{formData.step1.title}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Catégorie</p>
              <p className="font-semibold">{formData.step1.category}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Risque</p>
              <p className="font-semibold">{formData.step1.riskLevel}</p>
            </div>
          </div>
        </div>

        {/* Step 2 Summary */}
        <div className="bg-white p-6 rounded-lg border-2 border-green-200">
          <h3 className="font-bold text-lg text-green-900 mb-4">Financement</h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-600">Objectif</p>
              <p className="font-semibold">
                {formData.step2.fundingTarget?.toLocaleString('fr-FR')} TND
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Taux</p>
              <p className="font-semibold">{formData.step2.interestRate}%</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Durée</p>
              <p className="font-semibold">{formData.step2.durationMonths} mois</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">CA N-1</p>
              <p className="font-semibold">{formData.step2.ca_n_1?.toLocaleString('fr-FR')} TND</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Resultat net</p>
              <p className="font-semibold">{formData.step2.resultat_net?.toLocaleString('fr-FR')} TND</p>
            </div>
          </div>
        </div>
      </div>

      {(isAnalyzing || scorePreview) && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <p className="text-sm font-semibold text-slate-800 mb-2">Analyse financiere</p>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-3">
            <div
              className="h-full bg-primary transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, Math.round(analysisProgress)))}%` }}
            />
          </div>
          {scorePreview && (
            <div className="space-y-1 text-sm">
              <p>Score global: <span className="font-bold">{scorePreview.score.toFixed(2)} / 100</span></p>
              <p>Verdict: <span className="font-bold">{scorePreview.verdict}</span></p>
              <p>Solvabilite: <span className="font-semibold">{scorePreview.solvencyScore ?? 'N/A'}</span></p>
              <p>Capacite: <span className="font-semibold">{scorePreview.capacityScore ?? 'N/A'}</span></p>
            </div>
          )}
        </div>
      )}

      {!isAnalyzing && !scorePreview && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800 mb-3">
            L'analyse automatique n'a pas pu aboutir. Relancez l'analyse pour continuer.
          </p>
          <button
            onClick={onRetryAnalysis}
            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition"
          >
            Relancer l'analyse
          </button>
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-amber-900 font-medium">
          Documents ajoutes: {formData.step3.documents?.length || 0} / {requiredProjectDocuments.length}
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-4 pt-6">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
        >
          Retour
        </button>
        <button
          onClick={onConfirm}
          disabled={isLoading || !scorePreview || scorePreview.verdict === 'ELIMINATED'}
          className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Soumission finale...
            </>
          ) : (
            'Confirmer la soumission finale'
          )}
        </button>
      </div>
    </motion.div>
  );
}
