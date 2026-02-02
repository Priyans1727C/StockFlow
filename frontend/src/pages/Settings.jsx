import { useState } from 'react'
import SectionCard from '../components/SectionCard.jsx'

function Settings() {
  const [activeTab, setActiveTab] = useState('general')

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            System Configuration
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <nav className="space-y-1">
            {[
              { id: 'general', label: 'General', icon: '⚙️' },
              { id: 'notifications', label: 'Notifications', icon: '🔔' },
              { id: 'security', label: 'Security', icon: '🔒' },
              { id: 'integrations', label: 'Integrations', icon: '🔌' },
              { id: 'billing', label: 'Billing', icon: '💳' },
              { id: 'team', label: 'Team', icon: '👥' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="lg:col-span-3">
          {activeTab === 'general' && (
            <SectionCard title="General Settings">
              <form className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Company Name
                  </label>
                  <input
                    type="text"
                    defaultValue="Web Inventory"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Currency
                    </label>
                    <select className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400">
                      <option>USD - US Dollar</option>
                      <option>EUR - Euro</option>
                      <option>GBP - British Pound</option>
                      <option>NGN - Nigerian Naira</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Timezone
                    </label>
                    <select className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400">
                      <option>UTC (GMT+0)</option>
                      <option>Africa/Lagos (GMT+1)</option>
                      <option>America/New_York (GMT-5)</option>
                      <option>Europe/London (GMT+0)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Default Language
                  </label>
                  <select className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400">
                    <option>English</option>
                    <option>French</option>
                    <option>Spanish</option>
                    <option>Arabic</option>
                  </select>
                </div>
                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </SectionCard>
          )}

          {activeTab === 'notifications' && (
            <SectionCard title="Notification Preferences">
              <div className="space-y-4">
                {[
                  {
                    title: 'Low Stock Alerts',
                    description: 'Get notified when products reach reorder level',
                  },
                  {
                    title: 'New Purchase Orders',
                    description: 'Receive alerts for incoming purchase orders',
                  },
                  {
                    title: 'Sales Order Updates',
                    description: 'Notifications for new and updated sales orders',
                  },
                  {
                    title: 'System Updates',
                    description: 'Important system announcements and updates',
                  },
                  {
                    title: 'Daily Summary',
                    description: 'Daily email digest of inventory activity',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.description}</p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input type="checkbox" defaultChecked className="peer sr-only" />
                      <div className="peer h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-slate-900 peer-checked:after:translate-x-5"></div>
                    </label>
                  </div>
                ))}
                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Save Preferences
                  </button>
                </div>
              </div>
            </SectionCard>
          )}

          {activeTab === 'security' && (
            <SectionCard title="Security Settings">
              <form className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Current Password
                  </label>
                  <input
                    type="password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="Enter current password"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      New Password
                    </label>
                    <input
                      type="password"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                      placeholder="Enter new password"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Two-Factor Authentication
                      </p>
                      <p className="text-xs text-slate-500">
                        Add extra security to your account
                      </p>
                    </div>
                    <button
                      type="button"
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Enable
                    </button>
                  </div>
                </div>
                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            </SectionCard>
          )}

          {activeTab === 'integrations' && (
            <SectionCard title="Third-Party Integrations">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { name: 'QuickBooks', status: 'Connected', icon: '💼' },
                  { name: 'Shopify', status: 'Not Connected', icon: '🛍️' },
                  { name: 'Stripe', status: 'Connected', icon: '💳' },
                  { name: 'Slack', status: 'Not Connected', icon: '💬' },
                  { name: 'Gmail', status: 'Connected', icon: '📧' },
                  { name: 'Zapier', status: 'Not Connected', icon: '⚡' },
                ].map((integration, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-xl">
                        {integration.icon}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {integration.name}
                        </p>
                        <p
                          className={`text-xs ${
                            integration.status === 'Connected'
                              ? 'text-emerald-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {integration.status}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`rounded-xl px-4 py-2 text-sm font-medium ${
                        integration.status === 'Connected'
                          ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {integration.status === 'Connected' ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {activeTab === 'billing' && (
            <SectionCard title="Billing Information">
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-700 p-6 text-white">
                  <p className="text-sm opacity-75">Current Plan</p>
                  <p className="mt-1 text-2xl font-semibold">Professional</p>
                  <p className="mt-4 text-3xl font-bold">$49/month</p>
                  <p className="mt-1 text-sm opacity-75">Billed monthly • Renews Feb 28, 2026</p>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Payment Method</p>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                        💳
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">•••• 4242</p>
                        <p className="text-xs text-slate-500">Expires 12/2026</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="text-sm font-medium text-slate-600 hover:text-slate-900"
                    >
                      Update
                    </button>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    className="rounded-xl border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View Invoices
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Upgrade Plan
                  </button>
                </div>
              </div>
            </SectionCard>
          )}

          {activeTab === 'team' && (
            <SectionCard title="Team Management">
              <div className="space-y-4">
                {[
                  { name: 'Amina Musa', email: 'amina@webinventory.com', role: 'Admin' },
                  { name: 'Ibrahim Yusuf', email: 'ibrahim@webinventory.com', role: 'Staff' },
                  { name: 'Fatima Ahmed', email: 'fatima@webinventory.com', role: 'Staff' },
                ].map((member, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                        {member.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-purple-100 px-2 py-1 text-xs font-semibold text-purple-700">
                        {member.role}
                      </span>
                      <button
                        type="button"
                        className="text-slate-500 hover:text-slate-900"
                      >
                        ✏️
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Invite Team Member
                  </button>
                </div>
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  )
}

export default Settings
