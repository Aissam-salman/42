import { Link } from 'react-router'
import { LegalPage, LegalSection } from '@components/legal-page'

const Privacy = () => {
  return (
    <LegalPage title="Politique de confidentialité" updated="3 décembre 2026">
      <LegalSection title="1. Collecte des données">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            Aura collecte des données lors de la création du compte (e-mail, mot de passe, avatar,
            pseudo).
          </li>
          <li>
            Nous ne nous soucions pas de la vie privée (enfin si, de la mienne, pas de la tienne ;
            en fait j'aimerais bien en savoir plus sur toi).
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. Traitement des données">
        <p>
          Conformément au Règlement général sur la protection des données (RGPD), nous traitons ces
          données uniquement pour :
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>faire fonctionner le jeu ;</li>
          <li>nous ne vendons pas tes données (pas parce que nous ne voulons pas).</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Stockage local">
        <p>
          Nous utilisons uniquement des cookies de session strictement nécessaires ou le stockage
          du navigateur (<code>localStorage</code>), exclusivement pour te garder connecté entre
          deux rechargements de page.
        </p>
      </LegalSection>

      <LegalSection title="4. Durée de conservation">
        <p>
          Tes données sont stockées dans l'Union européenne et seront conservées jusqu'à la fin de
          ce projet et la dernière évaluation.
        </p>
      </LegalSection>

      <LegalSection title="5. Tes droits (RGPD)">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            Suppression de ton compte : demande gentiment à l'un des membres du groupe via la{' '}
            <Link to="/contact" className="text-yellow-custom underline">
              page Contact
            </Link>
            . Ta demande sera traitée après l'évaluation ou sous 30 jours.
          </li>
          <li>
            Réclamations : si tu veux signaler le jeu web d'un étudiant, tu peux contacter
            l'autorité française de protection des données sur{' '}
            <a
              href="https://www.cnil.fr"
              target="_blank"
              rel="noreferrer"
              className="text-yellow-custom underline"
            >
              cnil.fr
            </a>
            . (u a b****)
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  )
}

export default Privacy
