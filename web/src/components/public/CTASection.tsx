import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function CTASection() {
  return (
    <section className="section-padding relative overflow-hidden bg-[#020617]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(16,185,129,0.22),transparent_36%),radial-gradient(circle_at_80%_15%,rgba(6,182,212,0.18),transparent_34%)]" />
      <div className="container-custom">
        <div className="relative rounded-3xl border border-white/20 bg-white/10 backdrop-blur-2xl text-white text-center px-6 py-16 md:py-24 shadow-2xl shadow-slate-950/60 overflow-hidden">
          <div className="absolute -top-24 -left-24 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-cyan-300/18 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-semibold mb-6">
              Prêt à commencer votre aventure d'investissement ?
            </h2>
            <p className="text-lg md:text-2xl mb-8 text-slate-200 max-w-2xl mx-auto">
              Rejoignez plus de 10,000 investisseurs qui construisent l'avenir de la Tunisie
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/register"
                className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:brightness-110 px-8 py-4 rounded-xl font-semibold text-lg flex items-center transition-all duration-300 hover:-translate-y-0.5 shadow-lg shadow-emerald-500/30"
              >
                Créer un compte gratuit
                <ArrowRight size={20} className="ml-2" />
              </Link>
              <Link
                href="/projects"
                className="border-2 border-white/70 hover:bg-white/15 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:-translate-y-0.5"
              >
                Explorer les projets
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
