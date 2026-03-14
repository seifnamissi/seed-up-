
import React, { useState } from 'react';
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
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';
import * as ImagePicker from 'expo-image-picker';

type RiskLevel = 'VERY_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';
type ProjectCategory = 'TECH' | 'IMMOBILIER' | 'ENERGIE' | 'AGRICULTURE' | 'COMMERCE' | 'SANTE';

type UploadedDocument = {
  type: 'OTHER';
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
};

export default function SubmitProjectScreen() {
  const router = useRouter();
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
  });

  const [coverImage, setCoverImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [galleryImages, setGalleryImages] = useState<ImagePicker.ImagePickerAsset[]>([]);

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

  const validateForm = () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      return 'Le titre et la description sont obligatoires.';
    }

    if (!coverImage) {
      return 'Ajoutez une photo principale du projet.';
    }

    const fundingTarget = Number(formData.fundingTarget);
    if (!fundingTarget || fundingTarget <= 0) {
      return 'Objectif de financement invalide.';
    }

    const minimumInvestment = Number(formData.minimumInvestment);
    if (!minimumInvestment || minimumInvestment <= 0) {
      return 'Investissement minimum invalide.';
    }

    if (minimumInvestment > fundingTarget) {
      return 'L’investissement minimum ne peut pas dépasser l’objectif.';
    }

    const durationMonths = Number(formData.durationMonths);
    if (!durationMonths || durationMonths <= 0) {
      return 'Durée invalide.';
    }

    const interestRate = Number(formData.interestRate);
    if (Number.isNaN(interestRate) || interestRate < 0) {
      return 'Taux d’intérêt invalide.';
    }

    if (formData.isSpecial) {
      const minRate = Number(formData.minRate);
      const maxRate = Number(formData.maxRate);
      if (!minRate || !maxRate) {
        return 'Pour un projet spécial, renseignez minRate et maxRate.';
      }
      if (minRate > maxRate) {
        return 'Le taux minimum ne peut pas dépasser le taux maximum.';
      }
    }

    return null;
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    const validationError = validateForm();
    if (validationError) {
      Alert.alert('Erreur', validationError);
      return;
    }

    setLoading(true);
    try {
      const documents = await uploadGalleryDocuments();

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
      payload.append('fundingTarget', String(Number(formData.fundingTarget)));
      payload.append('minimumInvestment', String(Number(formData.minimumInvestment)));
      payload.append('interestRate', String(Number(formData.interestRate)));
      payload.append('durationMonths', String(Number(formData.durationMonths)));
      payload.append('riskLevel', formData.riskLevel);
      payload.append('isSpecial', String(formData.isSpecial));

      if (formData.isSpecial) {
        payload.append('minRate', String(Number(formData.minRate)));
        payload.append('maxRate', String(Number(formData.maxRate)));
      }

      if (documents.length > 0) {
        payload.append('documents', JSON.stringify(documents));
      }

      const createResponse = await api.postForm('/projects', payload);
      const projectId = createResponse.id;

      await api.post(`/projects/${projectId}/submit`, {});

      Alert.alert(
        'Succès',
        'Votre projet a été créé puis soumis pour validation.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error('Error submitting project:', error);
      Alert.alert('Erreur', error?.message || 'Échec de la soumission du projet');
    } finally {
      setLoading(false);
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
          <Text style={styles.headerTitle}>Soumettre un projet</Text>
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

            <TextInput
              style={commonStyles.input}
              placeholder="Taux d’intérêt (%)"
              placeholderTextColor={colors.textSecondary}
              value={formData.interestRate}
              onChangeText={(value) => updateField('interestRate', value)}
              keyboardType="numeric"
            />

            <TextInput
              style={commonStyles.input}
              placeholder="Durée (mois)"
              placeholderTextColor={colors.textSecondary}
              value={formData.durationMonths}
              onChangeText={(value) => updateField('durationMonths', value)}
              keyboardType="numeric"
            />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Projet spécial (enchère de taux)</Text>
                <Text style={styles.infoSmall}>Activez pour proposer une fourchette min/max</Text>
              </View>
              <Switch
                value={formData.isSpecial}
                onValueChange={(value) => updateField('isSpecial', value)}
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
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[buttonStyles.primary, styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={commonStyles.buttonText}>Créer et soumettre</Text>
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
});
