import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderKanban, ImagePlus, Loader2, X } from 'lucide-react'
import { Avatar } from './ui'
import { postApi, uploadApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function PostComposer({ onPosted }) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState('PUBLIC')
  const [images, setImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [posting, setPosting] = useState(false)
  const fileRef = useRef(null)

  const upload = async (file) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Choose a JPEG, PNG, WEBP or GIF image')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('The image must be 5 MB or smaller')
      return
    }
    setUploading(true)
    try {
      const { data } = await uploadApi.image(file)
      setImages((current) => [...current, data.url].slice(0, 4))
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!content.trim() && images.length === 0) return
    setPosting(true)
    try {
      await postApi.create({ content: content.trim() || 'Shared a photo', visibility, images })
      setContent('')
      setImages([])
      toast.success('Post published')
      onPosted?.()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not publish the post')
    } finally {
      setPosting(false)
    }
  }

  return (
    <form onSubmit={submit} className="card card-pad">
      <div className="flex items-start gap-3">
        <Avatar user={user} size={42} />
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={2}
          maxLength={3000}
          placeholder="Share an update, ask for help, or post a project request"
          className="min-h-[46px] w-full resize-none rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-navy focus:ring-2 focus:ring-navy/10"
          aria-label="Post text"
        />
      </div>

      {images.length ? (
        <div className="mt-3 flex flex-wrap gap-2 pl-[54px]">
          {images.map((url) => (
            <div key={url} className="relative">
              <img src={url} alt="Upload preview" className="h-20 w-24 rounded-lg border border-line object-cover" />
              <button
                type="button"
                onClick={() => setImages((current) => current.filter((item) => item !== url))}
                className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-white"
                aria-label="Remove image"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-3 pl-1">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(event) => upload(event.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading || images.length >= 4}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-cream disabled:opacity-50"
        >
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} className="text-[#2F6BEA]" />}
          Image
        </button>
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-cream"
        >
          <FolderKanban size={15} className="text-[#2F6BEA]" />
          Project
        </button>
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value)}
          className="ml-auto rounded-lg border border-line bg-white px-2 py-1.5 text-xs text-slate-600"
          aria-label="Post visibility"
        >
          <option value="PUBLIC">Public</option>
          <option value="CONNECTIONS_ONLY">Connections</option>
          <option value="PRIVATE">Private</option>
        </select>
        <button type="submit" className="btn-primary ml-1 px-4 py-1.5" disabled={posting || (!content.trim() && !images.length)}>
          {posting ? <Loader2 size={14} className="animate-spin" /> : null}
          Post
        </button>
      </div>
    </form>
  )
}
