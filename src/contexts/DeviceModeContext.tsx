import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export type DeviceMode = 'desktop' | 'ipad'

interface DeviceModeContextType {
  deviceMode: DeviceMode
  setDeviceMode: (mode: DeviceMode) => void
  isIpadMode: boolean
}

const DeviceModeContext = createContext<DeviceModeContextType | undefined>(undefined)

interface DeviceModeProviderProps {
  children: ReactNode
}

export function DeviceModeProvider({ children }: DeviceModeProviderProps) {
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    // Load from localStorage or default to desktop
    const saved = localStorage.getItem('deviceMode')
    return (saved as DeviceMode) || 'desktop'
  })

  const isIpadMode = deviceMode === 'ipad'

  useEffect(() => {
    // Save to localStorage whenever mode changes
    localStorage.setItem('deviceMode', deviceMode)
    
    // Add keyboard shortcut (Ctrl/Cmd + D) to toggle device mode
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'd' && !event.shiftKey && !event.altKey) {
        event.preventDefault()
        setDeviceMode(prev => prev === 'desktop' ? 'ipad' : 'desktop')
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])
  
  useEffect(() => {
    // Apply layout optimizations based on device mode
    const body = document.body
    const html = document.documentElement
    
    if (deviceMode === 'ipad') {
      // iPad mode: Optimize layout for 1366px width while maintaining desktop design
      // Apply max-width to the main app container rather than body to avoid unwanted margins
      const appContainer = document.querySelector('[data-app-container]') as HTMLElement
      if (appContainer) {
        appContainer.style.maxWidth = '1366px'
        appContainer.style.margin = '0 auto'
      }
      
      // Add a subtle indicator for iPad mode
      const existingLabel = document.getElementById('device-mode-label')
      if (existingLabel) {
        existingLabel.remove()
      }
      
      const label = document.createElement('div')
      label.id = 'device-mode-label'
      label.style.position = 'fixed'
      label.style.top = '10px'
      label.style.right = '10px'
      label.style.backgroundColor = '#374151'
      label.style.color = 'white'
      label.style.padding = '4px 8px'
      label.style.borderRadius = '4px'
      label.style.fontSize = '11px'
      label.style.fontWeight = '500'
      label.style.zIndex = '9999'
      label.style.fontFamily = 'system-ui, -apple-system, sans-serif'
      label.style.opacity = '0.8'
      label.textContent = '1366px'
      document.body.appendChild(label)
      
    } else {
      // Desktop mode: Remove all constraints for full responsive behavior
      const appContainer = document.querySelector('[data-app-container]') as HTMLElement
      if (appContainer) {
        appContainer.style.maxWidth = ''
        appContainer.style.margin = ''
      }
      
      // Remove device label
      const existingLabel = document.getElementById('device-mode-label')
      if (existingLabel) {
        existingLabel.remove()
      }
    }
  }, [deviceMode])

  const value = {
    deviceMode,
    setDeviceMode,
    isIpadMode
  }

  return (
    <DeviceModeContext.Provider value={value}>
      {children}
    </DeviceModeContext.Provider>
  )
}

export function useDeviceMode() {
  const context = useContext(DeviceModeContext)
  if (context === undefined) {
    throw new Error('useDeviceMode must be used within a DeviceModeProvider')
  }
  return context
}