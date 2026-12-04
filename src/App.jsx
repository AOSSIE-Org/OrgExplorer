import React from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AppProvider } from './context/AppContext'
import { ThemeProvider } from './context/ThemeContext'
import Navbar          from './components/Navbar'
import RateLimitBanner from './components/RateLimitBanner'
import HomePage        from './pages/HomePage'
import OverviewPage    from './pages/OverviewPage'
import RepositoriesPage from './pages/RepositoriesPage'
import PullRequestsPage from './pages/PullRequestsPage'
import ContributorsPage from './pages/ContributorsPage'
import ContributorProfilePage from './pages/ContributorProfilePage'
import NetworkPage     from './pages/NetworkPage'
import AnalyticsPage   from './pages/AnalyticsPage'
import GovernancePage  from './pages/GovernancePage'
import SettingsPage    from './pages/SettingsPage'
import Footer from './components/layout/Footer'
import Support from './pages/Support'
import RequireAnalysis from './components/RequireAnalysis'
import NotFoundPage from './pages/NotFoundPage'

function Layout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <RateLimitBanner />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />
    </div>
  )
}

function ScrollToTop() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])

  return null
}

function AppContent() {
  return (
    <Layout>
      <ScrollToTop />
      <Routes>
        <Route path="/"             element={<HomePage />} />
        <Route path="/overview"     element={<RequireAnalysis><OverviewPage /></RequireAnalysis>} />
        <Route path="/repositories" element={<RequireAnalysis><RepositoriesPage /></RequireAnalysis>} />
        <Route path="/pull-requests" element={<RequireAnalysis><PullRequestsPage /></RequireAnalysis>} />
        <Route path="/contributors" element={<RequireAnalysis><ContributorsPage /></RequireAnalysis>} />
        <Route path="/contributors/:username" element={<RequireAnalysis><ContributorProfilePage /></RequireAnalysis>} />
        <Route path="/network"      element={<RequireAnalysis><NetworkPage /></RequireAnalysis>} />
        <Route path="/analytics"    element={<RequireAnalysis><AnalyticsPage /></RequireAnalysis>} />
        <Route path="/governance"   element={<RequireAnalysis><GovernancePage /></RequireAnalysis>} />
        <Route path="/settings"     element={<SettingsPage />} />
        <Route path="/support-us"      element={<Support />} />
        <Route path="*"             element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ThemeProvider>
  )
}
