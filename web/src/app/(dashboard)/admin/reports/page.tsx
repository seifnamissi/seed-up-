'use client';

import Link from 'next/link';
import { ArrowLeft, Download, TrendingUp } from 'lucide-react';

export default function ReportsPage() {
  const reports = [
    {
      id: 1,
      title: 'Rapport financier mensuel',
      description: 'Synthèse des revenus, dépenses et bilan financier',
      date: 'Généré le ' + new Date().toLocaleDateString('fr-FR'),
    },
    {
      id: 2,
      title: 'Rapport d\'investissements',
      description: 'Statistiques sur les investissements et les rendements',
      date: 'Généré le ' + new Date().toLocaleDateString('fr-FR'),
    },
    {
      id: 3,
      title: 'Rapport de conformité KYC',
      description: 'État d\'avancement des vérifications d\'identité',
      date: 'Généré le ' + new Date().toLocaleDateString('fr-FR'),
    },
    {
      id: 4,
      title: 'Rapport d\'activité utilisateurs',
      description: 'Statistiques d\'engagement et d\'activité des utilisateurs',
      date: 'Généré le ' + new Date().toLocaleDateString('fr-FR'),
    },
  ];

  return (
    <div>
      <div className="mb-8 flex items-center">
        <Link href="/admin" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Rapports et analyses</h1>
          <p className="text-gray-600 mt-1">Générez et consultez les rapports de la plateforme</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((report) => (
          <div key={report.id} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2">{report.title}</h3>
                <p className="text-gray-600 text-sm mb-4">{report.description}</p>
                <p className="text-gray-500 text-xs">{report.date}</p>
              </div>
              <TrendingUp className="text-primary flex-shrink-0" size={24} />
            </div>
            <div className="flex gap-2">
              <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors text-sm">
                <Download size={16} /> Télécharger
              </button>
              <button className="flex-1 px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors text-sm">
                Voir détails
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white p-6 rounded-xl shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Statistiques clés</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-gray-600 text-sm mb-1">Revenu total</div>
            <div className="text-2xl font-bold">125 428 DT</div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-gray-600 text-sm mb-1">Commissions</div>
            <div className="text-2xl font-bold">12 543 DT</div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-gray-600 text-sm mb-1">Taux de complétude KYC</div>
            <div className="text-2xl font-bold">92%</div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-gray-600 text-sm mb-1">ROI moyen</div>
            <div className="text-2xl font-bold">8.5%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
