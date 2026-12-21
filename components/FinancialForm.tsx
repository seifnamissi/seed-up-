import React, { useMemo } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors, commonStyles } from '@/styles/commonStyles';

export type FinancialFormValues = {
  entityType: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE';
  ca_n_1: string;
  ca_dernier_trimestre: string;
  dettes_contractees: string;
  fonds_propres_totaux: string;
  marge_brute: string;
  marge_nette: string;
  compte_client: string;
  stocks: string;
  dettes_fournisseurs: string;
  immobilisations_nettes: string;
  resultat_net: string;
  nb_salaries: string;
  frais_personnel: string;
  total_bilan: string;
  tresorerie_nette: string;
  dettes_financieres: string;
};

type Props = {
  value: FinancialFormValues;
  onChange: (next: Partial<FinancialFormValues>) => void;
};

function field(label: string, key: keyof FinancialFormValues, value: FinancialFormValues, onChange: Props['onChange'], options?: { numeric?: boolean }) {
  return (
    <View style={styles.field} key={String(key)}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={commonStyles.input}
        value={value[key]}
        onChangeText={(text) => onChange({ [key]: text })}
        keyboardType={options?.numeric === false ? 'default' : 'numeric'}
      />
    </View>
  );
}

export default function FinancialForm({ value, onChange }: Props) {
  const bilanAlert = useMemo(() => {
    const totalBilan = Number(value.total_bilan || 0);
    const immobilisationsNettes = Number(value.immobilisations_nettes || 0);
    const stocks = Number(value.stocks || 0);
    const compteClient = Number(value.compte_client || 0);
    const tresorerieNette = Number(value.tresorerie_nette || 0);
    const fondsPropres = Number(value.fonds_propres_totaux || 0);
    const dettesContractees = Number(value.dettes_contractees || 0);
    const dettesFinancieres = Number(value.dettes_financieres || 0);
    const dettesFournisseurs = Number(value.dettes_fournisseurs || 0);
    if (!Number.isFinite(totalBilan) || totalBilan <= 0) return false;

    const actifTotal = immobilisationsNettes + stocks + compteClient + tresorerieNette;
    const passifTotal = fondsPropres + dettesContractees + dettesFinancieres + dettesFournisseurs;
    const tolerance = Math.max(1, totalBilan * 0.2);

    const actifIncoherent = Math.abs(totalBilan - actifTotal) > tolerance;
    const passifIncoherent = Math.abs(totalBilan - passifTotal) > tolerance;
    return actifIncoherent && passifIncoherent;
  }, [value]);

  return (
    <View style={styles.wrap}>
      <View style={styles.entityRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Type de structure</Text>
          <Text style={styles.smallText}>{value.entityType === 'PERSONNE_PHYSIQUE' ? 'Personne Physique' : 'Personne Morale'}</Text>
        </View>
        <Switch
          value={value.entityType === 'PERSONNE_MORALE'}
          onValueChange={(next) => onChange({ entityType: next ? 'PERSONNE_MORALE' : 'PERSONNE_PHYSIQUE' })}
        />
      </View>

      <Text style={styles.sectionTitle}>Activite</Text>
      {field('CA N-1', 'ca_n_1', value, onChange)}
      {field('CA dernier trimestre', 'ca_dernier_trimestre', value, onChange)}
      {field('Marge brute (%)', 'marge_brute', value, onChange)}
      {field('Marge nette (%)', 'marge_nette', value, onChange)}
      {field('Resultat net', 'resultat_net', value, onChange)}

      <Text style={styles.sectionTitle}>Structure</Text>
      {field('Nombre de salaries', 'nb_salaries', value, onChange)}
      {field('Frais personnel', 'frais_personnel', value, onChange)}
      {field('Immobilisations nettes', 'immobilisations_nettes', value, onChange)}
      {field('Fonds propres totaux', 'fonds_propres_totaux', value, onChange)}
      {field('Total bilan', 'total_bilan', value, onChange)}

      {bilanAlert && (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>
            Alerte indicatrice: verifiez la coherence entre total_bilan, actif et passif.
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Tresorerie / Dettes</Text>
      {field('Dettes contractees', 'dettes_contractees', value, onChange)}
      {field('Dettes financieres', 'dettes_financieres', value, onChange)}
      {field('Tresorerie nette', 'tresorerie_nette', value, onChange)}
      {field('Stocks', 'stocks', value, onChange)}
      {field('Compte client', 'compte_client', value, onChange)}
      {field('Dettes fournisseurs', 'dettes_fournisseurs', value, onChange)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 4,
  },
  entityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 10,
    marginBottom: 8,
  },
  smallText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  field: {
    marginBottom: 2,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  alertBox: {
    marginTop: 4,
    marginBottom: 4,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
  },
  alertText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
});
