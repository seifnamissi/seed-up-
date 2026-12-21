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
    <section className="section-padding relative overflow-hidden bg-[#020617]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_8%_10%,rgba(16,185,129,0.22),transparent_32%),radial-gradient(circle_at_85%_15%,rgba(6,182,212,0.18),transparent_34%)]" />
      <div className="container-custom">
        <div className="text-center mb-16 relative">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4 text-white">
            Ils nous font confiance
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto">
            Découvrez les témoignages de notre communauté
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="rounded-2xl p-8 border border-white/20 bg-white/10 backdrop-blur-xl hover:shadow-[0_24px_60px_-36px_rgba(16,185,129,0.7)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="text-5xl text-emerald-300/30 font-serif mb-4">"</div>

              <p className="text-slate-100/90 mb-6 leading-relaxed">
                {testimonial.content}
              </p>

              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-400/30 to-cyan-400/30 rounded-full flex items-center justify-center text-emerald-100 font-semibold mr-4 border border-white/20">
                  {testimonial.avatar}
                </div>
                <div>
                  <div className="font-semibold text-white">
                    {testimonial.name}
                  </div>
                  <div className="text-sm text-slate-300">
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
