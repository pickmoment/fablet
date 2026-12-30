import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

// Ship the notices with the compiled app even when only dist/ is published.
export function notices(): Plugin {
  return {
    name: 'runtime-licenses',
    apply: 'build',
    generateBundle() {
      const source = ['react', 'react-dom', 'scheduler', 'lucide-react', 'zod', 'workbox-core']
        .map((name) => name + '\n\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
        .join('\n\n')
      this.emitFile({ type: 'asset', fileName: 'licenses.txt', source })
    },
  }
}
