'use client';

import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function TestModeNotice() {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-mode-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setIsOpen(false);
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          aria-label="Fermer la notification"
        >
          <X size={20} />
        </button>

        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle size={24} />
        </div>

        <h2 id="test-mode-title" className="pr-8 text-2xl font-bold text-slate-950">
          Plateforme en phase de test
        </h2>

        <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
          <p>
            <strong className="text-slate-800">SeedUp n’est pas encore agréé.</strong>
          </p>
          <p>
            Ce site est actuellement publié uniquement à des fins de test. Les projets,
            investissements et informations affichés ne constituent pas une offre réelle.
          </p>
          <p>
            Merci de ne pas effectuer de paiement réel ni transmettre de données sensibles
            pendant cette phase.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="mt-6 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary/90"
        >
          J’ai compris
        </button>
      </div>
    </div>
  );
}
