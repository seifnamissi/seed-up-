"use client";

import Link from 'next/link';
import { ArrowRight, Leaf } from 'lucide-react';
import { useAuthStore } from '@/lib/stores/authStore';

export function HeroSection() {
  const { isAuthenticated } = useAuthStore();

  return (
    <section className="relative overflow-hidden bg-[#020617] pb-24 pt-28 md:pt-32">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_15%,rgba(16,185,129,0.18),transparent_35%),radial-gradient(circle_at_90%_10%,rgba(6,182,212,0.18),transparent_30%),radial-gradient(circle_at_50%_100%,rgba(34,197,94,0.12),transparent_42%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(2,6,23,0.96)_0%,rgba(2,6,23,0.88)_45%,rgba(6,78,59,0.72)_100%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(148,163,184,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.15)_1px,transparent_1px)] [background-size:52px_52px]" />
      <div className="absolute -left-20 top-20 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="absolute right-0 top-10 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-lime-300/10 blur-3xl" />

      <div className="container-custom relative">
        <div className="mx-auto max-w-6xl text-center">
          <div className="mb-6 inline-flex items-center rounded-full border border-emerald-300/40 bg-white/10 px-4 py-2 text-emerald-200 font-medium text-sm backdrop-blur-xl shadow-[0_0_40px_rgba(16,185,129,0.15)]">
            <Leaf size={16} className="mr-2" />
            60% de projets éco-responsables
          </div>

          <h1 className="mb-6 text-5xl font-semibold leading-tight text-white md:text-6xl lg:text-7xl">
            Crowdlending tunisien
            <span className="block bg-gradient-to-r from-emerald-300 via-cyan-300 to-lime-300 bg-clip-text text-transparent">
              Investir dans l'Avenir de la Tunisie
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-slate-200 md:text-xl">
            Nous bâtissons le futur de la nation en connectant les capitaux stratégiques aux projets d'infrastructure
            et d'innovation qui définissent la souveraineté tunisienne.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/projects"
              className="flex items-center rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:brightness-110 hover:-translate-y-0.5 group"
            >
              Investir maintenant
              <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href={isAuthenticated ? '/owner/submit' : '/register?role=PORTEUR'}
              className="flex items-center rounded-xl border border-white/40 bg-white/10 px-8 py-4 text-lg font-semibold text-white transition-all duration-300 hover:bg-white/20 hover:-translate-y-0.5 backdrop-blur-lg"
            >
              Soumettre un projet
            </Link>
          </div>

          <div className="mx-auto mt-16 max-w-5xl rounded-3xl border border-white/20 bg-white/10 p-8 shadow-[0_30px_60px_-28px_rgba(15,23,42,0.7)] backdrop-blur-2xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <div className="mb-1 text-3xl font-bold text-emerald-300">3M DT</div>
                <div className="text-xs uppercase tracking-wide text-slate-300">Volume d'investissement total</div>
              </div>
              <div>
                <div className="mb-1 text-3xl font-bold text-cyan-300">18</div>
                <div className="text-xs uppercase tracking-wide text-slate-300">Projets financés</div>
              </div>
              <div>
                <div className="mb-1 text-3xl font-bold text-lime-300">3.2k</div>
                <div className="text-xs uppercase tracking-wide text-slate-300">Investisseurs qualifiés</div>
              </div>
              <div>
                <div className="mb-1 text-3xl font-bold text-emerald-200">7.9%</div>
                <div className="text-xs uppercase tracking-wide text-slate-300">Rendement moyen</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
