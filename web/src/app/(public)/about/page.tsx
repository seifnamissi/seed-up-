import Image from 'next/image';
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
              À propos de SeedUp
            </h1>
            <p className="text-xl md:text-2xl text-white/90 leading-relaxed">
              La plateforme de crowdfunding qui connecte les porteurs de projets tunisiens 
              avec des investisseurs passionnés par le développement local et durable.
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
                  SeedUp a pour mission de démocratiser l'accès au financement pour les entrepreneurs 
                  tunisiens tout en offrant aux investisseurs des opportunités d'investissement locales, 
                  transparentes et à fort impact.
                </p>
                <p className="text-lg text-gray-700 leading-relaxed">
                  Nous croyons fermement que chaque projet mérite sa chance et que chaque citoyen 
                  peut devenir acteur du développement économique de son pays.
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
                        Devenir la référence du financement participatif en Tunisie et en Afrique du Nord.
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
                        Transparence, impact social, innovation et confiance mutuelle.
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
                        Sécurité des fonds, conformité réglementaire et accompagnement des projets.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
              SeedUp en chiffres
            </h2>
            <div className="grid md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary mb-2">500+</div>
                <div className="text-gray-600">Projets financés</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-eco mb-2">15M TND</div>
                <div className="text-gray-600">Montant collecté</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-secondary mb-2">10K+</div>
                <div className="text-gray-600">Investisseurs actifs</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-primary-dark mb-2">92%</div>
                <div className="text-gray-600">Taux de succès</div>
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
                    <span>Validation par notre équipe d'experts</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Mise en ligne et lancement de la campagne</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-eco mt-0.5 flex-shrink-0" />
                    <span>Réception des fonds et démarrage du projet</span>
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
                    <span>Créez votre compte et validez votre identité (KYC)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Explorez les projets et analysez les opportunités</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Investissez à partir de 100 TND</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Suivez vos investissements et recevez vos retours</span>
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
                    <span>Vérification KYC obligatoire pour tous</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Conformité aux régulations tunisiennes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Paiements sécurisés via Stripe et Sobflous</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                    <span>Transparence totale sur l'utilisation des fonds</span>
                  </li>
                </ul>
              </div>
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
              Une équipe passionnée et expérimentée, dédiée à faciliter le financement 
              de projets innovants et à créer des opportunités d'investissement accessibles à tous.
            </p>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-primary to-primary-dark rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  SN
                </div>
                <h3 className="text-xl font-bold mb-2">Seif Namissi</h3>
                <p className="text-primary font-medium mb-3">CEO & Fondateur</p>
                <p className="text-gray-600 text-sm">
                  Expert en fintech avec 10 ans d'expérience dans l'innovation financière.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-eco to-eco/80 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  AB
                </div>
                <h3 className="text-xl font-bold mb-2">Amine Bouzid</h3>
                <p className="text-eco font-medium mb-3">CTO</p>
                <p className="text-gray-600 text-sm">
                  Architecte logiciel passionné par les solutions blockchain et fintech.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-24 h-24 bg-gradient-to-br from-secondary to-secondary/80 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                  LM
                </div>
                <h3 className="text-xl font-bold mb-2">Leila Mansouri</h3>
                <p className="text-secondary font-medium mb-3">Directrice Conformité</p>
                <p className="text-gray-600 text-sm">
                  Experte en réglementation financière et gestion des risques.
                </p>
              </div>
            </div>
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
              Que vous soyez porteur de projet ou investisseur, commencez votre aventure dès aujourd'hui.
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
