import { Link } from 'react-router-dom'

export default function Logo({ size = 36, withText = true, subtitle = true, to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 hover:no-underline">
      <img
        src="/Logo.jpeg"
        alt="SkillBank logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-[10px] object-cover shadow-sm"
      />
      {withText ? (
        <span className="leading-tight">
          <span className="block font-serif text-base font-bold text-navy sm:text-lg">SkillBank</span>
          {subtitle ? (
            <span className="hidden whitespace-nowrap text-[10px] font-medium leading-tight text-slate-500 sm:block">
              Connect. Share. Learn. Grow.
            </span>
          ) : null}
        </span>
      ) : null}
    </Link>
  )
}
