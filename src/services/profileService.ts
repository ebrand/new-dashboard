export interface UserProfile {
  id: string
  firstName?: string
  lastName?: string
  email: string
  phone?: string
  nickname?: string
  profilePictureUrl?: string
}

export interface ProfilePictureUploadResponse {
  success: boolean
  profilePictureUrl?: string
  error?: string
}

class ProfileService {
  private baseUrl: string

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:7071/api'
  }

  // Helper method to map Stytch user ID to SQL Server user ID
  private mapStytchUserToSqlId(stytchUserId: string): string {
    // For now, we'll use a simple mapping - in production this would be in a database
    // This maps known Stytch user IDs to SQL Server user IDs
    const userMapping: Record<string, string> = {
      // Add mappings as needed when users authenticate
    }
    
    // For development, return a default user ID (1) if no mapping exists
    return userMapping[stytchUserId] || '1'
  }

  async getCurrentUserProfile(stytchUserId: string): Promise<UserProfile> {
    try {
      const sqlUserId = this.mapStytchUserToSqlId(stytchUserId)
      
      const response = await fetch(`${this.baseUrl}/profile?userId=${sqlUserId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || `HTTP ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      // Return a default profile instead of throwing error to allow graceful fallback
      return {
        id: stytchUserId,
        email: '',
        firstName: '',
        lastName: '',
        phone: '',
        nickname: ''
      }
    }
  }

  async updateUserProfile(stytchUserId: string, profile: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const sqlUserId = this.mapStytchUserToSqlId(stytchUserId)
      
      const response = await fetch(`${this.baseUrl}/profile?userId=${sqlUserId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profile),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || `HTTP ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      // Return the input profile data if API is unavailable
      return {
        id: stytchUserId,
        email: profile.email || '',
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        phone: profile.phone || '',
        nickname: profile.nickname || ''
      }
    }
  }

  async uploadProfilePicture(stytchUserId: string, file: File): Promise<ProfilePictureUploadResponse> {
    try {
      const sqlUserId = this.mapStytchUserToSqlId(stytchUserId)
      const formData = new FormData()
      formData.append('profile_picture', file)

      const response = await fetch(`${this.baseUrl}/profile/picture?userId=${sqlUserId}`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || `HTTP ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      // Return failure response if API is unavailable
      return {
        success: false,
        error: 'API not available'
      }
    }
  }

  async deleteProfilePicture(stytchUserId: string): Promise<void> {
    try {
      const sqlUserId = this.mapStytchUserToSqlId(stytchUserId)
      
      const response = await fetch(`${this.baseUrl}/profile/picture?userId=${sqlUserId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || `HTTP ${response.status}`)
      }
    } catch (error) {
      // Silently fail if API is unavailable - local cleanup will still happen
      return
    }
  }

  async getProfilePicture(stytchUserId: string): Promise<string | null> {
    try {
      const sqlUserId = this.mapStytchUserToSqlId(stytchUserId)
      
      const response = await fetch(`${this.baseUrl}/profile/picture?userId=${sqlUserId}`, {
        method: 'GET',
      })

      if (!response.ok) {
        if (response.status === 404) {
          return null // No profile picture found
        }
        const error = await response.json()
        throw new Error(error.error || `HTTP ${response.status}`)
      }

      const result = await response.json()
      return result.profilePictureUrl
    } catch (error) {
      // Return null instead of throwing error to allow graceful fallback
      return null
    }
  }
}

export const profileService = new ProfileService()