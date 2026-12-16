import { LegalPage, LegalSection } from '@components/legal-page'

const TEAM = [
  { login: 'althorel', name: 'Alice', role: 'Product Owner, Project Manager' },
  { login: 'alamjada', name: 'Aissam', role: 'Tech Lead' },
  { login: 'lclement', name: 'Léo', role: 'Développeur' },
  { login: 'tibras', name: 'Tim', role: 'Développeur' },
]

const Contact = () => {
  return (
    <LegalPage title="Contact">
      <p>
        Une question sur le jeu, un bug, un comportement à signaler ou une demande concernant tes
        données personnelles ? Contacte l'un des membres de l'équipe par la messagerie de
        l'intranet 42. Nous répondons sous 30 jours au plus.
      </p>

      <LegalSection title="L'équipe">
        <ul className="grid gap-3 sm:grid-cols-2">
          {TEAM.map((member) => (
            <li key={member.login} className="rounded-lg bg-white/10 px-4 py-3">
              <p className="font-display text-2xl tracking-wide uppercase">{member.name}</p>
              <p className="text-white/80">{member.role}</p>
              <a
                href={`https://profile.intra.42.fr/users/${member.login}`}
                target="_blank"
                rel="noreferrer"
                className="text-yellow-custom underline"
              >
                {member.login}
              </a>
            </li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Pour une suppression de compte ou une copie de tes données, indique le pseudo de ton
          compte dans ton message.
        </p>
      </LegalSection>
    </LegalPage>
  )
}

export default Contact
