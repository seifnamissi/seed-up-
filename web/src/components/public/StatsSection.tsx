export function StatsSection() {
  return (
    <section className="section-padding relative overflow-hidden bg-[#020617]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(16,185,129,0.18),transparent_35%),radial-gradient(circle_at_80%_30%,rgba(6,182,212,0.15),transparent_35%)]" />
      <div className="container-custom">
        <div className="text-center mb-12 relative">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4 text-white">
            Une plateforme qui fait la différence
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto">
            Chaque jour, des investisseurs et porteurs de projets se rencontrent sur SeedUp
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          <div className="rounded-3xl border border-white/20 bg-white/10 p-10 text-center backdrop-blur-xl shadow-[0_20px_50px_-28px_rgba(16,185,129,0.6)] transition-all duration-300 hover:-translate-y-1 hover:bg-white/15">
            <div className="text-5xl font-bold text-emerald-300 mb-2">98%</div>
            <div className="text-slate-300 font-medium">Taux de satisfaction</div>
          </div>
          <div className="rounded-3xl border border-white/20 bg-white/10 p-10 text-center backdrop-blur-xl shadow-[0_20px_50px_-28px_rgba(6,182,212,0.6)] transition-all duration-300 hover:-translate-y-1 hover:bg-white/15">
            <div className="text-5xl font-bold text-cyan-300 mb-2">60%</div>
            <div className="text-slate-300 font-medium">Projets éco-responsables</div>
          </div>
          <div className="rounded-3xl border border-white/20 bg-white/10 p-10 text-center backdrop-blur-xl shadow-[0_20px_50px_-28px_rgba(132,204,22,0.6)] transition-all duration-300 hover:-translate-y-1 hover:bg-white/15">
            <div className="text-5xl font-bold text-lime-300 mb-2">24h</div>
            <div className="text-slate-300 font-medium">Temps moyen d'approbation</div>
          </div>
        </div>
      </div>
    </section>
  );
}
