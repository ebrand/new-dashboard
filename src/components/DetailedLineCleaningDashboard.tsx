import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { lineCleaningService, customerService, employeeService } from '../services/apiService'
import type { LineCleaning, Customer, Employee } from '../services/apiService'

interface EnrichedLineCleaning extends LineCleaning {
  customer?: Customer
  employee?: Employee
}

interface EmployeeFlag {
  employeeName: string
  count: number
  color: string
}

const DetailedLineCleaningDashboard: React.FC = () => {
  const [lineCleanings, setLineCleanings] = useState<EnrichedLineCleaning[]>([])
  const [allCustomers, setAllCustomers] = useState<Customer[]>([])
  const [allEmployees, setAllEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState(30)
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')
  const [selectedCustomer, setSelectedCustomer] = useState<string>('')
  const { isIpadMode } = useDeviceMode()

  const fetchLineCleanings = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Calculate date range for filtering
      const toDate = new Date()
      const fromDate = new Date(toDate)
      fromDate.setDate(fromDate.getDate() - dateRange)
      
      // Build filter parameters
      const params: any = {
        fromDate: fromDate.toISOString().split('T')[0],
        toDate: toDate.toISOString().split('T')[0]
      }
      
      // Add employee filter by name (since our API uses employeeName)
      if (selectedEmployee) {
        const employee = allEmployees.find(e => e.id === selectedEmployee)
        if (employee) {
          params.employeeName = employee.fullNameProperty || `${employee.firstName} ${employee.lastName}`.trim()
        }
      }
      
      // Add customer filter
      if (selectedCustomer) {
        params.customerId = selectedCustomer
      }
      
      // Fetch data
      const [cleanings, customers, employees] = await Promise.all([
        lineCleaningService.getLineCleanings(params),
        allCustomers.length === 0 ? customerService.getCustomers() : Promise.resolve(allCustomers),
        allEmployees.length === 0 ? employeeService.getEmployees() : Promise.resolve(allEmployees)
      ])
      
      // Update reference data if we fetched it
      if (allCustomers.length === 0) setAllCustomers(customers)
      if (allEmployees.length === 0) setAllEmployees(employees)
      
      // Create lookup maps
      const customerMap = new Map(customers.map(c => [c.id, c]))
      const employeeMap = new Map(employees.map(e => [e.id, e]))
      
      // Enrich line cleanings
      const enrichedCleanings: EnrichedLineCleaning[] = cleanings.map(cleaning => ({
        ...cleaning,
        customer: customerMap.get(cleaning.customerId),
        employee: cleaning.employeeId ? employeeMap.get(cleaning.employeeId) : undefined
      }))
      
      setLineCleanings(enrichedCleanings)
    } catch (err) {
      console.error('Error fetching line cleanings:', err)
      setError(err instanceof Error ? err.message : 'Failed to load line cleaning data')
    } finally {
      setLoading(false)
    }
  }

  const getEmployeeFlags = (): EmployeeFlag[] => {
    const employeeCounts = lineCleanings.reduce((acc, cleaning) => {
      const employeeName = cleaning.employee?.fullNameProperty || cleaning.employeeName || 'Unknown Employee'
      acc[employeeName] = (acc[employeeName] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const colors = ['bg-red-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500']
    
    return Object.entries(employeeCounts).map(([name, count], index) => ({
      employeeName: name,
      count,
      color: colors[index % colors.length]
    }))
  }

  const getEmployeeStatus = (employeeName: string) => {
    const recentCleanings = lineCleanings.filter(c => {
      const name = c.employee?.fullNameProperty || c.employeeName || 'Unknown Employee'
      return name === employeeName
    }).slice(0, 5)
    
    const hasInactiveCustomer = recentCleanings.some(c => (c.linesCleaned || 0) === 0)
    
    if (hasInactiveCustomer) return 'Inactive Customer'
    if (recentCleanings.some(c => c.notes?.includes('Early'))) return 'Early'
    if (recentCleanings.some(c => c.notes?.includes('Way Too Soon'))) return 'Way Too Soon'
    return ''
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  }

  const getStatusBadge = (cleaning: EnrichedLineCleaning) => {
    if ((cleaning.linesCleaned || 0) === 0) {
      return <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-500 text-white rounded-full">No Lines</span>
    }
    if (cleaning.notes?.toLowerCase().includes('closed')) {
      return <span className="inline-flex px-2 py-1 text-xs font-medium bg-red-500 text-white rounded-full">Closed</span>
    }
    if (cleaning.notes?.toLowerCase().includes('not on')) {
      return <span className="inline-flex px-2 py-1 text-xs font-medium bg-orange-500 text-white rounded-full">Not On</span>
    }
    return null
  }

  const employeeFlags = getEmployeeFlags()
  const uniqueCustomers = Array.from(new Set(allCustomers.map(c => ({ id: c.id, name: c.name }))))

  useEffect(() => {
    fetchLineCleanings()
  }, [dateRange, selectedEmployee, selectedCustomer])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">🧽</span>
          </div>
          <p className="text-gray-600">Loading line cleaning data...</p>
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
          <p className="text-red-600 mb-4">Error loading line cleaning data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchLineCleanings()}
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
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900">
              Line Cleaning Details ({lineCleanings.length})
            </h1>
            <div className="flex items-center gap-4">
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500 text-sm"
              >
                <option value="">All Employees</option>
                {allEmployees.map(employee => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullNameProperty || `${employee.firstName} ${employee.lastName}`.trim()}
                  </option>
                ))}
              </select>
              <select
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500 text-sm"
              >
                <option value="">All Customers</option>
                {uniqueCustomers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(Number(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500 text-sm"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={60}>Last 60 days</option>
              </select>
              <button
                onClick={() => fetchLineCleanings()}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>

          {/* Employee Flags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {employeeFlags.map((flag) => (
              <span
                key={flag.employeeName}
                className={`inline-flex px-3 py-1 text-xs font-medium text-white rounded-full ${flag.color}`}
              >
                {flag.employeeName.split(' ')[0]} {flag.employeeName.split(' ')[1]?.charAt(0)}: {flag.count}
              </span>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Flag</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Customer</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Cleaning date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Employee</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Lines cleaned</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Notes</th>
                </tr>
              </thead>
              <tbody>
                {lineCleanings.map((cleaning, index) => {
                  const statusBadge = getStatusBadge(cleaning)
                  const employeeName = cleaning.employee?.fullNameProperty || cleaning.employeeName || 'Unknown Employee'
                  const customerName = cleaning.customer?.name || 'Unknown Customer'
                  
                  return (
                    <tr key={cleaning.id} className={`border-b border-gray-100 hover:bg-gray-50 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                      <td className="py-3 px-4">
                        {statusBadge}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900 text-sm">
                        {customerName}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm">
                        {formatDate(cleaning.cleaningDate)}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm">
                        {employeeName}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                          (cleaning.linesCleaned || 0) === 0 
                            ? 'bg-gray-200 text-gray-600' 
                            : (cleaning.linesCleaned || 0) === 1
                            ? 'bg-blue-100 text-blue-800'
                            : (cleaning.linesCleaned || 0) === 2
                            ? 'bg-green-100 text-green-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {cleaning.linesCleaned || 0}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm max-w-xs">
                        {cleaning.notes && (
                          <div className="truncate">
                            {cleaning.notes === 'Currently not on'
                              ? <span className="text-orange-600">Currently not on</span>
                              : cleaning.notes.toLowerCase().includes('closed')
                              ? <span className="text-red-600">{cleaning.notes}</span>
                              : cleaning.notes
                            }
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          
          {lineCleanings.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🧽</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No line cleanings found</h3>
              <p className="text-gray-600">Try adjusting your employee, customer, or date range filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DetailedLineCleaningDashboard