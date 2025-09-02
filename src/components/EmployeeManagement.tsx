import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { employeeService } from '../services/apiService'
import type { Employee } from '../services/apiService'

const EmployeeManagement: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const { isIpadMode } = useDeviceMode()

  const fetchEmployees = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await employeeService.getEmployees()
      setEmployees(data)
    } catch (err) {
      console.error('Error fetching employees:', err)
      setError(err instanceof Error ? err.message : 'Failed to load employees')
    } finally {
      setLoading(false)
    }
  }

  const filteredEmployees = employees.filter(employee =>
    `${employee.fullNameProperty || ''} ${employee.firstName || ''} ${employee.lastName || ''} ${employee.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  useEffect(() => {
    fetchEmployees()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">👥</span>
          </div>
          <p className="text-gray-600">Loading employees...</p>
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
          <p className="text-red-600 mb-4">Error loading employees</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchEmployees()}
            className="mt-4 px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`${isIpadMode ? 'p-4' : 'p-6'} min-h-screen`}>
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Employee Management
              </h1>
              <p className="text-gray-600">
                View and manage brewery field service employees
              </p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500"
              />
              <button
                onClick={() => fetchEmployees()}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Employees</p>
                <p className="text-3xl font-bold text-blue-600">{employees.length}</p>
                <p className="text-xs text-gray-500 mt-1">All staff members</p>
              </div>
              <div className="text-4xl">👥</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Employees</p>
                <p className="text-3xl font-bold text-green-600">
                  {employees.filter(e => e.isActive).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">Currently working</p>
              </div>
              <div className="text-4xl">✅</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Search Results</p>
                <p className="text-3xl font-bold text-purple-600">{filteredEmployees.length}</p>
                <p className="text-xs text-gray-500 mt-1">Matching criteria</p>
              </div>
              <div className="text-4xl">🔍</div>
            </div>
          </div>
        </div>

        {/* Employee List */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Employee Directory</h2>
            <div className="text-sm text-gray-600">
              {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Phone</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Role</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Created</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4 text-gray-900 font-medium">
                      <div>
                        <div className="font-semibold">
                          {employee.fullNameProperty || `${employee.firstName || ''} ${employee.lastName || ''}`.trim() || 'Unknown'}
                        </div>
                        <div className="text-sm text-gray-500">ID: {employee.id.substring(0, 8)}...</div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-gray-700">
                      {employee.email || '-'}
                    </td>
                    <td className="py-4 px-4 text-gray-700">
                      {employee.phone || '-'}
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {employee.role || 'Field Service'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                        employee.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        <span>{employee.isActive ? '✅' : '❌'}</span>
                        {employee.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-600 text-sm">
                      {new Date(employee.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredEmployees.length === 0 && (
            <div className="text-center py-8">
              <div className="text-gray-400 text-6xl mb-4">👤</div>
              <p className="text-gray-600">No employees found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmployeeManagement