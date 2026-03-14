export function StatsSection() {
  return (
    <section className="section-padding bg-gray-50">
      <div className="container-custom">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Une plateforme qui fait la différence
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Chaque jour, des investisseurs et porteurs de projets se rencontrent sur SeedUp
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-xl shadow-sm text-center">
            <div className="text-5xl font-bold text-primary mb-2">98%</div>
            <div className="text-gray-600 font-medium">Taux de satisfaction</div>
          </div>
          <div className="bg-white p-8 rounded-xl shadow-sm text-center">
            <div className="text-5xl font-bold text-eco mb-2">60%</div>
            <div className="text-gray-600 font-medium">Projets éco-responsables</div>
          </div>
          <div className="bg-white p-8 rounded-xl shadow-sm text-center">
            <div className="text-5xl font-bold text-yellow-500 mb-2">24h</div>
            <div className="text-gray-600 font-medium">Temps moyen d'approbation</div>
          </div>
        </div>
      </div>
    </section>
  );
}
