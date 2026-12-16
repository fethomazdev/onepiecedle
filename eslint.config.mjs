import { FlatCompat } from '@eslint/eslintrc'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const compat = new FlatCompat({ baseDirectory: __dirname })

const eslintConfig = [
  {
    ignores: ['.next/**', 'node_modules/**', 'docs/**'],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    // Local avatars use <img> deliberately because next.config.ts sets images.unoptimized = true.
    rules: {
      '@next/next/no-img-element': 'off',
    },
  },
]

export default eslintConfig
