import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useDeviceMode } from '../contexts/DeviceModeContext'

interface SidebarProps {
  currentView: string
  onViewChange: (view: string) => void
}

function Sidebar({ currentView, onViewChange }: SidebarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { user, logout } = useAuth()
  const { deviceMode, setDeviceMode, isIpadMode } = useDeviceMode()

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'sales', label: 'Sales Analytics', icon: '💰' },
    { id: 'customers', label: 'Customers', icon: '🏢' },
    { id: 'employee-metrics', label: 'Employee Metrics', icon: '👥' },
    { id: 'products', label: 'Products', icon: '📦' },
    { id: 'field-service', label: 'Field Service', icon: '🚚' },
    { id: 'line-cleanings', label: 'Line Cleanings', icon: '🧽' },
    { id: 'user-management', label: 'User Management', icon: '🔑' }
  ]

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const getUserInitials = () => {
    if (user?.name?.first_name && user?.name?.last_name) {
      return `${user.name.first_name.charAt(0)}${user.name.last_name.charAt(0)}`.toUpperCase()
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase()
    }
    return 'U'
  }

  const getUserDisplayName = () => {
    if (user?.name?.first_name && user?.name?.last_name) {
      return `${user.name.first_name} ${user.name.last_name}`
    }
    if (user?.email) {
      return user.email
    }
    return 'User'
  }

  return (
    <aside className={`${isIpadMode ? 'w-16' : 'w-64'} bg-white border-r border-gray-200 fixed left-0 top-0 bottom-0 z-30 flex flex-col transition-all duration-300`}>

      {/* Company branding */}
      <div className={`${isIpadMode ? 'px-2 py-4 justify-center' : 'px-4 py-4'} flex items-center space-x-3 border-b border-gray-200`}>
        <div className={`${isIpadMode ? 'w-10 h-10' : 'w-8 h-8'} bg-brewery-600 rounded-lg flex items-center justify-center flex-shrink-0`}>
          <span className={`text-white font-bold ${isIpadMode ? 'text-xl' : 'text-lg'}`}>🍺</span>
        </div>
        {!isIpadMode && (
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900 whitespace-nowrap">(512) Brewing</h1>
            <p className="text-xs text-gray-500">Management System</p>
          </div>
        )}
      </div>

      {/* Navigation menu */}
      <div className="flex-1 overflow-y-auto">
        <div className={`${isIpadMode ? 'pt-2 px-1' : 'pt-6 px-6'}`}>
          <nav className="">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center ${isIpadMode ? 'justify-center py-2 px-1 mb-1' : 'space-x-3 px-3 py-2'} rounded-md text-left transition-colors duration-200 ${
                  currentView === item.id
                    ? 'bg-brewery-100 text-brewery-900 font-medium'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={isIpadMode ? item.label : undefined}
              >
                <span className={`${isIpadMode ? 'text-xl' : 'text-lg'}`}>{item.icon}</span>
                {!isIpadMode && <span>{item.label}</span>}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Device Mode Toggle */}
      {!isIpadMode ? (
        <div className="px-4 py-3 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Device Mode</span>
            <button
              onClick={() => setDeviceMode(isIpadMode ? 'desktop' : 'ipad')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brewery-500 focus:ring-offset-2 ${
                isIpadMode ? 'bg-brewery-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isIpadMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="mt-1 flex items-center space-x-2 text-xs text-gray-500">
            <span className={deviceMode === 'desktop' ? 'font-medium text-gray-700' : ''}>🖥️ Desktop</span>
            <span>•</span>
            <span className={deviceMode === 'ipad' ? 'font-medium text-gray-700' : ''}>📱 iPad</span>
          </div>
        </div>
      ) : (
        <div className="px-2 py-3 border-t border-gray-200 flex justify-center">
          <button
            onClick={() => setDeviceMode('desktop')}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
            title="Switch to Desktop Mode"
          >
            <span className="text-lg">🖥️</span>
          </button>
        </div>
      )}

      {/* System status */}
      {!isIpadMode ? (
        <div className="px-4 py-3 border-t border-gray-200">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Connected to Azure SQL</span>
          </div>
        </div>
      ) : (
        <div className="px-2 py-3 border-t border-gray-200 flex justify-center">
          <div className="w-2 h-2 bg-green-500 rounded-full" title="Connected to Azure SQL"></div>
        </div>
      )}

      {/* User profile at bottom */}
      <div className={`border-t border-gray-200 ${isIpadMode ? 'p-2' : 'p-4'}`}>
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={`w-full flex items-center ${isIpadMode ? 'justify-center p-2' : 'space-x-3 p-2'} rounded-lg hover:bg-gray-100 transition-colors duration-200`}
          >
            <div className={`${isIpadMode ? 'w-10 h-10' : 'w-8 h-8'} bg-brewery-600 rounded-full flex items-center justify-center overflow-hidden`}>
              {user?.profilePictureUrl ? (
                <img
                  src={user.profilePictureUrl}
                  alt="Profile picture"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className={`text-white ${isIpadMode ? 'text-base' : 'text-sm'} font-medium`}>{getUserInitials()}</span>
              )}
            </div>
            {!isIpadMode && (
              <>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-gray-900">{getUserDisplayName()}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </>
            )}
          </button>

          {showUserMenu && (
            <div className={`absolute bottom-full ${isIpadMode ? 'left-1/2 transform -translate-x-1/2 w-48' : 'left-0 right-0'} mb-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2`}>
              <button
                onClick={() => {
                  onViewChange('profile')
                  setShowUserMenu(false)
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-200 flex items-center space-x-2"
              >
                <span>👤</span>
                <span>Profile</span>
              </button>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-200"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}

export default Sidebar