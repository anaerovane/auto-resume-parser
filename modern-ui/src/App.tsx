import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import './App.css'
import './index.css'

// 布局组件
// import Header from './components/layout/Header' // 每个页面单独导入
// import ProgressTracker from './components/layout/ProgressTracker' // 暂未使用

// 页面组件
import ResumeParserPage from './pages/ResumeParser'
import ResumeAIPage from './pages/ResumeAI'
import ResumeScreeningPage from './pages/ResumeScreening'
import SettingsPage from './pages/Settings'

// 基础布局组件
const Layout = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-gray-50 flex flex-col">
    {children}
  </div>
)

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/resume-parser" replace />} />
          <Route path="/resume-parser" element={<ResumeParserPage />} />
          <Route path="/resume-ai" element={<ResumeAIPage />} />
          <Route path="/resume-screening" element={<ResumeScreeningPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#374151',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              borderRadius: '8px',
              padding: '16px',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </Layout>
    </Router>
  )
}

export default App