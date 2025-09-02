import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { lineCleaningService, employeeService } from '../services/apiService'

interface DailyActivity {
  employeeId: string
  employeeName: string
  date: string
  day: number
  lineCleanings: number
  linesServiced: number
  customersVisited: number
  totalActivities: number
}

interface HeatmapEmployee {
  id: string
  name: string
  firstName: string
  lastName: string
}

interface HeatmapData {
  month: number
  year: number
  monthName: string
  daysInMonth: number
  employees: HeatmapEmployee[]
  activities: DailyActivity[]
}

interface MetricConfig {
  key: keyof DailyActivity
  label: string
  color: string
  maxValue: number
}

const EmployeeMetricsHeatmap: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState(7) // August (0-indexed, so 7 = August)
  const [selectedYear, setSelectedYear] = useState(2025)
  const [selectedMetric, setSelectedMetric] = useState<keyof DailyActivity>('lineCleanings')
  const [heatmapData, setHeatmapData] = useState<HeatmapData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { isIpadMode } = useDeviceMode()

  const metricConfigs: MetricConfig[] = [
    { key: 'lineCleanings', label: 'Line Cleanings', color: 'blue', maxValue: 8 },
    { key: 'linesServiced', label: 'Lines Serviced', color: 'green', maxValue: 30 },
    { key: 'customersVisited', label: 'Customers Visited', color: 'purple', maxValue: 6 },
    { key: 'totalActivities', label: 'Total Activities', color: 'red', maxValue: 8 }
  ]

  const selectedConfig = metricConfigs.find(config => config.key === selectedMetric) || metricConfigs[0]

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const years = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]

  const getMetricValue = (employeeId: string, day: number, metricKey: keyof DailyActivity): number => {
    const activity = heatmapData?.activities.find(a => a.employeeId === employeeId && a.day === day)
    return activity ? activity[metricKey] as number : 0
  }

  const getCellColor = (value: number, config: MetricConfig) => {
    if (value === 0) return 'bg-gray-100'
    
    const intensity = Math.min(value / config.maxValue, 1)
    const colorLevel = Math.max(Math.ceil(intensity * 5), 1) * 100
    
    switch (config.color) {
      case 'blue': return `bg-blue-${Math.min(colorLevel, 500)} text-white`
      case 'green': return `bg-green-${Math.min(colorLevel, 500)} text-white`
      case 'purple': return `bg-purple-${Math.min(colorLevel, 500)} text-white`
      case 'red': return `bg-red-${Math.min(colorLevel, 500)} text-white`
      default: return `bg-gray-${Math.min(colorLevel, 500)} text-white`
    }
  }

  // Fetch line cleaning data and generate heatmap
  useEffect(() => {
    const fetchHeatmapData = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Get start and end dates for the selected month
        const startDate = new Date(selectedYear, selectedMonth, 1)
        const endDate = new Date(selectedYear, selectedMonth + 1, 0)
        
        const fromDate = startDate.toISOString().split('T')[0]
        const toDate = endDate.toISOString().split('T')[0]
        
        // Fetch line cleanings and employees
        const [lineCleanings, employees] = await Promise.all([
          lineCleaningService.getLineCleanings({ fromDate, toDate }),
          employeeService.getEmployees()
        ])
        
        // Generate daily activities by employee
        const dailyActivities: DailyActivity[] = []
        const daysInMonth = endDate.getDate()
        
        // Add an "Unassigned" employee for line cleanings without employeeId
        const allEmployees = [
          ...employees,
          {
            id: 'unassigned',
            firstName: 'Unassigned',
            lastName: '',
            fullNameProperty: 'Unassigned'
          }
        ]
        
        // Process activities for each employee and day
        for (const employee of allEmployees) {
          for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(selectedYear, selectedMonth, day).toISOString().split('T')[0]
            
            // Find line cleanings for this employee and day
            const dayCleanings = lineCleanings.filter(lc => {
              const cleaningDate = lc.cleaningDate.split('T')[0]
              if (employee.id === 'unassigned') {
                // For unassigned, show line cleanings with null or missing employeeId
                return cleaningDate === date && (lc.employeeId === null || lc.employeeId === undefined || lc.employeeId === '')
              } else {
                // For regular employees, match by employeeId
                return cleaningDate === date && lc.employeeId === employee.id
              }
            })
            
            const lineCleaningCount = dayCleanings.length
            const linesServiced = dayCleanings.reduce((sum, lc) => sum + (lc.linesCleaned || 0), 0)
            const customersVisited = new Set(dayCleanings.map(lc => lc.customerId).filter(id => id)).size
            
            if (lineCleaningCount > 0) {
              dailyActivities.push({
                employeeId: employee.id,
                employeeName: employee.fullNameProperty || `${employee.firstName} ${employee.lastName}`.trim(),
                date,
                day,
                lineCleanings: lineCleaningCount,
                linesServiced,
                customersVisited,
                totalActivities: lineCleaningCount
              })
            }
          }
        }
        
        // Create heatmap employees (include unassigned for display)
        const heatmapEmployees: HeatmapEmployee[] = allEmployees.map(e => ({
          id: e.id,
          name: e.fullNameProperty || `${e.firstName} ${e.lastName}`.trim(),
          firstName: e.firstName || '',
          lastName: e.lastName || ''
        }))
        
        const heatmapData: HeatmapData = {
          month: selectedMonth + 1,
          year: selectedYear,
          monthName: monthNames[selectedMonth],
          daysInMonth,
          employees: heatmapEmployees,
          activities: dailyActivities
        }
        
        setHeatmapData(heatmapData)
        
        if (dailyActivities.length === 0) {
          setError(`No line cleaning activities found for ${monthNames[selectedMonth]} ${selectedYear}`)
        }
      } catch (err) {
        console.error('Error fetching heatmap data:', err)
        setError(err instanceof Error ? err.message : 'Failed to load line cleaning data')
      } finally {
        setLoading(false)
      }
    }

    fetchHeatmapData()
  }, [selectedMonth, selectedYear])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse shadow-lg">
            <span className="text-white font-bold text-3xl">📊</span>
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading line cleaning heatmap...</p>
        </div>
      </div>
    )
  }

  const renderErrorState = () => (
    <div className="p-6">
      <div className="text-center max-w-md mx-auto p-8 bg-gray-50 rounded-xl">
        <div className="w-16 h-16 bg-orange-500 rounded-xl flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-bold text-2xl">📅</span>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">No Data Found</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <p className="text-sm text-gray-500">Try selecting a different month or year to explore other time periods.</p>
      </div>
    </div>
  )

  return (
    <div className={`${isIpadMode ? 'p-4' : 'p-8'} min-h-screen bg-gradient-to-br from-gray-50 to-gray-100`}>
      <div className="max-w-full mx-auto">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Line Cleaning Activity Heatmap</h2>
                <p className="text-gray-600 mb-6">
                  Track daily line cleaning activities by employee. Darker colors indicate higher activity levels.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 min-w-fit">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  {monthNames.map((month, index) => (
                    <option key={index} value={index} className="text-gray-900">
                      {month}
                    </option>
                  ))}
                </select>
                
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  {years.map(year => (
                    <option key={year} value={year} className="text-gray-900">
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Metric Selection */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-wrap gap-2">
              {metricConfigs.map(config => (
                <button
                  key={config.key}
                  onClick={() => setSelectedMetric(config.key)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    selectedMetric === config.key
                      ? `bg-${config.color}-600 text-white shadow-md`
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {config.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content Area */}
          {error ? renderErrorState() : heatmapData && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {selectedConfig.label} - {heatmapData.monthName} {heatmapData.year}
                </h3>
                <p className="text-sm text-gray-600">
                  Showing {heatmapData.activities.length} total activities across {heatmapData.daysInMonth} days
                </p>
              </div>

              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="py-3 px-3 text-left font-semibold text-gray-700 bg-gray-100 sticky left-0 z-20 border-r border-gray-300">
                        Employee
                      </th>
                      {Array.from({ length: heatmapData.daysInMonth }, (_, i) => (
                        <th key={i + 1} className="py-3 px-1 text-center text-xs font-semibold text-gray-700 min-w-8">
                          {i + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {heatmapData.employees.map(employee => {
                      // Only show employees with activity for this metric
                      const hasActivity = heatmapData.activities.some(a => a.employeeId === employee.id)
                      if (!hasActivity) return null
                      
                      return (
                        <tr key={employee.id} className="border-b border-gray-100">
                          <td className="py-2 px-3 font-medium text-gray-700 bg-gray-50 sticky left-0 z-10 border-r border-gray-200">
                            <div className="min-w-24">{employee.firstName} {employee.lastName ? employee.lastName.charAt(0) + '.' : ''}</div>
                          </td>
                          {Array.from({ length: heatmapData.daysInMonth }, (_, dayIndex) => {
                            const day = dayIndex + 1
                            const value = getMetricValue(employee.id, day, selectedMetric)
                            const bgColor = getCellColor(value, selectedConfig)
                            
                            return (
                              <td 
                                key={day} 
                                className={`p-1 text-center text-xs font-bold border border-gray-200 ${bgColor} min-w-8 h-8 cursor-help`}
                                title={`${employee.firstName} ${employee.lastName} - Day ${day}: ${value} ${selectedConfig.label}`}
                              >
                                {value > 0 ? value : ''}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Legend */}
              <div className="mt-6 flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700">Activity Level:</span>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded"></div>
                  <span className="text-xs text-gray-600">None</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 bg-${selectedConfig.color}-300 rounded`}></div>
                  <span className="text-xs text-gray-600">Low</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 bg-${selectedConfig.color}-500 rounded`}></div>
                  <span className="text-xs text-gray-600">High</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmployeeMetricsHeatmap