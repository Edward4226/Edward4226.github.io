import { getSearchEntries } from '@/lib/search-entries'

export async function GET() {
  return new Response(JSON.stringify(await getSearchEntries()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
