import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

const AuthCallback: React.FC = () => {
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const { stytchClient, setUser } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isProcessing) return // Prevent duplicate processing
    
    const handleOAuthCallback = async () => {
      setIsProcessing(true)
      try {
        // Get the OAuth token from URL parameters
        const urlParams = new URLSearchParams(window.location.search)
        const token = urlParams.get('token')
        
        if (token) {
          // Authenticate with the OAuth token
          const response = await stytchClient.oauth.authenticate(token, {
            session_duration_minutes: 60 // 60 minutes
          })
          
          if (response.status_code === 200) {
            // Check if user has required role
            const userRoles = response.user?.trusted_metadata?.roles || []
            const hasRequiredRole = userRoles.includes('512-brewing-user')
            
            if (!hasRequiredRole) {
              console.warn('User does not have required 512-brewing-user role')
              await stytchClient.session.revoke()
              setError('Access denied: You do not have permission to access this application. Please contact an administrator.')
              return
            }
            
            // Update user state in AuthContext
            setUser({
              user_id: response.user.user_id,
              email: response.user.emails[0]?.email || '',
              name: response.user.name,
              roles: userRoles
            })
            
            // OAuth authentication successful, redirect to dashboard
            navigate('/')
          } else {
            setError('OAuth authentication failed')
          }
        } else {
          setError('No OAuth token found in URL')
        }
      } catch (error: any) {
        console.error('OAuth callback error:', error)
        setError(error.error_message || 'Authentication failed')
      }
    }

    handleOAuthCallback()
  }, [stytchClient, navigate, setUser, isProcessing]) // Add isProcessing to dependencies

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-red-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-2xl">⚠️</span>
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            Authentication Error
          </h2>
          <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
            <div className="card p-8">
              <div className="rounded-md bg-red-50 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      {error}
                    </h3>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <button
                  onClick={() => navigate('/')}
                  className="btn-primary w-full"
                >
                  Return to Login
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-bold text-2xl">🍺</span>
        </div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brewery-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  )
}

export default AuthCallback