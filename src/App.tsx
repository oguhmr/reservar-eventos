import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { FamilyProvider } from './context/FamilyContext'
import Login from './pages/Login'
import AdminDashboard from './pages/admin/AdminDashboard'
import FamilyDashboard from './pages/family/FamilyDashboard'

// Placeholder components if files don't exist yet, but I'll create them soon.
// Actually, I should create the page files first or just import them and let it fail if I run it, 
// but since I'm writing code, I'll create Login.tsx in the next step.
// For now, I'll keep the imports and create the files.

function App() {
  return (
    <AuthProvider>
      <FamilyProvider>
        <Router>
          <div className="min-h-screen bg-pastel-green font-sans text-gray-800">
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin/*" element={<AdminDashboard />} />
              <Route path="/family/*" element={<FamilyDashboard />} />
            </Routes>
          </div>
        </Router>
      </FamilyProvider>
    </AuthProvider>
  )
}

export default App
