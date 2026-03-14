import Link from 'next/link';
import { ArrowRight, Leaf } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative section-padding bg-gradient-to-br from-primary/5 via-white to-eco/5 overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-eco/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>

      <div className="container-custom relative">
        <div className="max-w-4xl mx-auto text-center">
          {/* Eco Badge */}
          <div className="inline-flex items-center px-4 py-2 bg-eco/10 rounded-full text-eco font-medium text-sm mb-6">
            <Leaf size={16} className="mr-2" />
            60% de projets éco-responsables
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            Investissez dans
            <span className="block text-gradient">l'avenir de la Tunisie</span>
          </h1>

          {/* Description */}
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Découvrez et financez des projets innovants qui façonnent demain.
            Investissez à partir de 100 TND et contribuez à l'économie locale.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/projects"
              className="btn-primary flex items-center text-lg group"
            >
              Explorer les projets
              <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/register?role=PORTEUR"
              className="btn-secondary flex items-center text-lg"
            >
              Soumettre un projet
            </Link>
          </div>

          {/* Trust Indicators */}
          <div className="mt-12 pt-12 border-t border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <div className="text-3xl font-bold text-primary mb-1">5M+</div>
                <div className="text-sm text-gray-600">TND Investis</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary mb-1">150+</div>
                <div className="text-sm text-gray-600">Projets Financés</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary mb-1">10K+</div>
                <div className="text-sm text-gray-600">Investisseurs</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-eco mb-1">12%</div>
                <div className="text-sm text-gray-600">Rendement Moyen</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
