import React, { useState, useEffect } from 'react'

function Dashboard() {
  const [dashboardData, setDashboardData] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    lateCustomers: 0,
    lostCustomers: 0,
    recentServices: 0,
    pendingVisits: 0,
    totalRevenue: 0,
    loading: true
  })

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      // Get a sample of customers to calculate stats quickly
      const [customersResponse, servicesResponse] = await Promise.all([
        fetch('http://localhost:7071/api/customers/letter/A'),
        fetch('http://localhost:7071/api/line-cleanings?fromDate=2024-12-01')
      ])

      const customers = await customersResponse.json()
      const services = await servicesResponse.json()

      // Calculate customer status distribution from sample
      const activeCustomers = customers.filter((c: any) => c.activeStatus === 'Active').length
      const lateCustomers = customers.filter((c: any) => c.activeStatus === 'Late').length
      const lostCustomers = customers.filter((c: any) => c.activeStatus === 'Lost').length
      const needsVisit = customers.filter((c: any) => c.needsVisit).length
      
      // Estimate total from sample (A customers are about 3.8% of total based on our previous data)
      const estimatedTotal = Math.round(customers.length * 26.6) // Rough estimate for all letters
      
      // Calculate recent services (last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const recentServices = services.filter((s: any) => 
        new Date(s.cleaningDate) >= thirtyDaysAgo
      ).length

      setDashboardData({
        totalCustomers: estimatedTotal,
        activeCustomers: Math.round(activeCustomers * 26.6),
        lateCustomers: Math.round(lateCustomers * 26.6),
        lostCustomers: Math.round(lostCustomers * 26.6),
        recentServices,
        pendingVisits: Math.round(needsVisit * 26.6),
        totalRevenue: 0, // Would need sales data
        loading: false
      })
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      setDashboardData(prev => ({ ...prev, loading: false }))
    }
  }

  if (dashboardData.loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">512 Brewing Dashboard</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="flex items-center">
                <div className="p-2 bg-gray-200 rounded-lg w-12 h-12"></div>
                <div className="ml-4 flex-1">
                  <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">512 Brewing Dashboard</h1>
        <div className="flex space-x-2">
          <button 
            onClick={loadDashboardData}
            className="btn-outline flex items-center gap-2"
          >
            <span>🔄</span>
            Refresh
          </button>
        </div>
      </div>

      {/* Key Business Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-2xl">🏢</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Customers</p>
              <p className="text-2xl font-semibold text-gray-900">{dashboardData.totalCustomers.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-2xl">🟢</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Sales</p>
              <p className="text-2xl font-semibold text-green-600">{dashboardData.activeCustomers.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Within 6 months</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <span className="text-2xl">🟡</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Late Sales</p>
              <p className="text-2xl font-semibold text-yellow-600">{dashboardData.lateCustomers.toLocaleString()}</p>
              <p className="text-xs text-gray-500">6 months - 1 year</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <span className="text-2xl">🔴</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Lost Sales</p>
              <p className="text-2xl font-semibold text-red-600">{dashboardData.lostCustomers.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Over 1 year ago</p>
            </div>
          </div>
        </div>
      </div>

      {/* Service & Business Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Service Operations</h3>
            <button 
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'field-service' });
                window.dispatchEvent(event);
              }}
              className="text-brewery-600 hover:text-brewery-700 text-sm font-medium"
            >
              View Details →
            </button>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-xl">🧽</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">Recent Services</p>
                  <p className="text-xs text-gray-500">Last 30 days</p>
                </div>
              </div>
              <p className="text-xl font-semibold text-blue-600">{dashboardData.recentServices}</p>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-xl">🚨</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">Pending Visits</p>
                  <p className="text-xs text-gray-500">Needs attention</p>
                </div>
              </div>
              <p className="text-xl font-semibold text-orange-600">{dashboardData.pendingVisits}</p>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-xl">📊</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">Total Services</p>
                  <p className="text-xs text-gray-500">All time</p>
                </div>
              </div>
              <p className="text-xl font-semibold text-green-600">52K+</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'customers' });
                window.dispatchEvent(event);
              }}
              className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors text-left"
            >
              <div className="text-2xl mb-2">🏢</div>
              <p className="text-sm font-medium text-gray-900">Manage Customers</p>
              <p className="text-xs text-gray-500">View & filter customers</p>
            </button>

            <button 
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'sales' });
                window.dispatchEvent(event);
              }}
              className="p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors text-left"
            >
              <div className="text-2xl mb-2">💰</div>
              <p className="text-sm font-medium text-gray-900">Sales Analytics</p>
              <p className="text-xs text-gray-500">View regional performance</p>
            </button>

            <button 
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'line-cleanings' });
                window.dispatchEvent(event);
              }}
              className="p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors text-left"
            >
              <div className="text-2xl mb-2">🧽</div>
              <p className="text-sm font-medium text-gray-900">Line Cleanings</p>
              <p className="text-xs text-gray-500">Service management</p>
            </button>

            <button 
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'employee-metrics' });
                window.dispatchEvent(event);
              }}
              className="p-4 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors text-left"
            >
              <div className="text-2xl mb-2">👥</div>
              <p className="text-sm font-medium text-gray-900">Employee Metrics</p>
              <p className="text-xs text-gray-500">Performance tracking</p>
            </button>
          </div>
        </div>
      </div>

      {/* Customer Health Summary */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Customer Health Overview</h3>
          <button 
            onClick={() => {
              const event = new CustomEvent('navigate', { detail: 'customers' });
              window.dispatchEvent(event);
            }}
            className="text-brewery-600 hover:text-brewery-700 text-sm font-medium"
          >
            View All Customers →
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-2xl">🟢</span>
            </div>
            <div className="text-2xl font-bold text-green-600 mb-1">
              {Math.round((dashboardData.activeCustomers / dashboardData.totalCustomers) * 100) || 0}%
            </div>
            <p className="text-sm text-gray-600">Active Customers</p>
            <p className="text-xs text-gray-500 mt-1">Within 6 months</p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-100 flex items-center justify-center">
              <span className="text-2xl">🟡</span>
            </div>
            <div className="text-2xl font-bold text-yellow-600 mb-1">
              {Math.round((dashboardData.lateCustomers / dashboardData.totalCustomers) * 100) || 0}%
            </div>
            <p className="text-sm text-gray-600">Late Customers</p>
            <p className="text-xs text-gray-500 mt-1">6 months - 1 year</p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
              <span className="text-2xl">🔴</span>
            </div>
            <div className="text-2xl font-bold text-red-600 mb-1">
              {Math.round((dashboardData.lostCustomers / dashboardData.totalCustomers) * 100) || 0}%
            </div>
            <p className="text-sm text-gray-600">Lost Customers</p>
            <p className="text-xs text-gray-500 mt-1">Over 1 year ago</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard