import React, { useState, useRef, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { profileService } from '../services/profileService'

interface LocalUserProfile {
  profilePictureUrl?: string
  firstName?: string
  lastName?: string
  email: string
  phone?: string
  nickname?: string
}

const UserProfile: React.FC = () => {
  const { user, setUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [profilePictureKey, setProfilePictureKey] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [profileData, setProfileData] = useState<LocalUserProfile>({
    firstName: user?.name?.first_name || '',
    lastName: user?.name?.last_name || '',
    email: user?.email || '',
    phone: '',
    nickname: '',
    profilePictureUrl: user?.profilePictureUrl
  })
  const [originalProfileData, setOriginalProfileData] = useState<LocalUserProfile>({
    firstName: user?.name?.first_name || '',
    lastName: user?.name?.last_name || '',
    email: user?.email || '',
    phone: '',
    nickname: '',
    profilePictureUrl: user?.profilePictureUrl
  })
  const [isLoading, setIsLoading] = useState(true)

  // Load profile data when user changes
  useEffect(() => {
    const loadProfileData = async () => {
      if (!user?.user_id) {
        setIsLoading(false)
        return
      }
      
      setIsLoading(true)
      
      // Always check localStorage first for saved data
      const savedProfileStr = localStorage.getItem(`userProfile_${user.user_id}`)
      let savedProfile = null
      
      if (savedProfileStr) {
        try {
          savedProfile = JSON.parse(savedProfileStr)
        } catch (e) {
          console.error('Failed to parse saved profile:', e)
        }
      }
      
      // Try to fetch from the API
      const apiProfile = await profileService.getCurrentUserProfile(user.user_id)
      
      // Merge API data with localStorage data (localStorage takes precedence for edited fields)
      const loadedProfile = {
        firstName: savedProfile?.firstName || apiProfile.firstName || user.name?.first_name || '',
        lastName: savedProfile?.lastName || apiProfile.lastName || user.name?.last_name || '',
        email: apiProfile.email || user.email || '',
        phone: savedProfile?.phone || apiProfile.phone || '',
        nickname: savedProfile?.nickname || apiProfile.nickname || '',
        profilePictureUrl: savedProfile?.profilePictureUrl || undefined
      }
      
      setProfileData(loadedProfile)
      setOriginalProfileData(loadedProfile)
      
      // Load profile picture (API picture only if no localStorage picture exists)
      if (!savedProfile?.profilePictureUrl) {
        const profilePictureUrl = await profileService.getProfilePicture(user.user_id)
        if (profilePictureUrl) {
          setProfileData(prev => ({ ...prev, profilePictureUrl }))
          setOriginalProfileData(prev => ({ ...prev, profilePictureUrl }))
        }
      }
      
      setIsLoading(false)
    }

    if (user?.user_id) {
      loadProfileData()
    }
  }, [user?.user_id]) // Only depend on user ID changes

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validation
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB')
      return
    }

    // Upload with loading state
    setIsUploading(true)
    try {
      await uploadProfilePicture(file)
    } catch (error) {
      console.error('Failed to upload profile picture:', error)
      alert('Failed to upload profile picture')
    } finally {
      setIsUploading(false)
    }
  }

  const uploadProfilePicture = async (file: File) => {
    if (!user?.user_id) return
    
    
    try {
      // First try to upload via API
      try {
        const response = await profileService.uploadProfilePicture(user.user_id, file)
        if (response.success) {
          // After successful upload, fetch the profile picture as base64
          try {
            const profilePictureUrl = await profileService.getProfilePicture(user.user_id)
            if (profilePictureUrl) {
              setProfileData(prev => ({ ...prev, profilePictureUrl }))
              setProfilePictureKey(prev => prev + 1)
              
              // Store in localStorage as backup
              const savedProfile = { ...profileData, profilePictureUrl }
              localStorage.setItem(`userProfile_${user.user_id}`, JSON.stringify(savedProfile))
              
              // Update auth context
              if (setUser) {
                setUser({ ...user, profilePictureUrl })
              }
              
              return
            }
          } catch (fetchError) {
          }
        }
      } catch (apiError) {
      }
      
      // Fallback to base64 storage if API is not available
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target?.result as string)
        reader.readAsDataURL(file)
      })
      
      
      // Update profile data with base64 URL
      setProfileData(prev => {
        return { ...prev, profilePictureUrl: base64 }
      })
      setProfilePictureKey(prev => prev + 1)
      
      // Store in localStorage
      const savedProfile = { ...profileData, profilePictureUrl: base64 }
      localStorage.setItem(`userProfile_${user.user_id}`, JSON.stringify(savedProfile))
      
      // Update auth context
      if (setUser) {
        setUser({ ...user, profilePictureUrl: base64 })
      }
    } catch (error) {
      console.error('Failed to upload profile picture:', error)
      throw error
    }
  }

  const deleteProfilePicture = async () => {
    if (!user?.user_id) return
    
    try {
      // First try to delete via API
      try {
        await profileService.deleteProfilePicture(user.user_id)
      } catch (apiError) {
      }
      
      // Clean up blob URL if it exists
      if (profileData.profilePictureUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(profileData.profilePictureUrl)
      }
      
      // Update local state
      setProfileData(prev => ({ ...prev, profilePictureUrl: undefined }))
      setProfilePictureKey(prev => prev + 1)
      
      // Update localStorage
      const savedProfile = { ...profileData, profilePictureUrl: undefined }
      localStorage.setItem(`userProfile_${user.user_id}`, JSON.stringify(savedProfile))
      
      // Update auth context
      if (setUser) {
        setUser({ ...user, profilePictureUrl: undefined })
      }
    } catch (error) {
      console.error('Failed to delete profile picture:', error)
      alert('Failed to delete profile picture')
    }
  }

  // Cleanup blob URLs when component unmounts
  React.useEffect(() => {
    return () => {
      if (profileData.profilePictureUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(profileData.profilePictureUrl)
      }
    }
  }, [profileData.profilePictureUrl])

  const handleSave = async () => {
    if (!user?.user_id) return
    
    // Try to save via API (will return data even if API is down)
    const updatedProfile = await profileService.updateUserProfile(user.user_id, {
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      phone: profileData.phone,
      nickname: profileData.nickname
    })
    
    // Always save to localStorage
    const savedProfile = { ...profileData }
    localStorage.setItem(`userProfile_${user.user_id}`, JSON.stringify(savedProfile))
    
    // Update auth context with new user data
    if (setUser) {
      setUser({
        ...user,
        name: {
          first_name: profileData.firstName,
          last_name: profileData.lastName
        },
        profilePictureUrl: profileData.profilePictureUrl
      })
    }
    
    // Exit editing mode after successful save
    setIsEditing(false)
    setOriginalProfileData({ ...profileData })
  }

  const handleCancel = () => {
    // Revert to original profile data
    setProfileData({ ...originalProfileData })
    setIsEditing(false)
  }

  const getUserInitials = () => {
    if (profileData.firstName && profileData.lastName) {
      return `${profileData.firstName.charAt(0)}${profileData.lastName.charAt(0)}`.toUpperCase()
    }
    if (profileData.email) {
      return profileData.email.charAt(0).toUpperCase()
    }
    return 'U'
  }


  if (isLoading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="w-16 h-16 bg-brewery-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
                <span className="text-white font-bold text-2xl">👤</span>
              </div>
              <p className="text-gray-600">Loading profile...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="text-gray-600 mt-2">Manage your account information and preferences</p>
        </div>

        {/* Profile Picture Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Profile Picture</h2>
          
          <div className="flex items-center space-x-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 ring-4 ring-white shadow-lg">
                {profileData.profilePictureUrl ? (
                  <img
                    key={`profile-pic-${profilePictureKey}`}
                    src={profileData.profilePictureUrl}
                    alt="Profile picture"
                    className="h-full w-full rounded-full object-cover"
                    onError={(e) => {
                      console.error('Failed to load profile picture:', e)
                      // Fallback to initials if image fails to load
                      setProfileData(prev => ({ ...prev, profilePictureUrl: undefined }))
                    }}
                  />
                ) : (
                  <div className="h-full w-full bg-brewery-600 flex items-center justify-center">
                    <span className="text-white text-2xl font-bold">{getUserInitials()}</span>
                  </div>
                )}
              </div>
              
              {/* Upload button overlay */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="absolute bottom-0 right-0 bg-brewery-600 hover:bg-brewery-700 disabled:opacity-50 text-white p-2 rounded-full shadow-lg transition-colors duration-200"
              >
                {isUploading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-medium text-gray-900">Upload a new photo</h3>
              <p className="text-gray-600 text-sm mt-1">
                JPG, PNG or GIF. Max file size 5MB.
              </p>
              
              <div className="flex items-center space-x-4 mt-4">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="px-4 py-2 bg-brewery-600 hover:bg-brewery-700 disabled:opacity-50 text-white rounded-lg transition-colors duration-200"
                >
                  {isUploading ? 'Uploading...' : 'Upload Photo'}
                </button>
                
                {profileData.profilePictureUrl && (
                  <button
                    onClick={deleteProfilePicture}
                    className="px-4 py-2 text-gray-600 hover:text-red-600 transition-colors duration-200"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Information Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className="px-4 py-2 bg-brewery-600 hover:bg-brewery-700 text-white rounded-lg transition-colors duration-200"
            >
              {isEditing ? 'Save Changes' : 'Edit Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.firstName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brewery-500 focus:border-brewery-500"
                />
              ) : (
                <p className="text-gray-900 py-2">{profileData.firstName || 'Not provided'}</p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brewery-500 focus:border-brewery-500"
                />
              ) : (
                <p className="text-gray-900 py-2">{profileData.lastName || 'Not provided'}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <p className="text-gray-900 py-2">{profileData.email}</p>
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              {isEditing ? (
                <input
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brewery-500 focus:border-brewery-500"
                />
              ) : (
                <p className="text-gray-900 py-2">{profileData.phone || 'Not provided'}</p>
              )}
            </div>

            {/* Nickname */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nickname
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.nickname}
                  onChange={(e) => setProfileData(prev => ({ ...prev, nickname: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brewery-500 focus:border-brewery-500"
                />
              ) : (
                <p className="text-gray-900 py-2">{profileData.nickname || 'Not provided'}</p>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="flex items-center justify-end space-x-4 mt-6 pt-6 border-t border-gray-200">
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2 bg-brewery-600 hover:bg-brewery-700 text-white rounded-lg transition-colors duration-200"
              >
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserProfile