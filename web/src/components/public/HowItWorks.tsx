import { Search, DollarSign, TrendingUp } from 'lucide-react';

export function HowItWorks() {
  const steps = [
    {
      icon: <Search size={32} />,
      title: 'Découvrez',
      description: 'Parcourez nos projets vérifiés et trouvez celui qui correspond à vos valeurs',
    },
    {
      icon: <DollarSign size={32} />,
      title: 'Investissez',
      description: 'Investissez à partir de 100 TND de manière sécurisée et transparente',
    },
    {
      icon: <TrendingUp size={32} />,
      title: 'Profitez',
      description: 'Suivez vos investissements et recevez vos rendements régulièrement',
    },
  ];

  return (
    <section className="section-padding relative overflow-hidden bg-gradient-to-b from-slate-50 via-emerald-50/40 to-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(16,185,129,0.14),transparent_35%),radial-gradient(circle_at_85%_20%,rgba(6,182,212,0.12),transparent_32%)]" />
      <div className="container-custom">
        <div className="text-center mb-16 relative">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4 text-slate-900">
            Comment ça marche ?
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Trois étapes simples pour commencer à investir dans l'avenir
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 relative">
          {steps.map((step, index) => (
            <div key={index} className="relative text-center rounded-3xl border border-white/70 bg-white/50 p-8 backdrop-blur-xl shadow-[0_20px_50px_-30px_rgba(15,23,42,0.5)] transition-all duration-300 hover:-translate-y-1 hover:bg-white/70">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 bg-gradient-to-br from-emerald-500 to-cyan-500 text-white rounded-full flex items-center justify-center font-semibold text-base shadow-lg shadow-emerald-500/30">
                {index + 1}
              </div>

              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-emerald-100 to-cyan-100 rounded-2xl flex items-center justify-center text-emerald-700 mt-6 shadow-inner">
                {step.icon}
              </div>

              <h3 className="text-xl font-semibold mb-3 text-slate-900">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
