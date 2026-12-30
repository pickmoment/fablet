export function manualChunks(id: string) {
  if (id.includes('node_modules')) {
    if (id.includes('/zod/')) return 'schema'
    if (id.includes('lucide-react')) return 'icons'
    if (/\/(react|react-dom|scheduler)\//.test(id)) return 'react'
  }
}
