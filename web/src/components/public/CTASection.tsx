import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function CTASection() {
  return (
    <section className="section-padding bg-gradient-primary text-white">
      <div className="container-custom text-center">
        <h2 className="text-3xl md:text-5xl font-bold mb-6">
          Prêt à commencer votre aventure d'investissement ?
        </h2>
        <p className="text-xl md:text-2xl mb-8 opacity-90 max-w-2xl mx-auto">
          Rejoignez plus de 10,000 investisseurs qui construisent l'avenir de la Tunisie
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/register"
            className="bg-white text-primary hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold text-lg flex items-center transition-colors"
          >
            Créer un compte gratuit
            <ArrowRight size={20} className="ml-2" />
          </Link>
          <Link
            href="/projects"
            className="border-2 border-white hover:bg-white/10 px-8 py-4 rounded-lg font-semibold text-lg transition-colors"
          >
            Explorer les projets
          </Link>
        </div>
      </div>
    </section>
  );
}
