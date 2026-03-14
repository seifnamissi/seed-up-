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
    <section className="section-padding">
      <div className="container-custom">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Comment ça marche ?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Trois étapes simples pour commencer à investir dans l'avenir
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {steps.map((step, index) => (
            <div key={index} className="relative text-center">
              {/* Step Number */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl">
                {index + 1}
              </div>

              {/* Icon */}
              <div className="w-20 h-20 mx-auto mb-6 bg-primary/10 rounded-full flex items-center justify-center text-primary mt-6">
                {step.icon}
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
              <p className="text-gray-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
