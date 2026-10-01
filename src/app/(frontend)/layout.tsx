import React from 'react'
import { Anton, Source_Serif_4, Space_Mono } from 'next/font/google'
import './styles.css'
import { Header } from '@/components/Header'

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })
const mono = Space_Mono({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-spacemono' })

export const metadata = {
  title: 'MtaaKaskazini',
  description: 'Sports, tech and the people behind the stories.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <Header />
        <main className="mx-auto max-w-[1400px] px-4 md:px-8">{children}</main>
      </body>
    </html>
  )
}