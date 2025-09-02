import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'
import { itemService } from '../services/apiService'
import type { Item } from '../services/apiService'

const ItemManagement: React.FC = () => {
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [filterType, setFilterType] = useState<string>('all')
  const { isIpadMode } = useDeviceMode()

  // Helper function to handle array values from Cosmos DB
  const getValue = (value: any) => Array.isArray(value) ? (value[0] || '') : (value || '')

  const fetchItems = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await itemService.getItems()
      setItems(data)
    } catch (err) {
      console.error('Error fetching items:', err)
      setError(err instanceof Error ? err.message : 'Failed to load items')
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = items.filter(item => {
    const matchesSearch = `${getValue(item.description) || getValue(item.itemName) || ''} ${getValue(item.shortName) || ''} ${getValue(item.category) || ''} ${getValue(item.type) || ''} ${getValue(item.id) || ''}`.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'active' ? getValue(item.isActive) : !getValue(item.isActive))
    const matchesType = filterType === 'all' || getValue(item.type) === filterType || (!getValue(item.type) && filterType === 'unknown')
    return matchesSearch && matchesStatus && matchesType
  }).sort((a, b) => {
    // Sort by product name (description first, then itemName, then shortName)
    const nameA = (getValue(a.description) || getValue(a.itemName) || getValue(a.shortName) || '').toLowerCase()
    const nameB = (getValue(b.description) || getValue(b.itemName) || getValue(b.shortName) || '').toLowerCase()
    return nameA.localeCompare(nameB)
  })

  const uniqueTypes = Array.from(new Set(items.map(item => getValue(item.type) || 'unknown'))).sort()

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800'
  }

  const formatVolume = (volume: number | null | undefined) => {
    if (!volume) return '-'
    return `${volume} ${volume === 1 ? 'unit' : 'units'}`
  }

  useEffect(() => {
    fetchItems()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">📦</span>
          </div>
          <p className="text-gray-600">Loading products...</p>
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
          <p className="text-red-600 mb-4">Error loading products</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchItems()}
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
                Product Management
              </h1>
              <p className="text-gray-600">
                View and manage brewery products and inventory items
              </p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
                className="px-4 py-2 pr-8 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500 min-w-32"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 pr-8 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brewery-500 min-w-40"
              >
                <option value="all">All Types</option>
                {uniqueTypes.map(type => (
                  <option key={type} value={type}>
                    {type === 'unknown' ? 'Unknown' : type}
                  </option>
                ))}
              </select>
              <button
                onClick={() => fetchItems()}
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
                <p className="text-gray-600 text-sm">Total Products</p>
                <p className="text-3xl font-bold text-blue-600">{items.length}</p>
                <p className="text-xs text-gray-500 mt-1">All items</p>
              </div>
              <div className="text-4xl">📦</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Products</p>
                <p className="text-3xl font-bold text-green-600">
                  {items.filter(i => i.isActive).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">Currently available</p>
              </div>
              <div className="text-4xl">✅</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Product Types</p>
                <p className="text-3xl font-bold text-purple-600">{uniqueTypes.length}</p>
                <p className="text-xs text-gray-500 mt-1">Categories</p>
              </div>
              <div className="text-4xl">🏷️</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Search Results</p>
                <p className="text-3xl font-bold text-orange-600">{filteredItems.length}</p>
                <p className="text-xs text-gray-500 mt-1">Matching filters</p>
              </div>
              <div className="text-4xl">🔍</div>
            </div>
          </div>
        </div>

        {/* Product List */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Product Catalog</h2>
            <div className="text-sm text-gray-600">
              {filteredItems.length} product{filteredItems.length !== 1 ? 's' : ''}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Description</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Category</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Volume</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Unit</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Created</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4 text-gray-900 font-medium">
                      <div>
                        <div className="font-semibold">
                          {getValue(item.description) || getValue(item.itemName) || getValue(item.shortName) || 'Unnamed Product'}
                        </div>
                        <div className="text-sm text-gray-500">SKU: {item.id.replace('mysql-item-', '')}</div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-gray-700">
                      <div className="max-w-xs truncate" title={item.description ?? ''}>
                        {item.description || '-'}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {item.type || 'Unknown'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-700">
                      {item.category || '-'}
                    </td>
                    <td className="py-4 px-4 text-gray-700 text-center">
                      {formatVolume(item.volume)}
                    </td>
                    <td className="py-4 px-4 text-gray-700">
                      {item.unitOfMeasure || '-'}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(item.isActive)}`}>
                        <span>{item.isActive ? '✅' : '❌'}</span>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-600 text-sm">
                      {new Date(item.createdAt).toLocaleDateString('en-US', {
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

          {filteredItems.length === 0 && (
            <div className="text-center py-8">
              <div className="text-gray-400 text-6xl mb-4">📦</div>
              <p className="text-gray-600">No products found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ItemManagement