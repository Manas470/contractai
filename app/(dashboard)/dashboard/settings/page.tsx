import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: membership } = await supabase
    .from('org_members')
    .select('role, organizations(id, name, plan)')
    .eq('user_id', user!.id)
    .single()

  const org = (membership as any)?.organizations

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account and organization preferences.</p>
      </div>

      {/* Profile */}
      <section className="rounded-xl border bg-white p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Profile</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <p className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm text-gray-600">
              {user?.email}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <p className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm text-gray-600">
              {user?.user_metadata?.full_name ?? '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Organization */}
      <section className="rounded-xl border bg-white p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Organization</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Organization name</label>
            <p className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm text-gray-600">
              {org?.name ?? '—'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plan</label>
            <p className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm text-gray-600 capitalize">
              {org?.plan ?? 'free'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your role</label>
            <p className="h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm text-gray-600 capitalize">
              {membership?.role ?? '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Danger zone */}
      <section className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-900 mb-1">Danger zone</h2>
        <p className="text-sm text-red-700 mb-4">
          To delete your account or organization, please contact support at{' '}
          <a href="mailto:support@contractai.app" className="underline">support@contractai.app</a>.
        </p>
      </section>
    </div>
  )
}
