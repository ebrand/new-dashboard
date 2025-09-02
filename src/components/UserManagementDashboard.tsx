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

interface UserData {
  activeDistribution: User[]
  activeNonDistribution: User[]
  inactivated: User[]
  total: number
  summary: {
    totalActive: number
    totalDistribution: number
    totalNonDistribution: number
    totalInactive: number
  }
}

const UserManagementDashboard: React.FC = () => {
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState<'edit' | 'create' | 'reset-password' | 'deactivate'>('edit')
  const { isIpadMode } = useDeviceMode()

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('http://localhost:7071/api/users')
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API Error ${response.status}: ${errorText}`)
      }
      
      const users: User[] = await response.json()
      
      // Sort users by LastName, FirstName
      const sortUsers = (userList: User[]) => {
        return userList.sort((a, b) => {
          const lastNameA = (a.lastName || '').toLowerCase()
          const lastNameB = (b.lastName || '').toLowerCase()
          const firstNameA = (a.firstName || '').toLowerCase()
          const firstNameB = (b.firstName || '').toLowerCase()
          
          // Sort by last name first, then first name
          if (lastNameA !== lastNameB) {
            return lastNameA.localeCompare(lastNameB)
          }
          return firstNameA.localeCompare(firstNameB)
        })
      }

      // Categorize users based on their properties
      const activeDistribution = sortUsers(users.filter(user => 
        user.isActive && user.role?.toLowerCase().includes('distribution')
      ))
      const activeNonDistribution = sortUsers(users.filter(user => 
        user.isActive && !user.role?.toLowerCase().includes('distribution')
      ))
      const inactivated = sortUsers(users.filter(user => !user.isActive))
      
      // Create summary statistics
      const userData: UserData = {
        activeDistribution,
        activeNonDistribution, 
        inactivated,
        total: users.length,
        summary: {
          totalActive: activeDistribution.length + activeNonDistribution.length,
          totalDistribution: activeDistribution.length,
          totalNonDistribution: activeNonDistribution.length,
          totalInactive: inactivated.length
        }
      }
      
      setUserData(userData)
    } catch (err) {
      console.error('Error fetching users:', err)
      setError(err instanceof Error ? err.message : 'Failed to load user data')
    } finally {
      setLoading(false)
    }
  }

  const handleUserAction = async (user: User, action: 'edit' | 'reset-password' | 'deactivate') => {
    setSelectedUser(user)
    setModalType(action)
    
    if (action === 'reset-password') {
      // Handle password reset immediately
      try {
        const response = await fetch(`http://localhost:7071/api/users/${user.id}/reset-password`, {
          method: 'POST'
        })
        
        if (response.ok) {
          const result = await response.json()
          alert(`Password reset for ${user.fullName}. Temporary password: ${result.temporaryPassword}`)
        }
      } catch (err) {
        console.error('Error resetting password:', err)
        setError('Failed to reset password')
      }
    } else if (action === 'deactivate') {
      if (confirm(`Are you sure you want to deactivate ${user.fullName}?`)) {
        try {
          const response = await fetch(`http://localhost:7071/api/users/${user.id}/deactivate`, {
            method: 'POST'
          })
          
          if (response.ok) {
            await fetchUsers() // Refresh data
            alert(`${user.fullName} has been deactivated`)
          }
        } catch (err) {
          console.error('Error deactivating user:', err)
          setError('Failed to deactivate user')
        }
      }
    } else {
      setShowModal(true)
    }
  }

  const renderUserTable = (users: User[], title: string, showDistributionActions: boolean = false) => (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-auto">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Email</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Days</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Hours</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Start</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">End</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((user) => (
                <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900">
                      {user.lastName ? `${user.lastName}, ${user.firstName || ''}` : user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim()}
                    </div>
                    <div className="text-sm text-gray-600">{user.email}</div>
                    <div className="text-xs text-gray-500">{user.role}</div>
                  </td>
                  <td className="py-3 px-4 text-center text-sm text-gray-600">
                    {user.daysWorked || 0}
                  </td>
                  <td className="py-3 px-4 text-center text-sm text-gray-600">
                    {user.hoursWorked || 0}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {user.startDate ? new Date(user.startDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {user.endDate ? new Date(user.endDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {user.isActive && (
                        <>
                          <button
                            onClick={() => handleUserAction(user, 'edit')}
                            className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleUserAction(user, 'reset-password')}
                            className="px-2 py-1 bg-yellow-500 text-white text-xs rounded hover:bg-yellow-600"
                          >
                            Reset Password
                          </button>
                          <button
                            onClick={() => handleUserAction(user, 'deactivate')}
                            className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                          >
                            Remove
                          </button>
                          {showDistributionActions && (
                            <>
                              <button className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600">
                                Route Map
                              </button>
                              <button className="px-2 py-1 bg-purple-500 text-white text-xs rounded hover:bg-purple-600">
                                Account List
                              </button>
                              <button className="px-2 py-1 bg-indigo-500 text-white text-xs rounded hover:bg-indigo-600">
                                Delivery List
                              </button>
                            </>
                          )}
                        </>
                      )}
                      {!user.isActive && (
                        <span className="px-2 py-1 bg-gray-400 text-white text-xs rounded">
                          Inactive
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  useEffect(() => {
    fetchUsers()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">👥</span>
          </div>
          <p className="text-gray-600">Loading user data...</p>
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
          <p className="text-red-600 mb-4">Error loading user data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchUsers()}
            className="mt-4 px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!userData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-400 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">👥</span>
          </div>
          <p className="text-gray-600">No user data available</p>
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
                User Management
              </h1>
              <p className="text-gray-600">
                Manage brewery staff and field service personnel
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setSelectedUser(null)
                  setModalType('create')
                  setShowModal(true)
                }}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <span>➕</span>
                Add User
              </button>
              <button
                onClick={() => fetchUsers()}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-2xl font-bold text-blue-600">{userData?.summary?.totalActive || 0}</div>
              <div className="text-sm text-gray-600">Total Active Users</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-2xl font-bold text-green-600">{userData?.summary?.totalDistribution || 0}</div>
              <div className="text-sm text-gray-600">Distribution Users</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-2xl font-bold text-purple-600">{userData?.summary?.totalNonDistribution || 0}</div>
              <div className="text-sm text-gray-600">Non-Distribution Users</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-2xl font-bold text-red-600">{userData?.summary?.totalInactive || 0}</div>
              <div className="text-sm text-gray-600">Inactive Users</div>
            </div>
          </div>
        </div>

        {/* User Tables */}
        {userData && userData.activeDistribution && renderUserTable(userData.activeDistribution, 'Active Distribution Users', true)}
        {userData && userData.activeNonDistribution && renderUserTable(userData.activeNonDistribution, 'Active Non-Distribution Users')}
        {userData && userData.inactivated && renderUserTable(userData.inactivated, 'Inactivated Users')}
      </div>
    </div>
  )
}

export default UserManagementDashboard