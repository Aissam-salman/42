import { NavLink } from 'react-router'

/** Links to the legal pages, at the bottom of every public page. */
const LegalFooter = () => {
  return (
    <footer className="w-full py-2">
      <nav
        aria-label="Informations légales"
        className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xl font-medium text-white uppercase"
      >
        <NavLink to="/cgu" className="hover:underline">
          CGU
        </NavLink>
        <NavLink to="/privacy" className="hover:underline">
          Confidentialité
        </NavLink>
        <NavLink to="/contact" className="hover:underline">
          Contact
        </NavLink>
      </nav>
    </footer>
  )
}

export default LegalFooter
