import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ImagePlus, Star, Trash2, X } from 'lucide-react'
import type { Product } from '../../lib/types'
import * as api from './api'
import s from './admin.module.css'

export type Action = { type: 'add'; product?: never } | { type: 'edit' | 'delete'; product: Product }
type Photo = { url: string; file?: File }
type Props = {
  action: Action
  categories: string[]
  onClose: () => void
  onComplete: (updated?: Product) => void
  onExpired: () => void
}

// Leave room in Vercel's request limit for five photos and the product form.
async function preparePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Use a JPG, PNG or WebP photo.')
  }
  if (file.size <= 750_000) return file
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    for (const edge of [1600, 1200, 900]) {
      const ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.85),
      )
      if (blob && blob.size <= 750_000) return new File([blob], file.name, { type: blob.type })
    }
    throw new Error('This photo is too large. Try a smaller image.')
  } finally {
    bitmap.close()
  }
}

export default function ProductDialog({ action, categories, onClose, onComplete, onExpired }: Props) {
  const { type, product } = action
  const modal = useRef<HTMLDialogElement>(null)
  const dirty = useRef(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState<Photo[]>(() => product?.images.map((url) => ({ url })) || [])
  const [custom, setCustom] = useState(!categories.length)
  const previewUrls = useRef(new Set<string>())

  useEffect(() => {
    const dialog = modal.current!
    const urls = previewUrls.current
    dialog.showModal()
    return () => {
      dialog.close()
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  function close() {
    if (!busy && (!dirty.current || confirm('Discard unsaved changes?'))) onClose()
  }

  async function addPhotos(files: File[]) {
    if (busy || !files.length) return
    if (files.length + photos.length > 5) {
      setError('You can add up to five photos per product.')
      return
    }
    setError('')
    setBusy('Preparing photos…')
    try {
      const uploads: File[] = []
      for (const file of files) uploads.push(await preparePhoto(file))
      const added = uploads.map((file) => {
        const url = URL.createObjectURL(file)
        previewUrls.current.add(url)
        return { file, url }
      })
      setPhotos([...photos, ...added])
      dirty.current = true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open this photo.')
    } finally {
      setBusy('')
    }
  }

  function removePhoto(photo: Photo) {
    if (previewUrls.current.delete(photo.url)) URL.revokeObjectURL(photo.url)
    setPhotos(photos.filter((p) => p !== photo))
    dirty.current = true
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(type === 'delete' ? 'Deleting…' : 'Saving…')
    try {
      if (type === 'delete') {
        await api.deleteProduct(product.id)
        onComplete()
        return
      }
      const input = new FormData(event.currentTarget)
      const value = (key: string) => String(input.get(key) || '').trim()
      if (!value('name') || !value('category')) {
        setError('Enter a product name and category.')
        return
      }
      const data = new FormData()
      let index = 0
      const images = photos.map((photo) => {
        if (!photo.file) return photo.url
        data.append('photos', photo.file)
        return '@' + index++
      })
      data.append(
        'product',
        JSON.stringify({
          id: product?.id,
          name: value('name'),
          category: value('category'),
          price: Number(value('price')),
          stock: value('stock') ? Number(value('stock')) : null,
          description: value('description'),
          images,
        }),
      )
      const result = await api.saveProduct(data, type === 'edit')
      onComplete(result.product)
    } catch (e) {
      if (e instanceof api.RequestError && e.status === 401) onExpired()
      else setError(api.message(e))
    } finally {
      setBusy('')
    }
  }

  const heading = type === 'add' ? 'Add product' : type === 'edit' ? 'Edit product' : 'Delete product'
  return (
    <dialog
      ref={modal}
      className={type === 'delete' ? s.confirm : s.editor}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <form
        onSubmit={submit}
        onChange={() => {
          dirty.current = true
        }}
      >
        <div className={s.dialogHeader}>
          <h2 id="dialog-title">{heading}</h2>
          <button className={s.icon} type="button" disabled={!!busy} onClick={close} aria-label="Close">
            <X size={19} />
          </button>
        </div>
        {type === 'delete' ? (
          <p className={s.deleteCopy}>
            Permanently delete <strong>{product.name}</strong> and its photos from the catalogue? This
            cannot be undone.
          </p>
        ) : (
          <div className={s.scrollBody}>
            <fieldset className={s.form} disabled={!!busy}>
              <label className={s.field}>
                Product name
                <input autoFocus name="name" defaultValue={product?.name} required maxLength={120} />
              </label>
              <div className={s.field}>
                <div className={s.fieldTitle}>
                  <label htmlFor="category">Category</label>
                  {!!categories.length && (
                    <button type="button" className={s.textButton} onClick={() => setCustom(!custom)}>
                      {custom ? 'Choose existing' : '+ New category'}
                    </button>
                  )}
                </div>
                {custom ? (
                  <input
                    name="category"
                    id="category"
                    required
                    maxLength={64}
                    placeholder="New category name"
                  />
                ) : (
                  <select name="category" id="category" required defaultValue={product?.category || ''}>
                    <option value="" disabled>
                      Choose category
                    </option>
                    {categories.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className={s.pair}>
                <label className={s.field}>
                  Price (₹)
                  <input
                    type="number"
                    name="price"
                    defaultValue={product?.price}
                    required
                    inputMode="decimal"
                    min={0}
                    max={99999999}
                    step="0.01"
                    placeholder="0.00"
                  />
                </label>
                <label className={s.field}>
                  Stock
                  <input
                    type="number"
                    name="stock"
                    defaultValue={product?.stock ?? ''}
                    inputMode="numeric"
                    min={0}
                    max={999999}
                    placeholder="Untracked"
                  />
                </label>
              </div>
              <label className={s.field}>
                Description
                <textarea
                  name="description"
                  defaultValue={product?.description}
                  maxLength={5000}
                  rows={4}
                  placeholder="Materials, sizes, colours and order details"
                />
              </label>
              <div className={s.field}>
                <div className={s.fieldTitle}>
                  Product photos <span className={s.muted}>{photos.length} / 5</span>
                </div>
                {!!photos.length && (
                  <div className={s.photos}>
                    {photos.map((photo, i) => (
                      <div className={s.photo} key={photo.url}>
                        <img src={photo.url} alt={'Product photo ' + (i + 1)} />
                        <button
                          className={s.photoRemove}
                          aria-label={'Remove photo ' + (i + 1)}
                          type="button"
                          onClick={() => removePhoto(photo)}
                        >
                          <X size={15} />
                        </button>
                        {i === 0 ? (
                          <span>Cover</span>
                        ) : (
                          <button
                            className={s.cover}
                            title="Make cover"
                            aria-label={'Make photo ' + (i + 1) + ' the cover'}
                            type="button"
                            onClick={() => {
                              setPhotos([photo, ...photos.filter((p) => p !== photo)])
                              dirty.current = true
                            }}
                          >
                            <Star size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {photos.length < 5 && (
                  <label
                    className={s.upload}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault()
                      void addPhotos(Array.from(event.dataTransfer.files))
                    }}
                  >
                    <ImagePlus size={18} />
                    <span>
                      Add photos <small>JPG, PNG or WebP</small>
                    </span>
                    <input
                      type="file"
                      multiple
                      aria-label="Add photos"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        void addPhotos(Array.from(event.target.files || []))
                        event.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>
            </fieldset>
          </div>
        )}
        {error && (
          <p className={s.alert} role="alert">
            {error}
          </p>
        )}
        <div className={s.dialogFooter}>
          <button type="button" className={s.secondary} onClick={close} disabled={!!busy}>
            Cancel
          </button>
          <button className={type === 'delete' ? s.danger : s.primary} type="submit" disabled={!!busy}>
            {type === 'delete' && <Trash2 size={17} />}
            {busy || (type === 'edit' ? 'Save changes' : heading)}
          </button>
        </div>
      </form>
    </dialog>
  )
}
