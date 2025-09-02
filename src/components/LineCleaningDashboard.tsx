import React, { useState, useEffect } from 'react'
import { useDeviceMode } from '../contexts/DeviceModeContext'

interface Vessel {
  id: number
  name: string
  vesselType: string
  capacity: number | null
  status: string | null
  location: string | null
  sanitary: number
  needsCleaning: boolean
  sanitaryStatus: string
}

interface CleaningSummary {
  totalVessels: number
  needsCleaning: number
  inProgress: number
  clean: number
}

interface VesselCleaningData {
  vessels: Vessel[]
  summary: CleaningSummary
}

const LineCleaningDashboard: React.FC = () => {
  const [vesselData, setVesselData] = useState<VesselCleaningData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingVessel, setUpdatingVessel] = useState<number | null>(null)
  const { isIpadMode } = useDeviceMode()

  const fetchVesselData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('http://localhost:7071/api/vessels/cleaning')
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API Error ${response.status}: ${errorText}`)
      }
      
      const data: VesselCleaningData = await response.json()
      setVesselData(data)
    } catch (err) {
      console.error('Error fetching vessel cleaning data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load vessel data')
    } finally {
      setLoading(false)
    }
  }

  const updateVesselStatus = async (vesselId: number, newStatus: number) => {
    try {
      setUpdatingVessel(vesselId)
      
      const response = await fetch(`http://localhost:7071/api/vessels/${vesselId}/sanitary`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sanitary: newStatus })
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to update vessel: ${errorText}`)
      }
      
      // Refresh the data
      await fetchVesselData()
    } catch (err) {
      console.error('Error updating vessel status:', err)
      setError(err instanceof Error ? err.message : 'Failed to update vessel')
    } finally {
      setUpdatingVessel(null)
    }
  }

  const getStatusColor = (sanitaryStatus: string) => {
    switch (sanitaryStatus) {
      case 'Needs Cleaning':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'In Progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'Clean':
        return 'bg-green-100 text-green-800 border-green-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (sanitaryStatus: string) => {
    switch (sanitaryStatus) {
      case 'Needs Cleaning':
        return '🧹'
      case 'In Progress':
        return '⏳'
      case 'Clean':
        return '✅'
      default:
        return '❓'
    }
  }

  useEffect(() => {
    fetchVesselData()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">🧹</span>
          </div>
          <p className="text-gray-600">Loading vessel cleaning data...</p>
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
          <p className="text-red-600 mb-4">Error loading vessel data</p>
          <p className="text-gray-600 text-sm">{error}</p>
          <button 
            onClick={() => fetchVesselData()}
            className="mt-4 px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!vesselData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-400 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">🧹</span>
          </div>
          <p className="text-gray-600">No vessel data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${isIpadMode ? 'p-4' : 'p-6'} min-h-screen`}>
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Line Cleaning Dashboard
          </h1>
          <p className="text-gray-600">
            Track vessel sanitary status and manage cleaning tasks
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Vessels</p>
                <p className="text-3xl font-bold text-gray-900">{vesselData.summary.totalVessels}</p>
              </div>
              <div className="text-4xl">🏭</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Need Cleaning</p>
                <p className="text-3xl font-bold text-red-600">{vesselData.summary.needsCleaning}</p>
              </div>
              <div className="text-4xl">🧹</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">In Progress</p>
                <p className="text-3xl font-bold text-yellow-600">{vesselData.summary.inProgress}</p>
              </div>
              <div className="text-4xl">⏳</div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Clean</p>
                <p className="text-3xl font-bold text-green-600">{vesselData.summary.clean}</p>
              </div>
              <div className="text-4xl">✅</div>
            </div>
          </div>
        </div>

        {/* Vessel List */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">All Vessels</h2>
            <button
              onClick={() => fetchVesselData()}
              className="px-4 py-2 bg-brewery-600 text-white rounded-lg hover:bg-brewery-700 flex items-center gap-2"
            >
              <span>🔄</span>
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Vessel</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Location</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Capacity</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vesselData.vessels.map((vessel) => (
                  <tr key={vessel.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="font-medium text-gray-900">{vessel.name || `Vessel ${vessel.id}`}</div>
                    </td>
                    <td className="py-4 px-4 text-gray-600">
                      {vessel.vesselType || 'Unknown'}
                    </td>
                    <td className="py-4 px-4 text-gray-600">
                      {vessel.location || 'Not specified'}
                    </td>
                    <td className="py-4 px-4 text-gray-600">
                      {vessel.capacity ? `${vessel.capacity}L` : 'Unknown'}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(vessel.sanitaryStatus)}`}>
                        <span>{getStatusIcon(vessel.sanitaryStatus)}</span>
                        {vessel.sanitaryStatus}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex gap-2">
                        {vessel.sanitary === 0 && (
                          <button
                            onClick={() => updateVesselStatus(vessel.id, 1)}
                            disabled={updatingVessel === vessel.id}
                            className="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50 text-sm"
                          >
                            {updatingVessel === vessel.id ? '⏳' : 'Start Cleaning'}
                          </button>
                        )}
                        {vessel.sanitary === 1 && (
                          <button
                            onClick={() => updateVesselStatus(vessel.id, 2)}
                            disabled={updatingVessel === vessel.id}
                            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm"
                          >
                            {updatingVessel === vessel.id ? '⏳' : 'Mark Clean'}
                          </button>
                        )}
                        {vessel.sanitary >= 2 && (
                          <button
                            onClick={() => updateVesselStatus(vessel.id, 0)}
                            disabled={updatingVessel === vessel.id}
                            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm"
                          >
                            {updatingVessel === vessel.id ? '⏳' : 'Mark Dirty'}
                          </button>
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
    </div>
  )
}

export default LineCleaningDashboard