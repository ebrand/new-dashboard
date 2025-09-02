import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { lineCleaningService, customerService, employeeService } from '../services/apiService'
import type { LineCleaning, Customer, Employee } from '../services/apiService'

interface LineCleaningSummary {
  totalLineCleanings: number
  totalLinesServiced: number
  totalCustomers: number
  averageLineCleaningsPerDay: number
  averageLinesPerCleaning: number
  daysWithData: number
}

interface EnrichedLineCleaning extends LineCleaning {
  customer?: Customer
  employee?: Employee
}

interface FieldServiceData {
  lineCleanings: EnrichedLineCleaning[]
  summary: LineCleaningSummary
}

const FieldServiceDashboard: React.FC = () => {
  const [fieldServiceData, setFieldServiceData] = useState<FieldServiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState(30) // Default to 30 days
  const { isIpadMode } = useDeviceMode()

  const fetchFieldServiceData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Calculate date range for filtering
      const toDate = new Date()
      const fromDate = new Date(toDate)
      fromDate.setDate(fromDate.getDate() - dateRange)
      
      // Fetch line cleanings within date range
      const lineCleanings = await lineCleaningService.getLineCleanings({
        fromDate: fromDate.toISOString().split('T')[0],
        toDate: toDate.toISOString().split('T')[0]
      })
      
      // Get all customers and employees for enrichment
      const [customers, employees] = await Promise.all([
        customerService.getCustomers(),
        employeeService.getEmployees()
      ])
      
      // Create lookup maps
      const customerMap = new Map(customers.map(c => [c.id, c]))
      const employeeMap = new Map(employees.map(e => [e.id, e]))
      
      // Enrich line cleanings with customer and employee data
      const enrichedLineCleanings: EnrichedLineCleaning[] = lineCleanings.map(lc => ({
        ...lc,
        customer: customerMap.get(lc.customerId),
        employee: lc.employeeId ? employeeMap.get(lc.employeeId) : undefined
      }))
      
      // Calculate summary statistics
      const totalLineCleanings = lineCleanings.length
      const totalLinesServiced = lineCleanings.reduce((sum, lc) => sum + (lc.linesCleaned || 0), 0)
      const uniqueCustomers = new Set(lineCleanings.map(lc => lc.customerId)).size
      
      // Group by date for daily averages
      const dateGroups = lineCleanings.reduce((groups, lc) => {
        const date = lc.cleaningDate.split('T')[0]
        if (!groups[date]) groups[date] = []
        groups[date].push(lc)
        return groups
      }, {} as Record<string, LineCleaning[]>)
      
      const daysWithData = Object.keys(dateGroups).length
      
      const summary: LineCleaningSummary = {
        totalLineCleanings,
        totalLinesServiced,
        totalCustomers: uniqueCustomers,
        averageLineCleaningsPerDay: daysWithData > 0 ? Math.round(totalLineCleanings / daysWithData * 10) / 10 : 0,
        averageLinesPerCleaning: totalLineCleanings > 0 ? Math.round(totalLinesServiced / totalLineCleanings * 10) / 10 : 0,
        daysWithData
      }
      
      setFieldServiceData({
        lineCleanings: enrichedLineCleanings.sort((a, b) => new Date(b.cleaningDate).getTime() - new Date(a.cleaningDate).getTime()),
        summary
      })
    } catch (err) {
      console.error('Error fetching field service data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load field service data')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const getActivityLevel = (linesCleaned: number) => {
    if (linesCleaned >= 20) return { level: 'High', color: 'bg-green-100 text-green-800', icon: '🔥' }
    if (linesCleaned >= 10) return { level: 'Medium', color: 'bg-yellow-100 text-yellow-800', icon: '📊' }
    return { level: 'Low', color: 'bg-gray-100 text-gray-800', icon: '📉' }
  }

  useEffect(() => {
    fetchFieldServiceData()
  }, [dateRange])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">🚚</span>
          </div>
          <p className="text-gray-600">Loading field service data...</p>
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
          <p className="text-red-600 mb-4">Error loading field service data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchFieldServiceData()}
            className="mt-4 px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!fieldServiceData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-400 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">🚚</span>
          </div>
          <p className="text-gray-600">No field service data available</p>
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
                Line Cleaning Dashboard
              </h1>
              <p className="text-gray-600">
                Track beer line cleanings, service calls, and customer maintenance
              </p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(Number(e.target.value))}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={60}>Last 60 days</option>
              </select>
              <button
                onClick={() => fetchFieldServiceData()}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Line Cleanings</p>
                <p className="text-3xl font-bold text-blue-600">{fieldServiceData.summary.totalLineCleanings}</p>
                <p className="text-xs text-gray-500 mt-1">Service visits completed</p>
              </div>
              <div className="text-4xl">🔧</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Lines Serviced</p>
                <p className="text-3xl font-bold text-green-600">{fieldServiceData.summary.totalLinesServiced}</p>
                <p className="text-xs text-gray-500 mt-1">Beer lines cleaned</p>
              </div>
              <div className="text-4xl">🍺</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Customers Served</p>
                <p className="text-3xl font-bold text-purple-600">{fieldServiceData.summary.totalCustomers}</p>
                <p className="text-xs text-gray-500 mt-1">Unique locations</p>
              </div>
              <div className="text-4xl">📍</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Avg Per Day</p>
                <p className="text-3xl font-bold text-orange-600">{fieldServiceData.summary.averageLineCleaningsPerDay}</p>
                <p className="text-xs text-gray-500 mt-1">Service calls</p>
              </div>
              <div className="text-4xl">📊</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Lines Per Visit</p>
                <p className="text-3xl font-bold text-teal-600">{fieldServiceData.summary.averageLinesPerCleaning}</p>
                <p className="text-xs text-gray-500 mt-1">Average efficiency</p>
              </div>
              <div className="text-4xl">📈</div>
            </div>
          </div>
        </div>

        {/* Line Cleaning Activity Timeline */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Recent Line Cleaning Activity</h2>
            <div className="text-sm text-gray-600">
              {fieldServiceData.summary.totalLineCleanings} cleanings in {fieldServiceData.summary.daysWithData} days
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Customer</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Employee</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Lines Cleaned</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Service Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Activity Level</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Notes</th>
                </tr>
              </thead>
              <tbody>
                {fieldServiceData.lineCleanings.map((cleaning) => {
                  const activity = getActivityLevel(cleaning.linesCleaned || 0)
                  return (
                    <tr key={cleaning.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-4 text-gray-900 font-medium">
                        {formatDate(cleaning.cleaningDate)}
                      </td>
                      <td className="py-4 px-4 text-gray-700">
                        {cleaning.customer?.name || 'Unknown Customer'}
                      </td>
                      <td className="py-4 px-4 text-gray-700">
                        {cleaning.employee?.fullNameProperty || cleaning.employeeName || 'Unknown Employee'}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold text-blue-600">{cleaning.linesCleaned || 0}</span>
                          <span className="text-xs text-gray-500">🍺</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-sm">
                          {cleaning.serviceType || 'Standard'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${activity.color}`}>
                          <span>{activity.icon}</span>
                          {activity.level}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-gray-600 text-sm max-w-xs truncate">
                        {cleaning.notes || '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FieldServiceDashboard