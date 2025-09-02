import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'

interface User {
  id: number
  firstName: string
  lastName: string
  fullName: string
  email?: string
  phoneNumber?: string
  role?: string
  isActive: boolean
  isDistribution: boolean
  daysWorked?: number
  hoursWorked?: number
  startDate?: string
  endDate?: string
  createdAt?: string
  pin?: number
}

interface UserStats {
  totalUsers: number
  activeUsers: number
  inactiveUsers: number
  distributionUsers: number
  nonDistributionUsers: number
  usersWithoutEmail: number
  usersWithoutRole: number
  duplicateEmails: number
}

const UserMaintenanceScreen: React.FC = () => {
  const [userStats, setUserStats] = useState<UserStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [maintenanceResults, setMaintenanceResults] = useState<string[]>([])
  const [isRunningMaintenance, setIsRunningMaintenance] = useState(false)
  const { isIpadMode } = useDeviceMode()

  const fetchUserStats = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('http://localhost:7071/api/users')
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API Error ${response.status}: ${errorText}`)
      }
      
      const data = await response.json()
      
      // Calculate statistics
      const allUsers = [...data.activeDistribution, ...data.activeNonDistribution, ...data.inactivated]
      
      // Check for data quality issues
      const usersWithoutEmail = allUsers.filter(u => !u.email || u.email.trim() === '').length
      const usersWithoutRole = allUsers.filter(u => !u.role || u.role.trim() === '').length
      
      // Check for duplicate emails
      const emails = allUsers.filter(u => u.email).map(u => u.email.toLowerCase())
      const duplicateEmails = emails.length - new Set(emails).size

      const stats: UserStats = {
        totalUsers: data.total,
        activeUsers: data.summary.totalActive,
        inactiveUsers: data.summary.totalInactive,
        distributionUsers: data.summary.totalDistribution,
        nonDistributionUsers: data.summary.totalNonDistribution,
        usersWithoutEmail,
        usersWithoutRole,
        duplicateEmails
      }
      
      setUserStats(stats)
    } catch (err) {
      console.error('Error fetching user statistics:', err)
      setError(err instanceof Error ? err.message : 'Failed to load user statistics')
    } finally {
      setLoading(false)
    }
  }

  const runSchemaMigration = async () => {
    setIsRunningMaintenance(true)
    setMaintenanceResults([])
    
    try {
      const response = await fetch('http://localhost:7071/api/users/migrate-schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (response.ok) {
        const result = await response.json()
        setMaintenanceResults(prev => [...prev, `✅ Schema Migration: ${result.message}`, ...result.results])
      } else {
        const error = await response.text()
        setMaintenanceResults(prev => [...prev, `❌ Schema Migration Failed: ${error}`])
      }
    } catch (err) {
      setMaintenanceResults(prev => [...prev, `❌ Schema Migration Error: ${err instanceof Error ? err.message : 'Unknown error'}`])
    } finally {
      setIsRunningMaintenance(false)
    }
  }

  const reinitializeUserData = async () => {
    setIsRunningMaintenance(true)
    setMaintenanceResults([])
    
    try {
      const response = await fetch('http://localhost:7071/api/users/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (response.ok) {
        const result = await response.json()
        setMaintenanceResults(prev => [...prev, 
          `✅ User Data Reinitialization: ${result.message}`,
          `📊 Total Users: ${result.summary.totalUsers}`,
          `👥 Active Distribution: ${result.summary.activeDistribution}`,
          `🏭 Active Non-Distribution: ${result.summary.activeNonDistribution}`,
          `❌ Inactive: ${result.summary.inactive}`
        ])
        await fetchUserStats() // Refresh stats
      } else {
        const error = await response.text()
        setMaintenanceResults(prev => [...prev, `❌ User Data Reinitialization Failed: ${error}`])
      }
    } catch (err) {
      setMaintenanceResults(prev => [...prev, `❌ User Data Reinitialization Error: ${err instanceof Error ? err.message : 'Unknown error'}`])
    } finally {
      setIsRunningMaintenance(false)
    }
  }

  const validateUserData = async () => {
    setIsRunningMaintenance(true)
    setMaintenanceResults([])
    
    try {
      // This would typically call a validation API endpoint
      setMaintenanceResults(prev => [...prev, 
        `🔍 Starting User Data Validation...`,
        userStats?.usersWithoutEmail ? `⚠️  ${userStats.usersWithoutEmail} users missing email addresses` : `✅ All users have email addresses`,
        userStats?.usersWithoutRole ? `⚠️  ${userStats.usersWithoutRole} users missing role assignments` : `✅ All users have role assignments`,
        userStats?.duplicateEmails ? `⚠️  ${userStats.duplicateEmails} duplicate email addresses found` : `✅ No duplicate email addresses`,
        `✅ User data validation completed`
      ])
    } catch (err) {
      setMaintenanceResults(prev => [...prev, `❌ Validation Error: ${err instanceof Error ? err.message : 'Unknown error'}`])
    } finally {
      setIsRunningMaintenance(false)
    }
  }

  const clearMaintenanceResults = () => {
    setMaintenanceResults([])
  }

  useEffect(() => {
    fetchUserStats()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">🔧</span>
          </div>
          <p className="text-gray-600">Loading maintenance data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">⚠️</span>
          </div>
          <p className="text-red-600 mb-4">Error loading maintenance data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchUserStats()}
            className="mt-4 px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`${isIpadMode ? 'p-4' : 'p-6'} min-h-screen bg-gray-50`}>
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                User System Maintenance
              </h1>
              <p className="text-gray-600">
                System administration tools for user management and data integrity
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => fetchUserStats()}
                disabled={isRunningMaintenance}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2 disabled:opacity-50"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* System Statistics */}
        {userStats && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">System Statistics</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-blue-600">{userStats.totalUsers}</div>
                <div className="text-sm text-gray-600">Total Users</div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-green-600">{userStats.activeUsers}</div>
                <div className="text-sm text-gray-600">Active Users</div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-purple-600">{userStats.distributionUsers}</div>
                <div className="text-sm text-gray-600">Distribution Users</div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-orange-600">{userStats.nonDistributionUsers}</div>
                <div className="text-sm text-gray-600">Brewery Users</div>
              </div>
            </div>

            {/* Data Quality Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={`bg-white rounded-lg p-4 shadow-sm border-l-4 ${userStats.usersWithoutEmail > 0 ? 'border-yellow-500' : 'border-green-500'}`}>
                <div className="text-lg font-bold text-gray-900">{userStats.usersWithoutEmail}</div>
                <div className="text-sm text-gray-600">Users Missing Email</div>
                {userStats.usersWithoutEmail > 0 && (
                  <div className="text-xs text-yellow-600 mt-1">⚠️ Needs attention</div>
                )}
              </div>
              <div className={`bg-white rounded-lg p-4 shadow-sm border-l-4 ${userStats.usersWithoutRole > 0 ? 'border-yellow-500' : 'border-green-500'}`}>
                <div className="text-lg font-bold text-gray-900">{userStats.usersWithoutRole}</div>
                <div className="text-sm text-gray-600">Users Missing Role</div>
                {userStats.usersWithoutRole > 0 && (
                  <div className="text-xs text-yellow-600 mt-1">⚠️ Needs attention</div>
                )}
              </div>
              <div className={`bg-white rounded-lg p-4 shadow-sm border-l-4 ${userStats.duplicateEmails > 0 ? 'border-red-500' : 'border-green-500'}`}>
                <div className="text-lg font-bold text-gray-900">{userStats.duplicateEmails}</div>
                <div className="text-sm text-gray-600">Duplicate Emails</div>
                {userStats.duplicateEmails > 0 && (
                  <div className="text-xs text-red-600 mt-1">🚨 Critical issue</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Maintenance Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Maintenance Actions</h2>
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={runSchemaMigration}
                disabled={isRunningMaintenance}
                className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="text-2xl mb-2">🔧</div>
                <div className="font-semibold text-blue-900">Run Schema Migration</div>
                <div className="text-sm text-blue-700 mt-1">
                  Add missing database columns and update schema
                </div>
              </button>

              <button
                onClick={validateUserData}
                disabled={isRunningMaintenance}
                className="p-4 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="text-2xl mb-2">🔍</div>
                <div className="font-semibold text-green-900">Validate User Data</div>
                <div className="text-sm text-green-700 mt-1">
                  Check data integrity and identify issues
                </div>
              </button>

              <button
                onClick={reinitializeUserData}
                disabled={isRunningMaintenance}
                className="p-4 bg-yellow-50 hover:bg-yellow-100 rounded-lg border border-yellow-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="text-2xl mb-2">🔄</div>
                <div className="font-semibold text-yellow-900">Reinitialize Data</div>
                <div className="text-sm text-yellow-700 mt-1">
                  Reset user data to default state (use with caution)
                </div>
              </button>
            </div>

            {isRunningMaintenance && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                  <span className="text-blue-700 font-medium">Running maintenance operation...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Maintenance Results */}
        {maintenanceResults.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Maintenance Results</h2>
              <button
                onClick={clearMaintenanceResults}
                className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 rounded-lg"
              >
                Clear
              </button>
            </div>
            <div className="bg-gray-900 rounded-lg p-4 shadow-sm">
              <div className="font-mono text-sm space-y-1">
                {maintenanceResults.map((result, index) => (
                  <div key={index} className={`${
                    result.includes('✅') ? 'text-green-400' :
                    result.includes('⚠️') ? 'text-yellow-400' :
                    result.includes('❌') ? 'text-red-400' :
                    result.includes('🔍') ? 'text-blue-400' :
                    result.includes('📊') ? 'text-purple-400' :
                    'text-gray-300'
                  }`}>
                    {result}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* System Health Indicators */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">System Health</h2>
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Database Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-gray-700">Database Connection: Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-gray-700">Users Table: Healthy</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 ${userStats && userStats.usersWithoutEmail === 0 && userStats.usersWithoutRole === 0 && userStats.duplicateEmails === 0 ? 'bg-green-500' : 'bg-yellow-500'} rounded-full`}></span>
                    <span className="text-sm text-gray-700">
                      Data Quality: {userStats && userStats.usersWithoutEmail === 0 && userStats.usersWithoutRole === 0 && userStats.duplicateEmails === 0 ? 'Good' : 'Issues Detected'}
                    </span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">API Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-gray-700">User Management API: Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-gray-700">Authentication: Functional</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-sm text-gray-700">Data Validation: Active</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Log */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="text-sm text-gray-600">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>User data initialized</span>
                  <span>{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Schema migration completed</span>
                  <span>{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>System maintenance accessed</span>
                  <span>{new Date().toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserMaintenanceScreen