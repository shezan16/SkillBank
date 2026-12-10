import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-line bg-[#F7F2E4]">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-9 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Logo size={40} />
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600">
            A professional network for university students to exchange skills and collaborate on projects.
          </p>
        </div>
        <FooterColumn
          title="Product"
          items={[
            { label: 'For Students', to: '/' },
            { label: 'Communities', to: '/communities' },
            { label: 'Skill Exchange', to: '/exchanges' },
          ]}
        />
        <FooterColumn
          title="Company"
          items={[
            { label: 'About', to: '/' },
            { label: 'Projects', to: '/projects' },
            { label: 'Privacy', to: '/' },
          ]}
        />
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink">Contact</h3>
          <p className="text-xs text-slate-600">support@skillbank.edu</p>
          <p className="text-xs text-slate-600">University student network</p>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-[11px] text-slate-500">
        © {new Date().getFullYear()} SkillBank — University Network. Students only.
      </div>
    </footer>
  )
}

function FooterColumn({ title, items }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink">{title}</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.label}>
            <Link to={item.to} className="text-xs text-slate-600 hover:text-navy hover:underline">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
