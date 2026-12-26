import { getProducts } from '@/lib/server'
import Store from '@/components/Store'
import './shop.css'
import './cinema.css'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const products = await getProducts()
  return <Store products={products} />
}
