import { Link } from 'react-router'
import { LegalPage, LegalSection } from '@components/legal-page'

const Cgu = () => {
  return (
    <LegalPage title="Conditions générales d'utilisation" updated="3 décembre 2026">
      <LegalSection title="1. Acceptation des conditions">
        <p>
          En accédant à Aura, tu acceptes les présentes conditions d'utilisation du jeu. Enfreindre
          ces règles peut entraîner la suppression de ton compte, ou absolument rien.
        </p>
      </LegalSection>

      <LegalSection title="2. Conditions d'accès et sécurité du compte">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            Pour jouer, tu peux créer un compte. Nous te recommandons de choisir un mot de passe
            solide et d'activer la double authentification (on voulait te dire de ne pas le faire,
            mais le RGPD a dit non).
          </li>
          <li>
            Créer un compte ne nécessite pas d'adresse e-mail valide. Nous te déconseillons même
            d'utiliser de vraies informations : on risquerait de t'inscrire au service militaire.
          </li>
          <li>
            Pour la sécurité de ton compte, ton mot de passe est stocké sous forme de hash, si bien
            que même nous ne pouvons pas y accéder. C'est pourquoi nous te recommandons de nous le
            communiquer directement.
          </li>
          <li>
            Tu dois avoir au moins 18 ans, ou l'âge de la majorité numérique de ton pays, pour
            créer un compte.
          </li>
          <li>Tu dois avoir moins de 30 ans pour créer un compte (trouve-toi un travail).</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Règles de conduite">
        <ul className="list-disc space-y-1 pl-6">
          <li>Tu ne dois pas enfreindre les lois françaises et européennes.</li>
          <li>Les gros mots, le griefing et le trash-talk sont vivement recommandés.</li>
          <li>
            La triche, l'exploitation de failles et la perturbation de l'infrastructure sont
            interdites (je n'étais pas sûr de l'aspect légal de celle-ci, je joue la sécurité).
          </li>
          <li>
            Nous ne modérons ni les chats ni les parties. Si tu es témoin d'un contenu ou d'une
            activité illégale, préviens-nous via la{' '}
            <Link to="/contact" className="text-yellow-custom underline">
              page Contact
            </Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Propriété intellectuelle">
        <p>
          Le code, les ressources et le design du jeu nous appartiennent (eh oui). Nous
          t'accordons une licence limitée, personnelle, non commerciale et révocable pour jouer au
          jeu, pas pour voler notre code.
        </p>
      </LegalSection>

      <LegalSection title="5. Garanties et responsabilité">
        <p>
          Aura est fourni « tel quel » et « selon disponibilité ». Nous ne promettons absolument
          pas que les serveurs resteront en ligne, que les bugs ne ruineront pas ta partie, ni que
          tes statistiques ne disparaîtront pas lors d'une mise à jour. Dans toute la mesure
          permise par la loi, nous ne sommes pas responsables des dommages ou pertes de données
          liés à l'utilisation du jeu. (loser)
        </p>
      </LegalSection>

      <LegalSection title="6. Vie privée et droit applicable">
        <p>
          Les quelques données techniques que nous traitons (comme les adresses IP ou les mots de
          passe hachés) sont décrites dans notre{' '}
          <Link to="/privacy" className="text-yellow-custom underline">
            politique de confidentialité
          </Link>
          . Ces conditions sont régies par le droit français.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default Cgu
