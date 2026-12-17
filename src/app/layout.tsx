import { Cinzel, Plus_Jakarta_Sans } from 'next/font/google'

import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import './globals.css'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
})

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-cinzel',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Onepiecedle',
  description: 'Adivinhe o personagem diário de One Piece!',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='pt-BR' className={`${cinzel.variable} ${plusJakartaSans.variable}`}>
      <body className='min-h-screen font-sans text-ink antialiased'>
        {children}
      </body>
    </html>
  )
}
