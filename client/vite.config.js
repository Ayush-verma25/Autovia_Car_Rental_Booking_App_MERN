import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (mode === 'production' && !env.VITE_BASE_URL) {
    throw new Error('VITE_BASE_URL must be set to the deployed API origin.')
  }

  if (env.VITE_BASE_URL) {
    const apiUrl = new URL(env.VITE_BASE_URL)
    if (!['http:', 'https:'].includes(apiUrl.protocol)) {
      throw new Error('VITE_BASE_URL must use HTTP or HTTPS.')
    }
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
