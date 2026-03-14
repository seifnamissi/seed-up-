export function Testimonials() {
  const testimonials = [
    {
      name: 'Ahmed Benali',
      role: 'Investisseur',
      content: 'Grâce à SeedUp, j\'ai pu diversifier mon portefeuille et soutenir l\'économie locale. Une plateforme transparente et professionnelle.',
      avatar: 'AB',
    },
    {
      name: 'Leila Trabelsi',
      role: 'Porteuse de projet',
      content: 'SeedUp m\'a permis de concrétiser mon projet d\'agriculture bio. L\'accompagnement est excellent et les démarches très claires.',
      avatar: 'LT',
    },
    {
      name: 'Mohamed Sfar',
      role: 'Investisseur',
      content: 'Une plateforme sérieuse avec des projets bien évalués. J\'apprécie particulièrement l\'accent mis sur les projets éco-responsables.',
      avatar: 'MS',
    },
  ];

  return (
    <section className="section-padding">
      <div className="container-custom">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ils nous font confiance
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Découvrez les témoignages de notre communauté
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Quote marks */}
              <div className="text-5xl text-primary/20 font-serif mb-4">"</div>

              {/* Content */}
              <p className="text-gray-700 mb-6 leading-relaxed">
                {testimonial.content}
              </p>

              {/* Author */}
              <div className="flex items-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary font-semibold mr-4">
                  {testimonial.avatar}
                </div>
                <div>
                  <div className="font-semibold text-gray-900">
                    {testimonial.name}
                  </div>
                  <div className="text-sm text-gray-600">
                    {testimonial.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
