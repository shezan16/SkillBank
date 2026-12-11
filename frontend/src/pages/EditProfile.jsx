import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ImagePlus, Loader2, Plus, X } from 'lucide-react'
import { Avatar, Field, PageLoader, Spinner } from '../components/ui'
import UniversityAutocomplete from '../components/UniversityAutocomplete'
import { profileApi, uploadApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../services/api'

const API_BASE = (import.meta.env.VITE_API_URL || 'https://skillbank-2.onrender.com').replace(/\/+$/, '')

function resolveMediaUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

export default function EditProfile() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [skillName, setSkillName] = useState({ TEACH: '', LEARN: '' })
  const [busySkill, setBusySkill] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const avatarRef = useRef(null)
  const coverRef = useRef(null)
  const [uploading, setUploading] = useState('')

  useEffect(() => {
    if (!user) return
    setForm({
      fullName: user.fullName || '',
      bio: user.bio || '',
      interests: user.interests || '',
      achievements: user.achievements || '',
      githubUrl: user.githubUrl || '',
      linkedinUrl: user.linkedinUrl || '',
      portfolioUrl: user.portfolioUrl || '',
      university: user.university || '',
      department: user.department || '',
      semester: user.semester || 1,
      profilePicture: user.profilePicture || '',
      coverImage: user.coverImage || '',
    })
  }, [user])

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const { data } = await profileApi.update({ ...form, semester: Number(form.semester) })
      setUser(data)
      toast.success('Profile saved')
      navigate(`/u/${user.id}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const upload = async (file, kind) => {
    if (!file) return
    setUploading(kind)
    try {
      const { data } = await uploadApi.image(file)
      setForm((current) => ({ ...current, [kind]: data.url }))
      toast.success('Image uploaded. Save the profile to keep it.')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setUploading('')
    }
  }

  const searchSkills = async (value) => {
    setSkillName({ ...skillName, [value.type]: value.name })
    if (!value.name.trim()) {
      setSuggestions([])
      return
    }
    try {
      const { data } = await profileApi.skills(value.name.trim())
      setSuggestions(data.map((skill) => skill.name))
    } catch {
      setSuggestions([])
    }
  }

  const addSkill = async (type) => {
    const name = skillName[type].trim()
    if (!name) return
    setBusySkill(true)
    try {
      const { data } = await profileApi.addSkill({ name, type })
      setUser(data)
      setSkillName({ ...skillName, [type]: '' })
      setSuggestions([])
      toast.success(`Skill added: ${name}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusySkill(false)
    }
  }

  const removeSkill = async (skillId, type) => {
    try {
      const { data } = await profileApi.removeSkill(skillId, type)
      setUser(data)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (!form) return <div className="card"><PageLoader /></div>

  const resolvedCover = resolveMediaUrl(form.coverImage)
  const resolvedAvatar = resolveMediaUrl(form.profilePicture)

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Edit profile</h1>
          <p className="text-sm text-slate-500">Keep your student profile complete and professional.</p>
        </div>
        <Link to={`/u/${user.id}`} className="btn-ghost">View profile</Link>
      </div>

      <form onSubmit={save} className="overflow-hidden card">
        <div className="relative z-0 h-32 bg-gradient-to-r from-sky/70 to-[#D6EEF7] sm:h-40">
          {resolvedCover ? (
            <img src={resolvedCover} alt="Cover" className="relative z-0 object-cover w-full h-full" />
          ) : null}
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-[11px] font-semibold text-ink"
          >
            {uploading === 'coverImage' ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
            Change cover
          </button>
          <input
            ref={coverRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={(event) => upload(event.target.files?.[0], 'coverImage')}
          />
        </div>
        <div className="relative z-10 px-5 pb-5">
          <div className="relative z-10 flex items-end gap-3 -mt-9">
            <Avatar
              user={{ ...user, profilePicture: resolvedAvatar }}
              size={80}
              ring
              className="relative z-10 bg-white !ring-4"
            />
            <input
              ref={avatarRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={(event) => upload(event.target.files?.[0], 'profilePicture')}
            />
            <button
              type="button"
              className="btn-ghost mb-1 bg-white px-3 py-1.5 text-xs"
              onClick={() => avatarRef.current?.click()}
            >
              {uploading === 'profilePicture' ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
              Change photo
            </button>
          </div>

          <div className="grid gap-4 mt-4 sm:grid-cols-2">
            <Field label="Full name">
              <input className="field" value={form.fullName} onChange={update('fullName')} required />
            </Field>
            <UniversityAutocomplete
              label="University"
              name="university"
              value={form.university}
              onChange={(university) => setForm((current) => ({ ...current, university }))}
            />
            <Field label="Department">
              <input className="field" value={form.department} onChange={update('department')} />
            </Field>
            <Field label="Semester">
              <select className="field" value={form.semester} onChange={update('semester')}>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>Semester {value}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Bio" hint="Short summary of your studies and goals.">
                <textarea rows={4} maxLength={500} className="field" value={form.bio} onChange={update('bio')} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Interests" hint="Topics you enjoy, separated by commas.">
                <input
                  className="field"
                  maxLength={300}
                  value={form.interests}
                  onChange={update('interests')}
                  placeholder="AI, open source, robotics, design systems"
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Achievements" hint="Awards, hackathons, publications or certificates.">
                <textarea
                  rows={3}
                  maxLength={1000}
                  className="field"
                  value={form.achievements}
                  onChange={update('achievements')}
                  placeholder="Winner — Campus Hackathon 2026"
                />
              </Field>
            </div>
            <Field label="GitHub URL">
              <input className="field" value={form.githubUrl} onChange={update('githubUrl')} placeholder="https://github.com/you" />
            </Field>
            <Field label="LinkedIn URL">
              <input className="field" value={form.linkedinUrl} onChange={update('linkedinUrl')} placeholder="https://linkedin.com/in/you" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Portfolio website">
                <input className="field" value={form.portfolioUrl} onChange={update('portfolioUrl')} placeholder="https://your-site.dev" />
              </Field>
            </div>
          </div>

          <button type="submit" className="mt-4 btn-primary" disabled={saving}>
            {saving ? <Spinner size={15} /> : null} Save profile
          </button>
        </div>
      </form>

      <section className="card card-pad">
        <h2 className="section-title">Skills</h2>
        <p className="mt-1 text-xs text-slate-500">
          Teaching skills power the skill exchange matches. Learning goals help the system find the right partner.
        </p>
        <div className="grid gap-5 mt-4 sm:grid-cols-2">
          <SkillEditor
            title="Skills I can teach"
            type="TEACH"
            skills={user.teachSkills}
            value={skillName.TEACH}
            suggestions={suggestions}
            busy={busySkill}
            onChange={(value) => searchSkills({ type: 'TEACH', name: value })}
            onAdd={() => addSkill('TEACH')}
            onRemove={(skillId) => removeSkill(skillId, 'TEACH')}
          />
          <SkillEditor
            title="Skills I want to learn"
            type="LEARN"
            skills={user.learnSkills}
            value={skillName.LEARN}
            suggestions={suggestions}
            busy={busySkill}
            onChange={(value) => searchSkills({ type: 'LEARN', name: value })}
            onAdd={() => addSkill('LEARN')}
            onRemove={(skillId) => removeSkill(skillId, 'LEARN')}
          />
        </div>
      </section>
    </div>
  )
}

function SkillEditor({ title, skills, value, suggestions, busy, onChange, onAdd, onRemove }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide uppercase text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span key={skill.id} className="chip gap-1.5 bg-[#EEF4F7]">
            {skill.name}
            <button type="button" onClick={() => onRemove(skill.id)} aria-label={`Remove ${skill.name}`}>
              <X size={12} />
            </button>
          </span>
        ))}
        {skills.length === 0 ? <span className="text-xs text-slate-400">No skills added.</span> : null}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onAdd()
        }}
        className="flex gap-2 mt-3"
      >
        <input
          list={`skills-${title}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. Python"
          className="py-2 text-xs field"
          maxLength={80}
        />
        <datalist id={`skills-${title}`}>
          {suggestions.map((name) => <option key={name} value={name} />)}
        </datalist>
        <button type="submit" className="px-0 rounded-lg btn-primary h-9 w-9 shrink-0" disabled={busy || !value.trim()}>
          {busy ? <Spinner size={14} /> : <Plus size={16} />}
        </button>
      </form>
    </div>
  )
}