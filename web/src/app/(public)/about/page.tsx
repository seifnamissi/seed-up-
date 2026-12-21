import Link from 'next/link';
import { CheckCircle2, Users, Target, TrendingUp, Shield, Heart } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary via-primary-dark to-primary-darker text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              SeedUp - Là où les projets prennent racine
            </h1>
            <p className="text-xl md:text-2xl text-white/90 leading-relaxed">
              Connecter les investisseurs aux projets innovants pour financer l'économie réelle.
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent"></div>
      </section>

      {/* Mission Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-4xl font-bold mb-6 text-gray-900">Notre Mission</h2>
                <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                  Les investisseurs ont peu d'acces a des opportunites fiables et transparentes,
                  tandis que les porteurs de projets peinent a trouver des financements rapides.
                </p>
                <p className="text-lg text-gray-700 leading-relaxed">
                  SeedUp resout ce probleme en connectant directement les deux via une plateforme
                  digitale de crowdlending, avec un parcours plus simple, plus clair et plus efficace.
                </p>
              </div>
              <div className="bg-gradient-to-br from-eco/10 to-primary/10 rounded-2xl p-8">
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-primary text-white p-3 rounded-lg">
                      <Target className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Vision</h3>
                      <p className="text-gray-600">
                        Construire une reference de financement participatif pour accelerer
                        l'economie reelle, avec des opportunites accessibles et verifiables.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="bg-eco text-white p-3 rounded-lg">
                      <Heart className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Valeurs</h3>
                      <p className="text-gray-600">
                        Transparence, fiabilite, innovation, solidarite,
                        impact social et impact environnemental.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="bg-secondary text-white p-3 rounded-lg">
                      <Shield className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-2">Engagement</h3>
                      <p className="text-gray-600">
                        Simplifier l'investissement, securiser les projets et fluidifier
                        la rencontre entre investisseurs et porteurs de projets.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Audience Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
              A qui s'adresse SeedUp ?
            </h2>
            <div className="grid md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary mb-2">1</div>
                <div className="text-gray-600">Porteurs de projet</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-eco mb-2">2</div>
                <div className="text-gray-600">Investisseurs</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-secondary mb-2">3</div>
                <div className="text-gray-600">PME et Startups</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-primary-dark mb-2">4</div>
                <div className="text-gray-600">Institutions et partenaires</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How We Work */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">
              Comment ça marche ?
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-4">Pour les porteurs de projets</h3>
                <ul className="text-left space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Soumettez votre projet avec un dossier détaillé</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Presentation structuree du projet et de ses besoins</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Publication et mise en relation avec des investisseurs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Suivi transparent du financement et de l'avancement</span>
                  </li>
                </ul>
              </div>

              <div className="text-center">
                <div className="bg-eco/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <TrendingUp className="w-8 h-8 text-eco" />
                </div>
                <h3 className="text-xl font-bold mb-4">Pour les investisseurs</h3>
                <ul className="text-left space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Creation de compte et acces a des opportunites lisibles</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Analyse des projets innovants et de leur potentiel</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Investissement simplifie avec suivi des informations utiles</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Vision claire des engagements et de la performance</span>
                  </li>
                </ul>
              </div>

              <div className="text-center">
                <div className="bg-secondary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Shield className="w-8 h-8 text-secondary" />
                </div>
                <h3 className="text-xl font-bold mb-4">Sécurité & Conformité</h3>
                <ul className="text-left space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Approche basee sur la transparence et la confiance</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Evaluation des projets avec logique de score objective</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Partage d'information clair entre toutes les parties</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Priorite a la fiabilite et a l'impact durable</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Status */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl p-8 md:p-10 shadow-sm border border-gray-100">
              <h2 className="text-3xl font-bold mb-4 text-gray-900">Etat de la plateforme</h2>
              <p className="text-lg text-gray-700 leading-relaxed mb-4">
                La plateforme n'est pas encore ouverte au public.
              </p>
              <p className="text-gray-600 leading-relaxed">
                Les chiffres cles (projets finances, montants, nombre d'investisseurs) seront publies
                des l'ouverture officielle pour garantir une communication exacte.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">
              Notre Équipe
            </h2>
            <p className="text-lg text-center text-gray-600 mb-12 max-w-3xl mx-auto">
              Une equipe engagee pour connecter les investisseurs et les porteurs de projets,
              avec une execution rigoureuse et une vision long terme.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-primary to-primary-dark rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  SN
                </div>
                <h3 className="text-xl font-bold mb-2">Seif Namissi</h3>
                <p className="text-primary font-medium mb-3">CEO</p>
                <p className="text-gray-600 text-sm">
                  Pilotage strategique, partenariats et execution business.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-eco to-eco/80 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  KN
                </div>
                <h3 className="text-xl font-bold mb-2">Karim Namissi</h3>
                <p className="text-eco font-medium mb-3">COO</p>
                <p className="text-gray-600 text-sm">
                  Organisation operationnelle et excellence d'execution.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-secondary to-secondary/80 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  SA
                </div>
                <h3 className="text-xl font-bold mb-2">Shahrazed Aladhamy</h3>
                <p className="text-secondary font-medium mb-3">CMO</p>
                <p className="text-gray-600 text-sm">
                  Strategie marketing, marque et croissance de la communaute.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-primary-dark to-secondary rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  SG
                </div>
                <h3 className="text-xl font-bold mb-2">Sihem Grandi</h3>
                <p className="text-primary-dark font-medium mb-3">Chief Risk Officer</p>
                <p className="text-gray-600 text-sm">
                  Supervision des risques, controle et robustesse des decisions.
                </p>
              </div>
            </div>
            <p className="text-sm text-center text-gray-500 mt-8">
              Contacts bientot disponibles.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary via-primary-dark to-primary-darker text-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">
              Prêt à rejoindre la communauté SeedUp ?
            </h2>
            <p className="text-xl mb-8 text-white/90">
              Que vous soyez porteur de projet, investisseur, PME, startup ou partenaire institutionnel,
              SeedUp est concu pour creer des connexions utiles et durables.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/register"
                className="bg-white text-primary hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold text-lg transition-colors inline-block"
              >
                Créer un compte
              </Link>
              <Link
                href="/projects"
                className="bg-transparent border-2 border-white text-white hover:bg-white/10 px-8 py-4 rounded-lg font-semibold text-lg transition-colors inline-block"
              >
                Découvrir les projets
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
