import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { customerService, lineCleaningService } from '../services/apiService'
import type { Customer, LineCleaning } from '../services/apiService'

interface CustomerWithStats extends Customer {
  totalLineCleanings?: number
  lastCleaningDate?: string
  averageLinesPerCleaning?: number
  lastSaleDate?: string
  activeStatus?: string // "Active", "Late", "Lost"
  latitude?: number
  longitude?: number
}

const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([])
  const [allCustomers, setAllCustomers] = useState<CustomerWithStats[]>([]) // Cache for "All" view
  const [, setLineCleanings] = useState<LineCleaning[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedLetter, setSelectedLetter] = useState<string>('A') // Start with "A"
  const [pageSize] = useState(50) // Load 50 customers per page
  const [letterCache, setLetterCache] = useState<Record<string, CustomerWithStats[]>>({}) // Cache customers by letter
  const { isIpadMode } = useDeviceMode()

  // Helper function to handle array values from Cosmos DB
  const getValue = (value: any) => Array.isArray(value) ? (value[0] || '') : (value || '')

  // Calculate Active/Late/Lost status based on last sale date
  const calculateActiveStatus = (lastSaleDate?: string): string => {
    if (!lastSaleDate) return 'Lost'
    
    const saleDate = new Date(lastSaleDate)
    const now = new Date()
    const daysSinceLastSale = Math.floor((now.getTime() - saleDate.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysSinceLastSale <= 183) return 'Active'  // 6 months (183 days)
    if (daysSinceLastSale <= 365) return 'Late'    // 6 months - 1 year (365 days)
    return 'Lost'  // Over 1 year
  }

  // Server-side optimized customer loading
  const fetchCustomersByLetter = async (letter: string) => {
    const startTime = performance.now()
    console.log(`🚀 SERVER-SIDE: Loading customers for letter: ${letter}`)
    
    // Check cache first
    if (letterCache[letter]) {
      console.log(`🎯 Cache hit: ${letterCache[letter].length} customers for letter: ${letter}`)
      setCustomers(letterCache[letter])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      let customersData = []
      const apiStart = performance.now()
      
      if (letter === 'all') {
        console.log(`📊 Loading ALL customers...`)
        customersData = await customerService.getCustomers()
        console.log(`⏱️ All customers API: ${(performance.now() - apiStart).toFixed(0)}ms (${customersData.length} customers)`)
      } else {
        console.log(`🔍 Loading customers starting with "${letter}" (server-side filtering)...`)
        customersData = await customerService.getCustomersByLetter(letter)
        console.log(`⏱️ Letter-filtered API: ${(performance.now() - apiStart).toFixed(0)}ms (${customersData.length} customers)`)
      }
      
      // SMART PROCESSING: Use existing data from map endpoint if available
      const processingStart = performance.now()
      const customersWithStats: CustomerWithStats[] = customersData.map((customer: any) => {
        // Use server-calculated activeStatus if available, otherwise calculate client-side
        const activeStatus = customer.activeStatus || calculateActiveStatus(customer.lastSaleDate)
        
        return {
          ...customer,
          totalLineCleanings: 0, // Will be enriched later if needed
          lastCleaningDate: undefined, // Will be enriched later if needed  
          averageLinesPerCleaning: 0, // Will be enriched later if needed
          lastSaleDate: customer.lastSaleDate || undefined,
          activeStatus: activeStatus,
          latitude: customer.latitude,
          longitude: customer.longitude
        }
      })
      console.log(`⚡ Processing: ${(performance.now() - processingStart).toFixed(0)}ms`)
      
      // Cache and display immediately
      if (letter === 'all') {
        setAllCustomers(customersWithStats)
      } else {
        setLetterCache(prev => ({ ...prev, [letter]: customersWithStats }))
      }
      
      setCustomers(customersWithStats)
      setLoading(false)
      console.log(`🎯 SERVER-SIDE completed for "${letter}": ${(performance.now() - startTime).toFixed(0)}ms (${customersWithStats.length} customers)`)
      
      // Optional: Add enrichment button or auto-enrich after user interaction
      console.log(`💡 TIP: Sales status is ${customersWithStats.some(c => c.activeStatus !== 'Unknown') ? 'available' : 'pending enrichment'}`)
      
    } catch (err) {
      console.error('Error fetching customer data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load customer data')
      setLoading(false)
    }
  }

  // Background enrichment function
  const enrichCustomerData = async (letter: string, customersData: any[]) => {
    try {
      console.log(`🔄 BACKGROUND: Enriching data for "${letter}" customers...`)
      const enrichStart = performance.now()
      
      // Load enrichment data in background
      const [cleaningsData, customersWithSalesData] = await Promise.all([
        lineCleaningService.getLineCleanings({
          fromDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          toDate: new Date().toISOString().split('T')[0]
        }),
        // Use the server-side filtered endpoint or get all customers depending on the letter
        letter === 'all' 
          ? customerService.getCustomers() 
          : customerService.getCustomersByLetter(letter)
      ])
      
      // Process enriched data
      const enrichedCustomers: CustomerWithStats[] = customersData.map(customer => {
        const customerCleanings = cleaningsData.filter(c => c.customerId === customer.id)
        const totalLines = customerCleanings.reduce((sum, c) => sum + (c.linesCleaned || 0), 0)
        const lastCleaning = customerCleanings.length > 0 
          ? customerCleanings.sort((a, b) => new Date(b.cleaningDate).getTime() - new Date(a.cleaningDate).getTime())[0]
          : null
        
        const customerWithSales = customersWithSalesData.find((c: any) => c.id === customer.id)
        const lastSaleDate = customerWithSales?.lastSaleDate || customer.lastSaleDate
        // Preserve server-calculated activeStatus if available, otherwise calculate
        const activeStatus = customerWithSales?.activeStatus || customer.activeStatus || calculateActiveStatus(lastSaleDate)
        
        return {
          ...customer,
          totalLineCleanings: customerCleanings.length,
          lastCleaningDate: lastCleaning?.cleaningDate,
          averageLinesPerCleaning: customerCleanings.length > 0 ? Math.round(totalLines / customerCleanings.length * 10) / 10 : 0,
          lastSaleDate,
          activeStatus,
          latitude: customerWithSales?.latitude || customer.latitude,
          longitude: customerWithSales?.longitude || customer.longitude
        }
      })
      
      // Update cache and state with enriched data
      if (letter === 'all') {
        setAllCustomers(enrichedCustomers)
      } else {
        setLetterCache(prev => ({ ...prev, [letter]: enrichedCustomers }))
      }
      
      // Only update UI if this letter is still selected
      if (selectedLetter === letter) {
        setCustomers(enrichedCustomers)
      }
      
      console.log(`✅ BACKGROUND enrichment completed for "${letter}": ${(performance.now() - enrichStart).toFixed(0)}ms`)
    } catch (err) {
      console.error('Background enrichment failed:', err)
    }
  }

  // Filter and paginate customers (letter filtering is done at load time now)
  const filteredAndPaginatedCustomers = () => {
    let filtered = customers.filter(customer => {
      const matchesSearch = `${customer.name} ${customer.city || ''} ${customer.state || ''} ${customer.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = filterStatus === 'all' || (filterStatus === 'active' ? customer.isActive : !customer.isActive)
      return matchesSearch && matchesStatus
    })

    // Sort alphabetically by name
    filtered.sort((a, b) => getValue(a.name).localeCompare(getValue(b.name)))

    // Calculate pagination
    const totalPages = Math.ceil(filtered.length / pageSize)
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedCustomers = filtered.slice(startIndex, endIndex)

    return {
      customers: paginatedCustomers,
      totalCustomers: filtered.length,
      totalPages,
      currentPage,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1
    }
  }

  const paginationData = filteredAndPaginatedCustomers()

  // Reset to page 1 when filters change
  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const handleStatusFilterChange = (status: 'all' | 'active' | 'inactive') => {
    setFilterStatus(status)
    setCurrentPage(1)
  }

  const handleLetterChange = async (letter: string) => {
    setSelectedLetter(letter)
    setCurrentPage(1)
    await fetchCustomersByLetter(letter)
  }

  const getCustomerActivityStatus = (customer: CustomerWithStats) => {
    // Use the existing lastCleanDate from customer data, or fall back to enriched lastCleaningDate
    const lastServiceDate = (customer as any).lastCleanDate || customer.lastCleaningDate
    
    if (!lastServiceDate) {
      // Check if customer is self-cleaning
      if ((customer as any).selfCleaning) {
        return { status: 'Self Clean', color: 'bg-blue-100 text-blue-800', icon: '🔧' }
      }
      return { status: 'Never Serviced', color: 'bg-gray-100 text-gray-800', icon: '❓' }
    }
    
    const daysSinceLastCleaning = Math.floor((Date.now() - new Date(lastServiceDate).getTime()) / (1000 * 60 * 60 * 24))
    
    // Check if customer needs a visit
    if ((customer as any).needsVisit) {
      return { status: 'Needs Visit', color: 'bg-orange-100 text-orange-800', icon: '🚨' }
    }
    
    if (daysSinceLastCleaning <= 7) {
      return { status: 'Recent', color: 'bg-green-100 text-green-800', icon: '🟢' }
    } else if (daysSinceLastCleaning <= 30) {
      return { status: 'Active', color: 'bg-blue-100 text-blue-800', icon: '🔵' }
    } else if (daysSinceLastCleaning <= 90) {
      return { status: 'Inactive', color: 'bg-yellow-100 text-yellow-800', icon: '🟡' }
    } else {
      return { status: 'Long Overdue', color: 'bg-red-100 text-red-800', icon: '🔴' }
    }
  }

  // Get sales activity status (Active/Late/Lost based on sales)
  const getSalesActivityStatus = (customer: CustomerWithStats) => {
    switch (customer.activeStatus) {
      case 'Active':
        return { status: 'Active', color: 'bg-green-100 text-green-800', icon: '🟢' }
      case 'Late':
        return { status: 'Late', color: 'bg-yellow-100 text-yellow-800', icon: '🟡' }
      case 'Lost':
        return { status: 'Lost', color: 'bg-red-100 text-red-800', icon: '🔴' }
      default:
        return { status: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '❓' }
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  useEffect(() => {
    // Load "A" customers on initial page load
    fetchCustomersByLetter('A')
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">🏢</span>
          </div>
          <p className="text-gray-600">Loading customers...</p>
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
          <p className="text-red-600 mb-4">Error loading customers</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchCustomersByLetter(selectedLetter)}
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
                Customer Management
              </h1>
              <p className="text-gray-600">
                View and manage brewery customers and their service history
              </p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search customers..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500"
              />
              <select
                value={filterStatus}
                onChange={(e) => handleStatusFilterChange(e.target.value as 'all' | 'active' | 'inactive')}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button
                onClick={() => fetchCustomersByLetter(selectedLetter)}
                className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
              >
                <span>🔄</span>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">
                  {selectedLetter === 'all' ? 'Total Customers' : `"${selectedLetter}" Customers`}
                </p>
                <p className="text-3xl font-bold text-blue-600">{customers.length}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {selectedLetter === 'all' ? 'All locations' : `Starting with "${selectedLetter}"`}
                </p>
              </div>
              <div className="text-4xl">🏢</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Sales</p>
                <p className="text-3xl font-bold text-green-600">
                  {customers.filter(c => c.activeStatus === 'Active').length}
                </p>
                <p className="text-xs text-gray-500 mt-1">Within 6 months</p>
              </div>
              <div className="text-4xl">🟢</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Late Sales</p>
                <p className="text-3xl font-bold text-yellow-600">
                  {customers.filter(c => c.activeStatus === 'Late').length}
                </p>
                <p className="text-xs text-gray-500 mt-1">6 months - 1 year</p>
              </div>
              <div className="text-4xl">🟡</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Lost Sales</p>
                <p className="text-3xl font-bold text-red-600">
                  {customers.filter(c => c.activeStatus === 'Lost').length}
                </p>
                <p className="text-xs text-gray-500 mt-1">Over 1 year ago</p>
              </div>
              <div className="text-4xl">🔴</div>
            </div>
          </div>
        </div>

        {/* Customer List */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Customer Directory</h2>
            <div className="text-sm text-gray-600">
              Showing {paginationData.customers.length} of {paginationData.totalCustomers} customers
              {paginationData.totalPages > 1 && (
                <span className="ml-2">| Page {paginationData.currentPage} of {paginationData.totalPages}</span>
              )}
            </div>
          </div>

          {/* Alphabet Filter */}
          <div className="mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-gray-700">Filter by name:</span>
              <button
                onClick={() => handleLetterChange('all')}
                className={`px-3 py-1 text-sm rounded ${
                  selectedLetter === 'all'
                    ? 'bg-brewery-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All
              </button>
              {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').map(letter => (
                <button
                  key={letter}
                  onClick={() => handleLetterChange(letter)}
                  className={`px-3 py-1 text-sm rounded ${
                    selectedLetter === letter
                      ? 'bg-brewery-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Customer</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Location</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Contact</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Line Count</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Service History</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Last Service</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Service Activity</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Sales Status</th>
                </tr>
              </thead>
              <tbody>
                {paginationData.customers.map((customer, index) => {
                  const activity = getCustomerActivityStatus(customer)
                  const salesActivity = getSalesActivityStatus(customer)
                  return (
                    <tr key={customer.id} className={`border-b border-gray-100 hover:bg-blue-50 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-2 px-3 text-gray-900">
                        <div className="font-semibold truncate max-w-xs" title={customer.name}>
                          {customer.name}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-700 text-sm">
                        <div className="truncate max-w-xs" title={`${customer.city || ''}, ${customer.state || ''} ${customer.zip || ''}`}>
                          {customer.city || '-'}, {customer.state || ''} {customer.zip && customer.zip}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-700 text-sm">
                        <div className="truncate max-w-xs">
                          {customer.phone && customer.email 
                            ? `${customer.phone} • ${customer.email}`
                            : customer.phone || customer.email || '-'
                          }
                        </div>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                          {customer.lineCount || (customer as any).onTap ? 'Draft' : ((customer as any).hasDraft ? '?' : '0')}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-700 text-sm">
                        <div className="truncate">
                          {customer.totalLineCleanings || 0} cleanings
                          {(customer.averageLinesPerCleaning || 0) > 0 && (
                            <span className="text-gray-500 ml-2">
                              (avg: {customer.averageLinesPerCleaning})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-600 text-sm">
                        {((customer as any).lastCleanDate || customer.lastCleaningDate) 
                          ? formatDate((customer as any).lastCleanDate || customer.lastCleaningDate) 
                          : ((customer as any).selfCleaning ? 'Self Clean' : 'Never')
                        }
                      </td>
                      <td className="py-2 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${activity.color}`}>
                          <span>{activity.icon}</span>
                          {activity.status }
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex flex-col">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${salesActivity.color} w-fit`}>
                            <span>{salesActivity.icon}</span>
                            {salesActivity.status}
                          </span>
                          {customer.lastSaleDate && (
                            <div className="text-xs text-gray-500 mt-1 truncate">
                              {formatDate(customer.lastSaleDate)}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {paginationData.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                Showing {((paginationData.currentPage - 1) * pageSize) + 1} to {Math.min(paginationData.currentPage * pageSize, paginationData.totalCustomers)} of {paginationData.totalCustomers} customers
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={!paginationData.hasPrevPage}
                  className={`px-3 py-2 text-sm rounded ${
                    paginationData.hasPrevPage
                      ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  First
                </button>
                <button
                  onClick={() => setCurrentPage(paginationData.currentPage - 1)}
                  disabled={!paginationData.hasPrevPage}
                  className={`px-3 py-2 text-sm rounded ${
                    paginationData.hasPrevPage
                      ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-sm bg-brewery-600 text-white rounded">
                  {paginationData.currentPage}
                </span>
                <button
                  onClick={() => setCurrentPage(paginationData.currentPage + 1)}
                  disabled={!paginationData.hasNextPage}
                  className={`px-3 py-2 text-sm rounded ${
                    paginationData.hasNextPage
                      ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Next
                </button>
                <button
                  onClick={() => setCurrentPage(paginationData.totalPages)}
                  disabled={!paginationData.hasNextPage}
                  className={`px-3 py-2 text-sm rounded ${
                    paginationData.hasNextPage
                      ? 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Last
                </button>
              </div>
            </div>
          )}

          {paginationData.totalCustomers === 0 && (
            <div className="text-center py-8">
              <div className="text-gray-400 text-6xl mb-4">🏢</div>
              <p className="text-gray-600">No customers found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CustomerManagement