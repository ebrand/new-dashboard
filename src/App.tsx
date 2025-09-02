import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { DeviceModeProvider, useDeviceMode } from './contexts/DeviceModeContext'
import Dashboard from './components/Dashboard'
import Sidebar from './components/Sidebar'
import Auth from './components/Auth'
import AuthCallback from './components/AuthCallback'
import EmployeeMetricsHeatmap from './components/EmployeeMetricsHeatmap'
import UserProfile from './components/UserProfile'
import FieldServiceDashboard from './components/FieldServiceDashboard'
import DetailedLineCleaningDashboard from './components/DetailedLineCleaningDashboard'
import UserManagementDashboard from './components/UserManagementDashboard'
import EmployeeManagement from './components/EmployeeManagement'
import CustomerManagement from './components/CustomerManagement'
import ItemManagement from './components/ItemManagement'
import SalesOverview from './components/SalesOverview'
import SalesByRep from './components/SalesByRep'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">🍺</span>
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brewery-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />
  }

  return <>{children}</>
}

function DashboardLayout() {
  const [currentView, setCurrentView] = useState('dashboard')
  const { isIpadMode } = useDeviceMode()

  useEffect(() => {
    const handleNavigate = (event: CustomEvent) => {
      setCurrentView(event.detail)
    }

    window.addEventListener('navigate', handleNavigate as EventListener)
    
    return () => {
      window.removeEventListener('navigate', handleNavigate as EventListener)
    }
  }, [])

  const renderContent = () => {
    switch (currentView) {
      case 'employee-metrics':
        return <EmployeeMetricsHeatmap />
      case 'profile':
        return <UserProfile />
      case 'batches':
        return <div className="p-6"><h2 className="text-2xl font-bold">Batches - Coming Soon</h2></div>
      case 'field-service':
        return <FieldServiceDashboard />
      case 'line-cleanings':
        return <DetailedLineCleaningDashboard />
      case 'user-management':
        return <UserManagementDashboard />
      case 'employees':
        return <EmployeeManagement />
      case 'customers':
        return <CustomerManagement />
      case 'products':
        return <ItemManagement />
      case 'sales':
        return <SalesOverview />
      case 'sales-by-rep':
        return <SalesByRep />
      case 'dashboard':
      default:
        return <Dashboard />
    }
  }

  const backgroundClass = currentView === 'employee-metrics' 
    ? 'bg-gradient-to-br from-gray-50 to-gray-100'
    : 'bg-gray-50'

  return (
    <div className={`min-h-screen ${backgroundClass}`} data-app-container>
      <div className="flex h-screen">
        <Sidebar currentView={currentView} onViewChange={setCurrentView} />
        <main className={`flex-1 ${isIpadMode ? 'ml-16' : 'ml-64'} overflow-y-auto transition-all duration-300`}>
          <div className={currentView === 'employee-metrics' || currentView === 'profile' || currentView === 'sales' ? '' : 'p-6'}>
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  )
}

function AppContent() {
  return (
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route path="/authenticate" element={<AuthCallback />} />
      <Route 
        path="/" 
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        } 
      />
    </Routes>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <DeviceModeProvider>
          <AppContent />
        </DeviceModeProvider>
      </AuthProvider>
    </Router>
  )
}

export default App
