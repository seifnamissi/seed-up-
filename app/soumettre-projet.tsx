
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
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';
import * as DocumentPicker from 'expo-document-picker';

export default function SubmitProjectScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    goalAmount: '',
    estimatedReturn: '',
    duration: '',
    ownerName: '',
    ownerBio: '',
  });

  const updateField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.back();
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.description || !formData.goalAmount) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }

    // Validate return rate
    const returnRate = parseFloat(formData.estimatedReturn);
    if (returnRate > 999.99) {
      Alert.alert('Erreur', 'Le retour estimé ne peut pas dépasser 999.99%');
      return;
    }

    // Validate duration
    const duration = parseInt(formData.duration);
    if (duration > 360) {
      Alert.alert('Erreur', 'La durée ne peut pas dépasser 360 mois (30 ans)');
      return;
    }

    setLoading(true);
    try {
      console.log('Submitting project:', formData);
      
      // Create a new project
      const createResponse = await api.post('/projects', {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        fundingTarget: parseFloat(formData.goalAmount),
        minimumInvestment: parseFloat(formData.goalAmount) * 0.1, // 10% of target as minimum
        interestRate: returnRate,
        durationMonths: duration,
      });

      const projectId = createResponse.id;
      console.log('Project created:', projectId);

      // Submit for approval
      const submitResponse = await api.post(`/projects/${projectId}/submit`);
      console.log('Project submitted for approval:', submitResponse);

      Alert.alert(
        'Succès',
        'Votre projet a été soumis avec succès. Il sera examiné par notre équipe dans les prochains jours.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting project:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Une erreur est survenue lors de la soumission du projet'
      );
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: 'tech', label: 'Technologie', icon: '💻' },
    { id: 'agriculture', label: 'Agriculture', icon: '🌾' },
    { id: 'energie', label: 'Énergie', icon: '⚡' },
    { id: 'immobilier', label: 'Immobilier', icon: '🏠' },
    { id: 'commerce', label: 'Commerce', icon: '🛒' },
    { id: 'sante', label: 'Santé', icon: '⚕️' },
    { id: 'education', label: 'Éducation', icon: '📚' },
    { id: 'tourisme', label: 'Tourisme', icon: '✈️' },
  ];

  const renderStep1 = () => (
    <>
      <Text style={styles.stepTitle}>Informations générales</Text>
      <TextInput
        style={commonStyles.input}
        placeholder="Titre du projet"
        placeholderTextColor={colors.textSecondary}
        value={formData.title}
        onChangeText={(value) => updateField('title', value)}
        returnKeyType="next"
      />
      <TextInput
        style={[commonStyles.input, styles.textArea]}
        placeholder="Description détaillée"
        placeholderTextColor={colors.textSecondary}
        value={formData.description}
        onChangeText={(value) => updateField('description', value)}
        multiline
        numberOfLines={6}
        returnKeyType="done"
        blurOnSubmit={true}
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
    </>
  );

  const renderStep2 = () => (
    <>
      <Text style={styles.stepTitle}>Localisation</Text>
      <TextInput
        style={commonStyles.input}
        placeholder="Ville, Région"
        placeholderTextColor={colors.textSecondary}
        value={formData.location}
        onChangeText={(value) => updateField('location', value)}
        returnKeyType="done"
      />
      <View style={styles.infoCard}>
        <IconSymbol name="location.fill" size={24} color={colors.primary} />
        <Text style={styles.infoText}>
          Indiquez la localisation précise de votre projet pour attirer les investisseurs locaux.
        </Text>
      </View>
    </>
  );

  const renderStep3 = () => (
    <>
      <Text style={styles.stepTitle}>Financement</Text>
      <TextInput
        style={commonStyles.input}
        placeholder="Objectif de financement (TND)"
        placeholderTextColor={colors.textSecondary}
        value={formData.goalAmount}
        onChangeText={(value) => updateField('goalAmount', value)}
        keyboardType="numeric"
        returnKeyType="next"
      />
      <TextInput
        style={commonStyles.input}
        placeholder="Retour estimé (%)"
        placeholderTextColor={colors.textSecondary}
        value={formData.estimatedReturn}
        onChangeText={(value) => updateField('estimatedReturn', value)}
        keyboardType="numeric"
        returnKeyType="next"
      />
      <TextInput
        style={commonStyles.input}
        placeholder="Durée du projet (mois)"
        placeholderTextColor={colors.textSecondary}
        value={formData.duration}
        onChangeText={(value) => updateField('duration', value)}
        keyboardType="numeric"
        returnKeyType="done"
      />
    </>
  );

  const renderStep4 = () => (
    <>
      <Text style={styles.stepTitle}>Porteur de projet</Text>
      <TextInput
        style={commonStyles.input}
        placeholder="Nom complet"
        placeholderTextColor={colors.textSecondary}
        value={formData.ownerName}
        onChangeText={(value) => updateField('ownerName', value)}
        returnKeyType="next"
      />
      <TextInput
        style={[commonStyles.input, styles.textArea]}
        placeholder="Biographie et expérience"
        placeholderTextColor={colors.textSecondary}
        value={formData.ownerBio}
        onChangeText={(value) => updateField('ownerBio', value)}
        multiline
        numberOfLines={4}
        returnKeyType="done"
        blurOnSubmit={true}
      />
      <TouchableOpacity style={styles.uploadButton}>
        <IconSymbol name="doc.fill" size={24} color={colors.primary} />
        <Text style={styles.uploadText}>Télécharger le business plan (PDF)</Text>
      </TouchableOpacity>
    </>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Soumettre un projet</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map((s) => (
            <View
              key={s}
              style={[styles.progressDot, s <= step && styles.progressDotActive]}
            />
          ))}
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
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[buttonStyles.primary, styles.button, loading && styles.buttonDisabled]} 
            onPress={handleNext}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={commonStyles.buttonText}>
                {step < 4 ? 'Suivant' : 'Soumettre'}
              </Text>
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
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  progressDot: {
    width: 40,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.highlight,
  },
  progressDotActive: {
    backgroundColor: colors.primary,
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
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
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
