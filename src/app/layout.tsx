import { Inter } from 'next/font/google'

import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Onepiecedle',
  description: 'Adivinhe o personagem diário de One Piece!',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='pt-BR'>
      <body className={`${inter.className} min-h-screen bg-white text-zinc-900 antialiased`}>
        {children}
      </body>
    </html>
  )
}
