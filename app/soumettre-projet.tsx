
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator,
  Keyboard,
  Switch,
  Image,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import FinancialForm, { FinancialFormValues } from '@/components/FinancialForm';
import { api } from '@/utils/api';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

type RiskLevel = 'VERY_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';
type ProjectCategory = 'TECH' | 'IMMOBILIER' | 'ENERGIE' | 'AGRICULTURE' | 'COMMERCE' | 'SANTE';
type ProjectDocumentType = 'BUSINESS_PLAN' | 'LICENSES' | 'FINANCIALS' | 'GUARANTEES' | 'OTHER';

type UploadedDocument = {
  type: ProjectDocumentType;
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
};

type ScoringInput = {
  entityType: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE';
  ca_n_1: number;
  ca_dernier_trimestre: number;
  dettes_contractees: number;
  fonds_propres_totaux: number;
  marge_brute: number;
  marge_nette: number;
  compte_client: number;
  stocks: number;
  dettes_fournisseurs: number;
  immobilisations_nettes: number;
  resultat_net: number;
  nb_salaries: number;
  frais_personnel: number;
  total_bilan: number;
  tresorerie_nette: number;
  dettes_financieres: number;
};

type ScorePreview = {
  score: number;
  solvencyScore: number | null;
  capacityScore: number | null;
  verdict: 'ELIMINATED' | 'RISKY' | 'ELIGIBLE';
  logs?: { redFlags?: string[] };
};

const parseNumericInput = (raw: string | number): number => {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : Number.NaN;
  }

  const value = String(raw || '').trim();
  if (!value) return Number.NaN;

  const compact = value.replace(/[\s\u00A0]/g, '');
  const hasComma = compact.includes(',');
  const hasDot = compact.includes('.');

  let normalized = compact;
  if (hasComma && hasDot) {
    const lastComma = compact.lastIndexOf(',');
    const lastDot = compact.lastIndexOf('.');
    normalized = lastComma > lastDot
      ? compact.replace(/\./g, '').replace(',', '.')
      : compact.replace(/,/g, '');
  } else if (hasComma) {
    normalized = compact.replace(/,/g, '.');
  }

  return Number(normalized);
};

const requiredProjectDocuments: Array<{ type: ProjectDocumentType; label: string; hint: string }> = [
  { type: 'BUSINESS_PLAN', label: 'Business plan (BP)', hint: 'PDF recommande' },
  { type: 'LICENSES', label: 'Registre de commerce / licence', hint: 'PDF ou image' },
  { type: 'FINANCIALS', label: 'Documents financiers', hint: 'Bilans, patente ou attestation fiscale' },
  { type: 'GUARANTEES', label: 'Garanties', hint: 'Hypotheque, caution ou autre justificatif' },
];

export default function SubmitProjectScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const specialParam = Array.isArray(searchParams.special) ? searchParams.special[0] : searchParams.special;
  const specialMode = specialParam === '1' || specialParam === 'true';
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'TECH' as ProjectCategory,
    location: '',
    fundingTarget: '',
    minimumInvestment: '',
    interestRate: '',
    durationMonths: '',
    riskLevel: 'MODERATE' as RiskLevel,
    isSpecial: false,
    minRate: '',
    maxRate: '',
    entityType: 'PERSONNE_MORALE' as FinancialFormValues['entityType'],
    ca_n_1: '',
    ca_dernier_trimestre: '',
    dettes_contractees: '',
    fonds_propres_totaux: '',
    marge_brute: '',
    marge_nette: '',
    compte_client: '',
    stocks: '',
    dettes_fournisseurs: '',
    immobilisations_nettes: '',
    resultat_net: '',
    nb_salaries: '',
    frais_personnel: '',
    total_bilan: '',
    tresorerie_nette: '',
    dettes_financieres: '',
  });

  const [coverImage, setCoverImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [galleryImages, setGalleryImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [requiredDocuments, setRequiredDocuments] = useState<Record<ProjectDocumentType, UploadedDocument | null>>({
    BUSINESS_PLAN: null,
    LICENSES: null,
    FINANCIALS: null,
    GUARANTEES: null,
    OTHER: null,
  });
  const [uploadingDocumentType, setUploadingDocumentType] = useState<ProjectDocumentType | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [scorePreview, setScorePreview] = useState<ScorePreview | null>(null);

  useEffect(() => {
    if (specialMode) {
      setFormData((prev) => ({
        ...prev,
        isSpecial: true,
        interestRate: '',
      }));
    }
  }, [specialMode]);

  const updateField = (field: keyof typeof formData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const pickCoverImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission requise', 'Autorisez l’accès aux photos pour importer une image du projet.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      setCoverImage(result.assets[0]);
    }
  };

  const pickGalleryImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission requise', 'Autorisez l’accès aux photos pour importer des images supplémentaires.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      setGalleryImages((prev) => [...prev, result.assets[0]]);
    }
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const uploadGalleryDocuments = async (): Promise<UploadedDocument[]> => {
    if (galleryImages.length === 0) return [];

    const uploaded: UploadedDocument[] = [];
    for (let i = 0; i < galleryImages.length; i += 1) {
      const photo = galleryImages[i];
      const fileName = photo.fileName || `project-photo-${Date.now()}-${i}.jpg`;
      const mimeType = photo.mimeType || 'image/jpeg';

      const form = new FormData();
      form.append('document', {
        uri: photo.uri,
        name: fileName,
        type: mimeType,
      } as any);

      const response = await api.postForm('/projects/upload-document', form);
      uploaded.push({
        type: 'OTHER',
        url: response.url,
        fileName: response.fileName || fileName,
        mimeType: response.mimeType || mimeType,
        size: Number(response.size || photo.fileSize || 1),
      });
    }

    return uploaded;
  };

  const validateDocumentAsset = (asset: { mimeType?: string | null; size?: number; name?: string }) => {
    const mimeType = asset.mimeType || '';
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (mimeType && !allowedMimeTypes.includes(mimeType)) {
      return 'Seuls les fichiers PDF, JPG, PNG et WEBP sont acceptes.';
    }
    if (asset.size && asset.size > 10 * 1024 * 1024) {
      return 'La taille maximale par document est 10MB.';
    }
    if (!asset.name) {
      return 'Nom de fichier invalide.';
    }
    return null;
  };

  const pickRequiredDocument = async (documentType: ProjectDocumentType) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      const validationError = validateDocumentAsset(asset);
      if (validationError) {
        Alert.alert('Document invalide', validationError);
        return;
      }

      setUploadingDocumentType(documentType);

      const mimeType = asset.mimeType || 'application/pdf';
      const fileName = asset.name || `project-document-${Date.now()}`;
      const form = new FormData();
      form.append('document', {
        uri: asset.uri,
        name: fileName,
        type: mimeType,
      } as any);

      const response = await api.postForm('/projects/upload-document', form);

      setRequiredDocuments((prev) => ({
        ...prev,
        [documentType]: {
          type: documentType,
          url: response.url,
          fileName: response.fileName || fileName,
          mimeType: response.mimeType || mimeType,
          size: Number(response.size || asset.size || 1),
        },
      }));
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible de televerser le document');
    } finally {
      setUploadingDocumentType(null);
    }
  };

  const validateForm = () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      return 'Le titre et la description sont obligatoires.';
    }

    if (!coverImage) {
      return 'Ajoutez une photo principale du projet.';
    }

    const fundingTarget = parseNumericInput(formData.fundingTarget);
    if (!fundingTarget || fundingTarget <= 0) {
      return 'Objectif de financement invalide.';
    }

    const minimumInvestment = parseNumericInput(formData.minimumInvestment);
    if (!minimumInvestment || minimumInvestment <= 0) {
      return 'Investissement minimum invalide.';
    }

    if (minimumInvestment > fundingTarget) {
      return 'L’investissement minimum ne peut pas dépasser l’objectif.';
    }

    const durationMonths = parseNumericInput(formData.durationMonths);
    if (!durationMonths || durationMonths <= 0) {
      return 'Durée invalide.';
    }

    const caN1 = parseNumericInput(formData.ca_n_1);
    const totalBilan = parseNumericInput(formData.total_bilan);

    if (!Number.isFinite(caN1) || caN1 <= 0) {
      return 'Le CA N-1 doit etre superieur a 0.';
    }

    const numericFields: Array<{ key: keyof typeof formData; label: string; allowNegative?: boolean }> = [
      { key: 'ca_dernier_trimestre', label: 'CA dernier trimestre' },
      { key: 'dettes_contractees', label: 'Dettes contractees' },
      { key: 'fonds_propres_totaux', label: 'Fonds propres totaux' },
      { key: 'marge_brute', label: 'Marge brute', allowNegative: true },
      { key: 'marge_nette', label: 'Marge nette', allowNegative: true },
      { key: 'compte_client', label: 'Compte client' },
      { key: 'stocks', label: 'Stocks' },
      { key: 'dettes_fournisseurs', label: 'Dettes fournisseurs' },
      { key: 'immobilisations_nettes', label: 'Immobilisations nettes' },
      { key: 'resultat_net', label: 'Resultat net', allowNegative: true },
      { key: 'nb_salaries', label: 'Nombre de salaries' },
      { key: 'frais_personnel', label: 'Frais personnel' },
      { key: 'total_bilan', label: 'Total bilan' },
      { key: 'tresorerie_nette', label: 'Tresorerie nette' },
      { key: 'dettes_financieres', label: 'Dettes financieres' },
    ];

    for (const field of numericFields) {
      const value = parseNumericInput(formData[field.key] as string);
      if (!Number.isFinite(value)) {
        return `${field.label} invalide.`;
      }
      if (!field.allowNegative && value < 0) {
        return `${field.label} doit etre positif ou nul.`;
      }
    }

    if (!formData.isSpecial) {
      const interestRate = parseNumericInput(formData.interestRate);
      if (!interestRate || Number.isNaN(interestRate) || interestRate <= 0) {
        return 'Taux d’intérêt invalide.';
      }
    }

    const missingDocs = requiredProjectDocuments.filter((doc) => !requiredDocuments[doc.type]);
    if (missingDocs.length > 0) {
      return `Documents obligatoires manquants: ${missingDocs.map((doc) => doc.label).join(', ')}.`;
    }

    if (formData.isSpecial) {
      const minRate = parseNumericInput(formData.minRate);
      const maxRate = parseNumericInput(formData.maxRate);
      if (!minRate || !maxRate) {
        return 'Pour un projet spécial, renseignez minRate et maxRate.';
      }
      if (minRate > maxRate) {
        return 'Le taux minimum ne peut pas dépasser le taux maximum.';
      }
    }

    return null;
  };

  const buildScoringInput = (): ScoringInput => ({
    entityType: formData.entityType,
    ca_n_1: parseNumericInput(formData.ca_n_1),
    ca_dernier_trimestre: parseNumericInput(formData.ca_dernier_trimestre),
    dettes_contractees: parseNumericInput(formData.dettes_contractees),
    fonds_propres_totaux: parseNumericInput(formData.fonds_propres_totaux),
    marge_brute: parseNumericInput(formData.marge_brute),
    marge_nette: parseNumericInput(formData.marge_nette),
    compte_client: parseNumericInput(formData.compte_client),
    stocks: parseNumericInput(formData.stocks),
    dettes_fournisseurs: parseNumericInput(formData.dettes_fournisseurs),
    immobilisations_nettes: parseNumericInput(formData.immobilisations_nettes),
    resultat_net: parseNumericInput(formData.resultat_net),
    nb_salaries: parseNumericInput(formData.nb_salaries),
    frais_personnel: parseNumericInput(formData.frais_personnel),
    total_bilan: parseNumericInput(formData.total_bilan),
    tresorerie_nette: parseNumericInput(formData.tresorerie_nette),
    dettes_financieres: parseNumericInput(formData.dettes_financieres),
  });

  const runAnalysisProgress = () => {
    setAnalysisProgress(8);
    return setInterval(() => {
      setAnalysisProgress((prev) => {
        if (prev >= 92) return prev;
        return prev + Math.max(1, Math.round((100 - prev) / 10));
      });
    }, 180);
  };

  const finalizeSubmission = async (projectId: string, scoringInput: ScoringInput) => {
    setLoading(true);
    try {
      await api.post(`/projects/${projectId}/submit`, scoringInput);
      Alert.alert(
        'Succes',
        'Votre projet a ete cree puis soumis pour validation.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      const fieldErrors = error?.details?.fieldErrors;
      const bodyErrors = Array.isArray(fieldErrors?.body) ? fieldErrors.body.join(' | ') : '';
      const formErrors = Array.isArray(error?.details?.formErrors) ? error.details.formErrors.join(' | ') : '';
      const detailsMessage = [bodyErrors, formErrors].filter(Boolean).join(' | ');
      Alert.alert('Erreur', detailsMessage || error?.message || 'Echec de la soumission du projet');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateForm();
    if (validationError) {
      Alert.alert('Erreur', validationError);
      return;
    }

    setIsAnalyzing(true);
    const progressTimer = runAnalysisProgress();
    try {
      const scoringInput = buildScoringInput();
      const documents = [
        ...Object.values(requiredDocuments).filter((doc): doc is UploadedDocument => Boolean(doc)),
        ...(await uploadGalleryDocuments()),
      ];

      const payload = new FormData();
      payload.append('image', {
        uri: coverImage!.uri,
        name: coverImage!.fileName || `project-cover-${Date.now()}.jpg`,
        type: coverImage!.mimeType || 'image/jpeg',
      } as any);

      payload.append('title', formData.title.trim());
      payload.append('description', formData.description.trim());
      payload.append('category', formData.category);
      if (formData.location.trim()) payload.append('location', formData.location.trim());
      payload.append('fundingTarget', String(parseNumericInput(formData.fundingTarget)));
      payload.append('minimumInvestment', String(parseNumericInput(formData.minimumInvestment)));

      const durationMonths = parseNumericInput(formData.durationMonths);
      if (Number.isFinite(durationMonths) && durationMonths > 0) {
        payload.append('durationMonths', String(durationMonths));
      }

      const interestRate = parseNumericInput(formData.interestRate);
      if (!formData.isSpecial && Number.isFinite(interestRate) && interestRate > 0) {
        payload.append('interestRate', String(interestRate));
      }

      payload.append('riskLevel', formData.riskLevel);
      payload.append('isSpecial', String(formData.isSpecial));

      if (formData.isSpecial) {
        payload.append('minRate', String(parseNumericInput(formData.minRate)));
        payload.append('maxRate', String(parseNumericInput(formData.maxRate)));
      }

      if (documents.length > 0) {
        payload.append('documents', JSON.stringify(documents));
      }

      const createResponse = await api.postForm('/projects', payload);
      const projectId = createResponse.id;

      const preview = await api.post(`/projects/${projectId}/score/preview`, scoringInput) as ScorePreview;
      setAnalysisProgress(100);
      setScorePreview(preview);

      if (preview.verdict === 'ELIMINATED') {
        const redFlags = Array.isArray(preview.logs?.redFlags) ? preview.logs?.redFlags.join(', ') : 'Regles de risque non satisfaites';
        Alert.alert('Dossier elimine', `Le moteur de scoring a elimine ce dossier: ${redFlags}`);
        return;
      }

      Alert.alert(
        'Resultat de l\'analyse',
        `Score: ${preview.score.toFixed(2)}/100\nVerdict: ${preview.verdict}\n\nConfirmez-vous la soumission finale ?`,
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Confirmer',
            onPress: () => {
              finalizeSubmission(projectId, scoringInput);
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error submitting project:', error);
      const fieldErrors = error?.details?.fieldErrors;
      const bodyErrors = Array.isArray(fieldErrors?.body) ? fieldErrors.body.join(' | ') : '';
      const formErrors = Array.isArray(error?.details?.formErrors) ? error.details.formErrors.join(' | ') : '';
      const detailsMessage = [bodyErrors, formErrors].filter(Boolean).join(' | ');
      Alert.alert('Erreur', detailsMessage || error?.message || 'Échec de la soumission du projet');
    } finally {
      clearInterval(progressTimer);
      setIsAnalyzing(false);
    }
  };

  const categories: Array<{ id: ProjectCategory; label: string; icon: string }> = [
    { id: 'TECH', label: 'Technologie', icon: '💻' },
    { id: 'AGRICULTURE', label: 'Agriculture', icon: '🌾' },
    { id: 'ENERGIE', label: 'Énergie', icon: '⚡' },
    { id: 'IMMOBILIER', label: 'Immobilier', icon: '🏠' },
    { id: 'COMMERCE', label: 'Commerce', icon: '🛒' },
    { id: 'SANTE', label: 'Santé', icon: '⚕️' },
  ];

  const riskLevels: Array<{ id: RiskLevel; label: string }> = [
    { id: 'VERY_LOW', label: 'Très faible' },
    { id: 'LOW', label: 'Faible' },
    { id: 'MODERATE', label: 'Modéré' },
    { id: 'HIGH', label: 'Élevé' },
    { id: 'VERY_HIGH', label: 'Très élevé' },
  ];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{specialMode ? 'Créer un projet spécial' : 'Soumettre un projet'}</Text>
          <View style={styles.placeholder} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.content}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.stepTitle}>Informations générales</Text>

            <TextInput
              style={commonStyles.input}
              placeholder="Titre du projet"
              placeholderTextColor={colors.textSecondary}
              value={formData.title}
              onChangeText={(value) => updateField('title', value)}
            />

            <TextInput
              style={[commonStyles.input, styles.textArea]}
              placeholder="Description détaillée"
              placeholderTextColor={colors.textSecondary}
              value={formData.description}
              onChangeText={(value) => updateField('description', value)}
              multiline
              numberOfLines={6}
            />

            <TextInput
              style={commonStyles.input}
              placeholder="Localisation (optionnel)"
              placeholderTextColor={colors.textSecondary}
              value={formData.location}
              onChangeText={(value) => updateField('location', value)}
            />

            <Text style={styles.label}>Catégorie</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    formData.category === cat.id && styles.categoryChipActive,
                  ]}
                  onPress={() => updateField('category', cat.id)}
                >
                  <Text style={styles.categoryChipIcon}>{cat.icon}</Text>
                  <Text
                    style={[
                      styles.categoryChipText,
                      formData.category === cat.id && styles.categoryChipTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Niveau de risque</Text>
            <View style={styles.riskWrap}>
              {riskLevels.map((risk) => (
                <TouchableOpacity
                  key={risk.id}
                  style={[styles.riskChip, formData.riskLevel === risk.id && styles.riskChipActive]}
                  onPress={() => updateField('riskLevel', risk.id)}
                >
                  <Text style={[styles.riskChipText, formData.riskLevel === risk.id && styles.riskChipTextActive]}>
                    {risk.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.stepTitle}>Financement</Text>

            <TextInput
              style={commonStyles.input}
              placeholder="Objectif de financement (TND)"
              placeholderTextColor={colors.textSecondary}
              value={formData.fundingTarget}
              onChangeText={(value) => updateField('fundingTarget', value)}
              keyboardType="numeric"
            />

            <TextInput
              style={commonStyles.input}
              placeholder="Investissement minimum (TND)"
              placeholderTextColor={colors.textSecondary}
              value={formData.minimumInvestment}
              onChangeText={(value) => updateField('minimumInvestment', value)}
              keyboardType="numeric"
            />

            {!specialMode && (
              <TextInput
                style={commonStyles.input}
                placeholder="Taux d’intérêt (%)"
                placeholderTextColor={colors.textSecondary}
                value={formData.interestRate}
                onChangeText={(value) => updateField('interestRate', value)}
                keyboardType="numeric"
              />
            )}

            <TextInput
              style={commonStyles.input}
              placeholder="Durée (mois)"
              placeholderTextColor={colors.textSecondary}
              value={formData.durationMonths}
              onChangeText={(value) => updateField('durationMonths', value)}
              keyboardType="numeric"
            />

            <Text style={styles.stepTitle}>Donnees financieres pour scoring</Text>
            <FinancialForm
              value={{
                entityType: formData.entityType,
                ca_n_1: formData.ca_n_1,
                ca_dernier_trimestre: formData.ca_dernier_trimestre,
                dettes_contractees: formData.dettes_contractees,
                fonds_propres_totaux: formData.fonds_propres_totaux,
                marge_brute: formData.marge_brute,
                marge_nette: formData.marge_nette,
                compte_client: formData.compte_client,
                stocks: formData.stocks,
                dettes_fournisseurs: formData.dettes_fournisseurs,
                immobilisations_nettes: formData.immobilisations_nettes,
                resultat_net: formData.resultat_net,
                nb_salaries: formData.nb_salaries,
                frais_personnel: formData.frais_personnel,
                total_bilan: formData.total_bilan,
                tresorerie_nette: formData.tresorerie_nette,
                dettes_financieres: formData.dettes_financieres,
              }}
              onChange={(next) => {
                setFormData((prev) => ({ ...prev, ...next }));
              }}
            />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Projet spécial (enchère de taux)</Text>
                <Text style={styles.infoSmall}>Activez pour proposer une fourchette min/max</Text>
                {specialMode && (
                  <Text style={[styles.infoSmall, { marginTop: 4, color: colors.primary }]}>Mode spécial activé</Text>
                )}
              </View>
              <Switch
                value={formData.isSpecial}
                onValueChange={(value) => {
                  if (specialMode && !value) return;
                  updateField('isSpecial', value);
                  if (!value) {
                    updateField('minRate', '');
                    updateField('maxRate', '');
                  }
                }}
                disabled={specialMode}
              />
            </View>

            {formData.isSpecial && (
              <>
                <TextInput
                  style={commonStyles.input}
                  placeholder="Taux minimum (%)"
                  placeholderTextColor={colors.textSecondary}
                  value={formData.minRate}
                  onChangeText={(value) => updateField('minRate', value)}
                  keyboardType="numeric"
                />
                <TextInput
                  style={commonStyles.input}
                  placeholder="Taux maximum (%)"
                  placeholderTextColor={colors.textSecondary}
                  value={formData.maxRate}
                  onChangeText={(value) => updateField('maxRate', value)}
                  keyboardType="numeric"
                />
              </>
            )}

            <Text style={styles.stepTitle}>Photos du projet</Text>

            <TouchableOpacity style={styles.uploadButton} onPress={pickCoverImage}>
              <IconSymbol name="photo.fill" size={22} color={colors.primary} />
              <Text style={styles.uploadText}>Choisir la photo principale</Text>
            </TouchableOpacity>
            {coverImage && (
              <Image source={{ uri: coverImage.uri }} style={styles.previewImage} />
            )}

            <TouchableOpacity style={styles.uploadButton} onPress={pickGalleryImage}>
              <IconSymbol name="photo.on.rectangle.angled" size={22} color={colors.primary} />
              <Text style={styles.uploadText}>Ajouter une photo supplémentaire</Text>
            </TouchableOpacity>

            {galleryImages.length > 0 && (
              <View style={styles.galleryWrap}>
                {galleryImages.map((image, index) => (
                  <View key={`${image.uri}-${index}`} style={styles.galleryItem}>
                    <Image source={{ uri: image.uri }} style={styles.galleryImage} />
                    <TouchableOpacity style={styles.removeChip} onPress={() => removeGalleryImage(index)}>
                      <Text style={styles.removeChipText}>Retirer</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.infoCard}>
              <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
              <Text style={styles.infoText}>
                Les photos supplémentaires seront jointes au dossier du projet comme documents.
              </Text>
            </View>

            <Text style={styles.stepTitle}>Documents importants</Text>
            <Text style={styles.infoSmall}>Ajoutez les pieces obligatoires: BP, licences, financiers et garanties.</Text>

            <View style={styles.requiredDocsWrap}>
              {requiredProjectDocuments.map((doc) => {
                const uploaded = requiredDocuments[doc.type];
                const isUploading = uploadingDocumentType === doc.type;

                return (
                  <View key={doc.type} style={styles.requiredDocItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requiredDocTitle}>{doc.label}</Text>
                      <Text style={styles.requiredDocHint}>{doc.hint}</Text>
                      {uploaded ? (
                        <Text style={styles.requiredDocFile}>Fichier: {uploaded.fileName}</Text>
                      ) : (
                        <Text style={styles.requiredDocMissing}>Aucun fichier</Text>
                      )}
                    </View>

                    <TouchableOpacity
                      style={[styles.docUploadButton, isUploading && styles.buttonDisabled]}
                      onPress={() => pickRequiredDocument(doc.type)}
                      disabled={isUploading || loading}
                    >
                      {isUploading ? (
                        <ActivityIndicator size="small" color={colors.card} />
                      ) : (
                        <Text style={styles.docUploadButtonText}>{uploaded ? 'Remplacer' : 'Ajouter'}</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>

            {(isAnalyzing || scorePreview) && (
              <View style={styles.analysisCard}>
                <Text style={styles.analysisTitle}>Analyse financiere</Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, Math.round(analysisProgress)))}%` }]} />
                </View>
                {scorePreview && (
                  <View style={{ marginTop: 10, gap: 4 }}>
                    <Text style={styles.analysisText}>Score: {scorePreview.score.toFixed(2)} / 100</Text>
                    <Text style={styles.analysisText}>Verdict: {scorePreview.verdict}</Text>
                    <Text style={styles.analysisText}>Solvabilite: {scorePreview.solvencyScore ?? 'N/A'}</Text>
                    <Text style={styles.analysisText}>Capacite: {scorePreview.capacityScore ?? 'N/A'}</Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[buttonStyles.primary, styles.button, (loading || isAnalyzing) && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading || isAnalyzing}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={commonStyles.buttonText}>{isAnalyzing ? 'Analyse en cours...' : 'Soumettre votre dossier'}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  categoryScroll: {
    marginBottom: 16,
  },
  riskWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  riskChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  riskChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  riskChipText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  riskChipTextActive: {
    color: colors.card,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginRight: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.accent,
  },
  categoryChipIcon: {
    fontSize: 20,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  categoryChipTextActive: {
    color: colors.card,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.highlight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  infoSmall: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 14,
  },
  galleryWrap: {
    marginBottom: 16,
    gap: 10,
  },
  requiredDocsWrap: {
    marginTop: 12,
    marginBottom: 16,
    gap: 10,
  },
  requiredDocItem: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  requiredDocTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  requiredDocHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  requiredDocFile: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 6,
    fontWeight: '600',
  },
  requiredDocMissing: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 6,
    fontWeight: '600',
  },
  docUploadButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docUploadButtonText: {
    color: colors.card,
    fontSize: 13,
    fontWeight: '700',
  },
  galleryItem: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  galleryImage: {
    width: '100%',
    height: 120,
    borderRadius: 10,
  },
  removeChip: {
    marginTop: 8,
    alignSelf: 'flex-end',
    backgroundColor: colors.danger,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  removeChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    width: '100%',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  analysisCard: {
    marginTop: 10,
    backgroundColor: '#EEF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C7DFFF',
    padding: 12,
  },
  analysisTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#D8E8FF',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  analysisText: {
    fontSize: 12,
    color: colors.text,
  },
});
