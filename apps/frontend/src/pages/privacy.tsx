import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Surface } from '@components/ui/surface'
import LegalFooter from '@components/legal-footer'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-2xl tracking-wide text-yellow-custom uppercase lg:text-3xl">
        {title}
      </h2>
      {children}
    </section>
  )
}

const Privacy = () => {
  return (
    <>
      <main className="background_home flex flex-1 flex-col items-center p-3 xl:p-10">
        <Surface className="flex w-full max-w-3xl flex-col gap-6 text-white lg:text-lg">
          <header>
            <h1 className="text-4xl text-yellow-custom uppercase shadow_custom lg:text-6xl">
              Politique de confidentialité
            </h1>
            <p className="text-white/80">Dernière mise à jour : 12 décembre 2026</p>
          </header>

          <p>
            Aura est un jeu de cartes en ligne réalisé par quatre étudiants de 42 Paris dans le
            cadre du projet ft_transcendence. Cette page explique quelles données nous collectons,
            pourquoi, et comment exercer tes droits, conformément au Règlement général sur la
            protection des données (RGPD).
          </p>

          <Section title="Responsables du traitement">
            <p>
              L'équipe du projet : althorel, tibras, lclement et alamjada (logins 42). Aura est un
              projet étudiant, sans but commercial.
            </p>
          </Section>

          <Section title="Données collectées">
            <ul className="list-disc space-y-1 pl-6">
              <li>
                <b>Compte</b> : adresse e-mail, pseudo, mot de passe (stocké uniquement sous forme
                de hash, jamais en clair) et photo de profil si tu en ajoutes une.
              </li>
              <li>
                <b>Double authentification</b> : la clé secrète TOTP, seulement si tu l'actives.
              </li>
              <li>
                <b>Jeu</b> : tes parties (adversaire, scores, résultat, dates) et tes amis
                (demandes envoyées, reçues et acceptées).
              </li>
              <li>
                <b>Statut en ligne</b> : visible par tes amis, calculé en direct à partir de ta
                connexion et jamais enregistré.
              </li>
              <li>
                <b>Données techniques</b> : ton adresse IP, utilisée temporairement pour limiter le
                nombre de requêtes et bloquer les abus (effacée automatiquement après quelques
                minutes).
              </li>
            </ul>
            <p>
              Les messages du chat en partie ne sont <b>pas enregistrés</b> : ils sont seulement
              transmis aux joueurs de la partie, puis disparaissent.
            </p>
          </Section>

          <Section title="Pourquoi nous les utilisons">
            <ul className="list-disc space-y-1 pl-6">
              <li>créer et sécuriser ton compte (connexion, double authentification) ;</li>
              <li>faire fonctionner le jeu : parties en ligne, scores, amis, chat ;</li>
              <li>protéger le service contre les abus (limitation des requêtes).</li>
            </ul>
            <p>
              Ces traitements sont nécessaires au service que tu demandes en créant un compte
              (article 6.1.b du RGPD) et à sa sécurité (intérêt légitime, article 6.1.f).
            </p>
          </Section>

          <Section title="Stockage local">
            <p>
              Nous utilisons uniquement le stockage du navigateur (<code>localStorage</code>) pour
              garder ta session ouverte entre deux rechargements de page. Aucun cookie publicitaire,
              aucun outil de mesure d'audience, aucun traceur tiers.
            </p>
          </Section>

          <Section title="Partage et hébergement">
            <p>
              Tes données ne sont ni vendues, ni louées, ni partagées avec des tiers. Le site est
              hébergé sur une machine virtuelle Microsoft Azure située dans l'Union européenne
              (région Pologne centrale).
            </p>
          </Section>

          <Section title="Durée de conservation">
            <p>
              Tes données sont conservées tant que ton compte existe, et au plus tard jusqu'à la
              fin du projet (après la dernière évaluation), date à laquelle la base de données est
              entièrement supprimée.
            </p>
          </Section>

          <Section title="Tes droits">
            <p>
              Tu peux accéder à tes données, les corriger ou les effacer :
            </p>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                pseudo, mot de passe et photo : depuis{' '}
                <Link to="/account" className="text-yellow-custom underline">
                  ton profil
                </Link>{' '}
                ;
              </li>
              <li>
                suppression du compte : bouton « Supprimer mon compte » dans ton profil. Ton compte,
                tes parties et tes amis sont effacés immédiatement ; ta photo de profil est
                supprimée au plus tard à la fin du projet ;
              </li>
              <li>
                pour toute autre demande (copie de tes données, opposition), contacte l'équipe :
                nous répondons sous 30 jours.
              </li>
            </ul>
            <p>
              Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation
              à la CNIL (
              <a
                href="https://www.cnil.fr"
                target="_blank"
                rel="noreferrer"
                className="text-yellow-custom underline"
              >
                cnil.fr
              </a>
              ).
            </p>
          </Section>
        </Surface>
      </main>
      <LegalFooter />
    </>
  )
}

export default Privacy
