'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FileText, CreditCard, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Overview', exact: true },
  { href: '/dashboard/contracts', icon: FileText, label: 'Contracts', exact: false },
  { href: '/dashboard/billing', icon: CreditCard, label: 'Billing', exact: false },
  { href: '/dashboard/settings', icon: Settings, label: 'Settings', exact: false },
]

export function NavLinks() {
  const pathname = usePathname()

  return (
    <nav className="flex-1 p-3 space-y-0.5">
      {navItems.map(({ href, icon: Icon, label, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              isActive
                ? 'bg-indigo-50 text-indigo-700 font-medium'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 flex-shrink-0',
                isActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'
              )}
            />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
