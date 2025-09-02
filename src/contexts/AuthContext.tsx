import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { StytchUIClient } from '@stytch/vanilla-js'

interface User {
  user_id: string
  email: string
  name?: {
    first_name?: string
    last_name?: string
  }
  profilePictureUrl?: string
  roles?: string[]
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, firstName?: string, lastName?: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
  stytchClient: StytchUIClient
}

const AuthContext = createContext<AuthContextType | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

// Create Stytch client at module level to avoid multiple instances
const stytchClient = new StytchUIClient(
  import.meta.env.VITE_STYTCH_PUBLIC_TOKEN
)

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check if user has an active session
        const sessionToken = stytchClient.session.getTokens()?.session_jwt || stytchClient.session.getTokens()?.session_token
        
        if (sessionToken) {
          // Try to get session data
          const sessionData = await stytchClient.session.authenticate({
            session_token: sessionToken
          })
          
          if (sessionData && sessionData.status_code === 200) {
            // Check if user has required role
            const userRoles = sessionData.user?.trusted_metadata?.roles || []
            const hasRequiredRole = userRoles.includes('512-brewing-user')
            
            if (!hasRequiredRole) {
              console.warn('User does not have required 512-brewing-user role')
              await stytchClient.session.revoke()
              setUser(null)
              setIsLoading(false)
              return
            }
            
            // User is authenticated and has required role
            const baseUser = {
              user_id: sessionData.session?.user_id || '',
              email: sessionData.session?.authentication_factors?.[0]?.email_factor?.email_address || sessionData.user?.emails?.[0]?.email || '',
              name: sessionData.user?.name,
              roles: userRoles
            }
            
            // Try to load saved profile data including profile picture
            const savedProfileStr = localStorage.getItem(`userProfile_${baseUser.user_id}`)
            let savedProfile = null
            
            if (savedProfileStr) {
              try {
                savedProfile = JSON.parse(savedProfileStr)
              } catch (e) {
                console.error('Failed to parse saved profile:', e)
              }
            }
            
            setUser({
              ...baseUser,
              profilePictureUrl: savedProfile?.profilePictureUrl
            })
          }
        }
      } catch (error) {
        console.log('No active session found:', error)
        // Clear any stale tokens
        try {
          await stytchClient.session.revoke()
        } catch (revokeError) {
          console.log('Error revoking stale session:', revokeError)
        }
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()
  }, []) // Remove stytchClient dependency since it's now constant

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const response = await stytchClient.passwords.authenticate({
        email,
        password
      })
      
      if (response.status_code === 200) {
        setUser({
          user_id: response.user.user_id,
          email: response.user.emails[0]?.email || email,
          name: response.user.name
        })
      } else {
        throw new Error('Login failed')
      }
    } catch (error: any) {
      console.error('Login error:', error)
      throw new Error(error.error_message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const signup = async (email: string, password: string, firstName?: string, lastName?: string) => {
    setIsLoading(true)
    try {
      const response = await stytchClient.passwords.create({
        email,
        password,
        name: firstName && lastName ? {
          first_name: firstName,
          last_name: lastName
        } : undefined
      })
      
      if (response.status_code === 200 || response.status_code === 201) {
        setUser({
          user_id: response.user.user_id,
          email: response.user.emails[0]?.email || email,
          name: response.user.name
        })
      } else {
        throw new Error('Signup failed')
      }
    } catch (error: any) {
      console.error('Signup error:', error)
      throw new Error(error.error_message || 'Signup failed')
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithGoogle = async () => {
    setIsLoading(true)
    try {
      const redirectUrl = `${window.location.origin}/authenticate`
      
      // Start Google OAuth flow with PKCE
      await stytchClient.oauth.google.start({
        login_redirect_url: redirectUrl,
        signup_redirect_url: redirectUrl,
        pkce_required: true
      })
    } catch (error: any) {
      console.error('Google OAuth error:', error)
      setIsLoading(false)
      throw new Error(error.error_message || 'Google login failed')
    }
  }

  const logout = async () => {
    setIsLoading(true)
    try {
      // Try to revoke the session
      await stytchClient.session.revoke()
    } catch (error: any) {
      console.log('Error revoking session (expected if no active session):', error)
      // Don't throw error - proceed with cleanup
    } finally {
      // Always clear local state regardless of server response
      setUser(null)
      
      // Clear any stored user data
      if (user?.user_id) {
        localStorage.removeItem(`userProfile_${user.user_id}`)
      }
      
      // Clear any OAuth state
      localStorage.removeItem('stytch_oauth_code_verifier')
      localStorage.removeItem('stytch_oauth_state')
      
      setIsLoading(false)
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    signup,
    loginWithGoogle,
    logout,
    setUser,
    stytchClient
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}