import React from 'react'

interface VesselStatusIndicatorProps {
  sanitaryStatus: string
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const VesselStatusIndicator: React.FC<VesselStatusIndicatorProps> = ({
  sanitaryStatus,
  size = 'md',
  showLabel = true
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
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

  const getStatusIcon = (status: string) => {
    switch (status) {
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

  const getSizeClasses = (size: string) => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs'
      case 'lg':
        return 'px-4 py-2 text-base'
      default:
        return 'px-3 py-1 text-sm'
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full font-medium border ${getStatusColor(sanitaryStatus)} ${getSizeClasses(size)}`}
    >
      <span>{getStatusIcon(sanitaryStatus)}</span>
      {showLabel && sanitaryStatus}
    </span>
  )
}

export default VesselStatusIndicator