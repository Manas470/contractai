import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Shield, LogOut } from 'lucide-react'
import { NavLinks } from '@/components/dashboard/NavLinks'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Get org + subscription
  const { data: membership } = await supabase
    .from('org_members')
    .select('role, organizations(name, plan, review_count, review_limit)')
    .eq('user_id', user.id)
    .single()

  const org = (membership as any)?.organizations

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 border-r bg-white flex flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 px-5 border-b">
          <Shield className="h-6 w-6 text-indigo-600" />
          <span className="font-bold text-gray-900">ContractAI</span>
        </div>

        {/* Nav — client component for active state */}
        <NavLinks />

        {/* Usage meter */}
        {org && (
          <div className="m-3 rounded-lg border bg-gray-50 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600">Reviews used</span>
              <span className="text-xs text-gray-500">
                {org.review_count}/{typeof org.review_limit === 'number' ? org.review_limit : '∞'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${Math.min(100, (org.review_count / org.review_limit) * 100)}%` }}
              />
            </div>
            {org.plan === 'free' && (
              <Link
                href="/dashboard/billing"
                className="mt-2 block text-center text-xs text-indigo-600 font-medium hover:underline"
              >
                Upgrade for more →
              </Link>
            )}
          </div>
        )}

        {/* User */}
        <div className="border-t p-3">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2">
            <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-medium text-indigo-700">
              {user.email?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-900 truncate">{user.email}</p>
              <p className="text-xs text-gray-500 capitalize">{org?.plan ?? 'free'} plan</p>
            </div>
          </div>
          <form action="/auth/signout" method="POST">
            <button
              type="submit"
              className="mt-1 w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
