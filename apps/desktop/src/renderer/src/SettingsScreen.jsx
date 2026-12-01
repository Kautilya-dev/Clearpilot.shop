/* ABOUT THIS FILE
 * Settings screen - a tabbed shell (Account/Answer Template/OpenAI/Styling/Behaviour/
 * Update) rendered by App.jsx. Each tab is its own component file; this file only owns tab
 * switching and the server-managed AI connection notice.
 */
import { useState, useEffect } from 'react'
import AccountTab from './AccountTab'
import AnswerTemplateTab from './AnswerTemplateTab'
import StylingTab from './StylingTab'
import BehaviourTab from './BehaviourTab'
import UpdateTab from './UpdateTab'

const TABS = [
  { key: 'account', label: 'Account' },
  { key: 'template', label: 'Answer Template' },
  { key: 'openai', label: 'AI Connection' },
  { key: 'styling', label: 'Styling' },
  { key: 'behaviour', label: 'Behaviour' },
  { key: 'update', label: 'Update' }
]

function OpenAITab() {
  return (
    <div className="space-y-4">
      <div>
        <p className="block text-sm font-medium text-gray-700 mb-1">OpenAI Realtime</p>
        <p className="text-xs text-gray-500 mb-2">
          ClearPilot securely requests a short-lived Realtime session token from the server when
          you start Speaker or Mic mode. Your long-lived OpenAI API key is never stored in this
          desktop app.
        </p>
      </div>
      <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-800">
        Secure server-managed connection enabled.
      </div>
    </div>
  )
}

export default function SettingsScreen({ user, onProfileUpdated, onAccountDeleted }) {
  const [activeTab, setActiveTab] = useState('account')

  // Account fields (display name, Answer Template preferences) are shared with the web app -
  // the `user` prop is only as fresh as the last login or local save, so every time Settings
  // is opened, pull the latest from the server in case it changed elsewhere. Fails silently on
  // a network hiccup - the possibly-stale prop is still shown rather than nothing.
  useEffect(() => {
    window.clearpilot.refreshCurrentUser().then((res) => {
      if (res.success) onProfileUpdated(res.user)
    })
  }, [])

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="max-w-xl mx-auto px-8 py-10">
        <h1 className="text-2xl font-semibold tracking-tight mb-4">Settings</h1>

        <div className="flex gap-1 mb-6 border-b border-gray-200">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`text-sm px-3 py-2 -mb-px border-b-2 ${
                activeTab === tab.key
                  ? 'border-purple-600 text-purple-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'account' && (
          <AccountTab user={user} onProfileUpdated={onProfileUpdated} onAccountDeleted={onAccountDeleted} />
        )}
        {activeTab === 'template' && <AnswerTemplateTab user={user} onProfileUpdated={onProfileUpdated} />}
        {activeTab === 'openai' && <OpenAITab />}
        {activeTab === 'styling' && <StylingTab />}
        {activeTab === 'behaviour' && <BehaviourTab />}
        {activeTab === 'update' && <UpdateTab />}
      </div>
    </main>
  )
}

/* UPDATES LOG
 * 2026-07-20 - Added the "Update" tab (UpdateTab.jsx) for the new manual auto-update feature.
 */
