import { useEffect, useState } from 'react'
import { Layout, TABS, type TabKey } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { AuthProvider } from './lib/auth'
import AssessmentsPage from './pages/Assessments'
import CouncilPage from './pages/Council'
import LostFoundPage from './pages/LostFound'
import MealsPage from './pages/Meals'
import SuggestionsPage from './pages/Suggestions'

function readTab(): TabKey {
  const hash = window.location.hash.replace(/^#\/?/, '')
  const found = TABS.find((tab) => tab.key === hash)
  return found ? found.key : 'assessments'
}

export default function App() {
  const [tab, setTab] = useState<TabKey>(readTab)

  useEffect(() => {
    const onHashChange = () => {
      setTab(readTab())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (key: TabKey) => {
    if (window.location.hash !== `#/${key}`) window.location.hash = `#/${key}`
    setTab(key)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <AuthProvider>
      <ToastProvider>
        <Layout tab={tab} onNavigate={navigate}>
          {tab === 'assessments' && <AssessmentsPage />}
          {tab === 'council' && <CouncilPage />}
          {tab === 'meals' && <MealsPage />}
          {tab === 'lost-found' && <LostFoundPage />}
          {tab === 'suggestions' && <SuggestionsPage />}
        </Layout>
      </ToastProvider>
    </AuthProvider>
  )
}
