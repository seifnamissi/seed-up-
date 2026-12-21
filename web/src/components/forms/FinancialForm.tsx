import { FieldErrors, Path, UseFormRegister, UseFormWatch } from 'react-hook-form';

type FinancialLike = {
  entityType: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE';
  ca_n_1: number;
  ca_dernier_trimestre: number;
  marge_brute: number;
  marge_nette: number;
  resultat_net: number;
  nb_salaries: number;
  frais_personnel: number;
  immobilisations_nettes: number;
  fonds_propres_totaux: number;
  total_bilan: number;
  dettes_contractees: number;
  dettes_financieres: number;
  tresorerie_nette: number;
  stocks: number;
  compte_client: number;
  dettes_fournisseurs: number;
};

type Props<T extends FinancialLike> = {
  register: UseFormRegister<T>;
  watch: UseFormWatch<T>;
  errors: FieldErrors<T>;
};

function renderError(error?: { message?: unknown }) {
  if (!error?.message) return null;
  return <p className="text-red-600 text-sm mt-1">{String(error.message)}</p>;
}

export default function FinancialForm<T extends FinancialLike>({ register, watch, errors }: Props<T>) {
  const entityType = watch('entityType' as Path<T>);
  const totalBilan = Number(watch('total_bilan' as Path<T>) || 0);
  const immobilisationsNettes = Number(watch('immobilisations_nettes' as Path<T>) || 0);
  const stocks = Number(watch('stocks' as Path<T>) || 0);
  const compteClient = Number(watch('compte_client' as Path<T>) || 0);
  const tresorerieNette = Number(watch('tresorerie_nette' as Path<T>) || 0);
  const fondsPropres = Number(watch('fonds_propres_totaux' as Path<T>) || 0);
  const dettesContractees = Number(watch('dettes_contractees' as Path<T>) || 0);
  const dettesFinancieres = Number(watch('dettes_financieres' as Path<T>) || 0);
  const dettesFournisseurs = Number(watch('dettes_fournisseurs' as Path<T>) || 0);

  const actifTotal = immobilisationsNettes + stocks + compteClient + tresorerieNette;
  const passifTotal = fondsPropres + dettesContractees + dettesFinancieres + dettesFournisseurs;
  const tolerance = Math.max(1, totalBilan * 0.2);
  const bilanIncoherent =
    totalBilan > 0 &&
    Math.abs(totalBilan - actifTotal) > tolerance &&
    Math.abs(totalBilan - passifTotal) > tolerance;

  return (
    <div className="space-y-6">
      <div>
        <p className="block text-sm font-medium mb-2">Type de structure</p>
        <div className="inline-flex rounded-lg border border-gray-300 p-1 bg-white">
          <label className={`px-4 py-2 rounded-md text-sm font-medium cursor-pointer ${entityType === 'PERSONNE_PHYSIQUE' ? 'bg-primary text-white' : 'text-gray-700'}`}>
            <input type="radio" value="PERSONNE_PHYSIQUE" {...register('entityType' as Path<T>)} className="hidden" />
            Personne Physique
          </label>
          <label className={`px-4 py-2 rounded-md text-sm font-medium cursor-pointer ${entityType === 'PERSONNE_MORALE' ? 'bg-primary text-white' : 'text-gray-700'}`}>
            <input type="radio" value="PERSONNE_MORALE" {...register('entityType' as Path<T>)} className="hidden" />
            Personne Morale
          </label>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h4 className="font-semibold mb-3">Activite</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">CA N-1</label>
            <input type="number" step="0.01" {...register('ca_n_1' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.ca_n_1 as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">CA dernier trimestre</label>
            <input type="number" step="0.01" {...register('ca_dernier_trimestre' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.ca_dernier_trimestre as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Marge brute (%)</label>
            <input type="number" step="0.01" {...register('marge_brute' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.marge_brute as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Marge nette (%)</label>
            <input type="number" step="0.01" {...register('marge_nette' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.marge_nette as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Resultat net</label>
            <input type="number" step="0.01" {...register('resultat_net' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.resultat_net as any)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h4 className="font-semibold mb-3">Structure</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre de salaries</label>
            <input type="number" {...register('nb_salaries' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.nb_salaries as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Frais de personnel</label>
            <input type="number" step="0.01" {...register('frais_personnel' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.frais_personnel as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Immobilisations nettes</label>
            <input type="number" step="0.01" {...register('immobilisations_nettes' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.immobilisations_nettes as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Fonds propres totaux</label>
            <input type="number" step="0.01" {...register('fonds_propres_totaux' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.fonds_propres_totaux as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Total bilan</label>
            <input type="number" step="0.01" {...register('total_bilan' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.total_bilan as any)}
          </div>
        </div>
        {bilanIncoherent && (
          <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Alerte indicatrice: verifiez la coherence entre total_bilan, actif et passif.
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h4 className="font-semibold mb-3">Tresorerie / Dettes</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Dettes contractees</label>
            <input type="number" step="0.01" {...register('dettes_contractees' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.dettes_contractees as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Dettes financieres</label>
            <input type="number" step="0.01" {...register('dettes_financieres' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.dettes_financieres as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tresorerie nette</label>
            <input type="number" step="0.01" {...register('tresorerie_nette' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.tresorerie_nette as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Stocks</label>
            <input type="number" step="0.01" {...register('stocks' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.stocks as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Compte client</label>
            <input type="number" step="0.01" {...register('compte_client' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.compte_client as any)}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Dettes fournisseurs</label>
            <input type="number" step="0.01" {...register('dettes_fournisseurs' as Path<T>)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            {renderError(errors.dettes_fournisseurs as any)}
          </div>
        </div>
      </div>
    </div>
  );
}
