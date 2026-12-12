import { Link } from 'react-router'
import { LegalPage, LegalSection } from '@components/legal-page'

const Cgu = () => {
  return (
    <LegalPage title="Conditions générales d'utilisation" updated="12 décembre 2026">
      <p>
        Ces conditions encadrent l'utilisation d'Aura, un jeu de cartes en ligne réalisé par des
        étudiants de 42 Paris dans le cadre du projet ft_transcendence. En créant un compte, tu
        les acceptes.
      </p>

      <LegalSection title="Le service">
        <p>
          Aura permet de jouer des duels de cartes en ligne ou en local, d'ajouter des amis et de
          discuter pendant une partie. Le service est gratuit, sans publicité et sans achat. Il
          s'agit d'un projet étudiant : il peut être interrompu, modifié ou fermé à tout moment,
          notamment à la fin du projet.
        </p>
      </LegalSection>

      <LegalSection title="Ton compte">
        <ul className="list-disc space-y-1 pl-6">
          <li>Un compte par personne, avec un pseudo et une adresse e-mail uniques.</li>
          <li>
            Tu es responsable de ton mot de passe. Nous te conseillons d'en choisir un solide et
            d'activer la double authentification depuis ton profil.
          </li>
          <li>Ne partage pas ton compte et ne te fais pas passer pour quelqu'un d'autre.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Règles de conduite">
        <p>En utilisant Aura, tu t'engages à ne pas :</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            publier dans le chat ou dans ton pseudo des contenus illégaux, haineux, harcelants ou
            à caractère sexuel ;
          </li>
          <li>tricher, exploiter un bug ou automatiser tes parties ;</li>
          <li>
            perturber le service : attaque, surcharge volontaire, tentative d'accès aux comptes ou
            aux données des autres joueurs.
          </li>
        </ul>
        <p>
          En cas de manquement, l'équipe peut suspendre ou supprimer le compte concerné. Pour
          signaler un comportement, passe par la{' '}
          <Link to="/contact" className="text-yellow-custom underline">
            page Contact
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          Le code, les règles, les cartes, les personnages et le design d'Aura appartiennent à
          l'équipe du projet. Tu peux utiliser le jeu pour ton usage personnel ; toute copie ou
          réutilisation sans accord est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Responsabilité">
        <p>
          Aura est fourni tel quel. Nous faisons de notre mieux pour qu'il fonctionne, mais nous
          ne garantissons ni sa disponibilité permanente ni l'absence de bugs, et nous ne pouvons
          être tenus responsables d'une perte de partie ou de données.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Les données que nous collectons et tes droits sont détaillés dans la{' '}
          <Link to="/privacy" className="text-yellow-custom underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Modifications et droit applicable">
        <p>
          Ces conditions peuvent évoluer ; la date de mise à jour figure en haut de cette page.
          Elles sont soumises au droit français.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default Cgu
