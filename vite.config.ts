import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Automatically use /repo-name/ as base on GitHub Actions, '/' locally
const base = process.env.GITHUB_REPOSITORY
  ? `/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`
  : '/'

export default defineConfig({
  plugins: [react()],
  base,
})
