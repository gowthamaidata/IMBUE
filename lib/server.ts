import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ApiError, database, mode } from './server-auth'
import seed from './products.json'
import type { Product } from './types'

const root = join(process.cwd(), '.imbue')
const catalog = join(root, 'products.json')
const bucket = 'imbue-photos'
const columns = 'id,name,category,price,description,stock,images'
const fileNamePattern = /^[a-f0-9-]{36}\.webp$/
type Db = SupabaseClient | null

export async function getProducts(): Promise<Product[]> {
  if (mode === 'supabase') {
    const { data, error } = await database()
      .from('products')
      .select(columns)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  }
  if (mode === 'disabled') return seed
  try {
    return JSON.parse(await readFile(catalog, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return seed
  }
}

export async function localPhoto(name: string) {
  if (mode !== 'local' || !fileNamePattern.test(name)) return null
  try {
    return await readFile(join(root, name))
  } catch {
    return null
  }
}

async function savePhoto(db: Db, file: File) {
  const name = randomUUID() + '.webp'
  let bytes: Buffer
  try {
    const input = sharp(await file.arrayBuffer(), { limitInputPixels: 32_000_000 })
    const { format, pages } = await input.metadata()
    if (!['jpeg', 'png', 'webp'].includes(format) || (pages ?? 1) > 1) throw new Error()
    bytes = await input
      .rotate()
      .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer()
  } catch {
    throw new ApiError('Upload a valid JPEG, PNG or WebP image up to 32 megapixels.')
  }
  if (db) {
    const storage = db.storage.from(bucket)
    const { error } = await storage.upload(name, bytes, {
      contentType: 'image/webp',
      cacheControl: '31536000',
    })
    if (error) throw error
    return storage.getPublicUrl(name).data.publicUrl
  }
  await mkdir(root, { recursive: true, mode: 0o700 })
  await writeFile(join(root, name), bytes)
  return '/api/photos/' + name
}

async function removePhotos(db: Db, urls: string[]) {
  const names = urls.map((url) => url.split('/').pop()!).filter((name) => fileNamePattern.test(name))
  if (!names.length) return
  try {
    if (db) {
      const { error } = await db.storage.from(bucket).remove(names)
      if (error) throw error
    } else {
      await Promise.all(names.map((name) => unlink(join(root, name))))
    }
  } catch {
    console.warn('Photo cleanup needed in', bucket, names)
  }
}

function validId(id: unknown): string {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(id))
    throw new ApiError('Invalid product ID.')
  return id
}

function parseInput(form: FormData, creating: boolean) {
  let input
  try {
    input = JSON.parse(String(form.get('product')))
    if (!input || typeof input !== 'object') throw new Error()
  } catch {
    throw new ApiError('Invalid product data.')
  }
  function field(value: unknown, label: string, limit: number, required = true) {
    if (
      typeof value !== 'string' ||
      (required && !value.trim()) ||
      value.trim().length > limit ||
      value.includes('\0')
    ) {
      throw new ApiError('Check the product ' + label + '.')
    }
    return value.trim()
  }
  const { price, stock, images } = input
  if (typeof price !== 'number' || price < 0 || price > 99999999 || price !== Number(price.toFixed(2))) {
    throw new ApiError('Enter a valid price in rupees.')
  }
  if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0 || stock > 999999)) {
    throw new ApiError('Enter a valid stock quantity or leave it blank.')
  }
  const files = form.getAll('photos')
  if (
    !Array.isArray(images) ||
    images.length > 5 ||
    new Set(images).size !== images.length ||
    images.some((image) => typeof image !== 'string') ||
    !files.every((file, index): file is File => file instanceof File && images.includes('@' + index)) ||
    files.reduce((sum, file) => sum + file.size, 0) > 4_000_000
  ) {
    throw new ApiError('Use up to five photos, 4 MB total.')
  }
  const product: Product = {
    id: creating ? randomUUID() : validId(input.id),
    name: field(input.name, 'name', 120),
    category: field(input.category, 'category', 64),
    description: field(input.description, 'description', 5000, false),
    price,
    stock,
    images,
  }
  return { product, files }
}

const conflict = () => new ApiError('The product changed. Refresh and try again.', 409)
async function previous(db: Db, id: string) {
  if (!db) {
    const item = (await getProducts()).find((product) => product.id === id)
    if (!item) throw conflict()
    return { images: item.images, revision: 0 }
  }
  const { error, data } = await db.from('products').select('images,revision').eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) throw conflict()
  return { images: data.images as string[], revision: data.revision as number }
}

// A single local instance owns this file. Serialize the full edit, including image cleanup.
let pending = Promise.resolve()
function withWrite<T>(db: Db, work: () => Promise<T>) {
  if (db) return work()
  if (mode !== 'local') throw new ApiError('Administration is disabled.', 503)
  const operation = pending.then(work)
  pending = operation.then(
    () => {},
    () => {},
  )
  return operation
}

async function writeLocal(id: string, product?: Product) {
  const rows = await getProducts()
  const updated = rows.filter((item) => item.id !== id)
  if (product) {
    const position = rows.findIndex((item) => item.id === id)
    updated.splice(Math.max(0, position), 0, product)
  } else if (updated.length === rows.length) throw conflict()
  await mkdir(root, { recursive: true, mode: 0o700 })
  const temp = join(root, randomUUID() + '.tmp')
  await writeFile(temp, JSON.stringify(updated, null, 2))
  await rename(temp, catalog)
}

export async function saveProduct(db: Db, form: FormData, creating: boolean) {
  return withWrite(db, async () => {
    const { product, files } = parseInput(form, creating)
    const old = creating ? { images: [] as string[], revision: 0 } : await previous(db, product.id)
    const added: string[] = []
    try {
      for (const [i, value] of product.images.entries()) {
        if (old.images.includes(value)) continue
        if (!/^@[0-4]$/.test(value) || !files[Number(value[1])])
          throw new ApiError('Invalid photo selection.')
        const url = await savePhoto(db, files[Number(value[1])])
        added.push(url)
        product.images[i] = url
      }
      if (db) {
        const table = db.from('products')
        const query = creating
          ? table.insert(product)
          : table
              .update({ ...product, revision: old.revision + 1 })
              .eq('id', product.id)
              .eq('revision', old.revision)
        const { error, data } = await query.select('id').maybeSingle()
        if (error) throw error
        if (!data) throw conflict()
      } else await writeLocal(product.id, product)
    } catch (error) {
      await removePhotos(db, added)
      throw error
    }
    await removePhotos(
      db,
      old.images.filter((url) => !product.images.includes(url)),
    )
    return product
  })
}

export async function deleteProduct(db: Db, id: string) {
  return withWrite(db, async () => {
    const old = await previous(db, validId(id))
    if (db) {
      const { data, error } = await db
        .from('products')
        .delete()
        .eq('id', id)
        .eq('revision', old.revision)
        .select('id')
        .maybeSingle()
      if (error) throw error
      if (!data) throw conflict()
    } else await writeLocal(id)
    await removePhotos(db, old.images)
  })
}
