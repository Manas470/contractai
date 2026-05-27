import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: 'ContractAI — AI-Powered Contract Review', template: '%s | ContractAI' },
  description: 'Review contracts in minutes with GPT-4o. Instant risk scoring, clause extraction, and redline suggestions.',
  keywords: ['contract review', 'AI legal', 'contract analysis', 'risk scoring', 'legal tech'],
  authors: [{ name: 'ContractAI' }],
  openGraph: {
    title: 'ContractAI — AI-Powered Contract Review',
    description: 'Review contracts in minutes. Instant risk scoring, clause extraction, redline suggestions.',
    type: 'website',
    url: 'https://contractai.io',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ContractAI — AI-Powered Contract Review',
    description: 'Review contracts in minutes with GPT-4o.',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#4f46e5',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
