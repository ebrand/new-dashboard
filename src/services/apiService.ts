// API Service for 512 Brewing Cosmos DB API

// Base API URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:7071/api'

// Type definitions matching our Cosmos DB models
export interface User {
  id: string
  email: string
  encryptedPassword?: string
  resetPasswordToken?: string | null
  resetPasswordSentAt?: string | null
  rememberCreatedAt?: string | null
  signInCount: number
  currentSignInAt?: string | null
  lastSignInAt?: string | null
  currentSignInIp?: string | null
  lastSignInIp?: string | null
  createdAt: string
  updatedAt: string
  confirmationToken?: string | null
  confirmedAt?: string | null
  confirmationSentAt?: string | null
}

export interface Employee {
  id: string
  firstName?: string
  lastName?: string
  fullNameProperty?: string
  email?: string
  phone?: string
  isActive: boolean
  role?: string
  createdAt: string
  updatedAt: string
  fullName?: string // computed property
}

export interface Customer {
  id: string
  name: string
  address?: string | null
  city?: string
  state?: string
  zip?: string
  phone?: string | null
  email?: string | null
  regionId?: string | null
  customerType?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  lineCount?: number | null
  serviceFrequency?: string | null
  notes?: string | null
}

export interface Item {
  id: string
  description?: string
  shortName?: string
  packageStyleId?: string | null
  createdAt: string
  updatedAt: string
  color?: string
  activeStatus?: string
  itemName?: string
  type?: string
  unitOfMeasure?: string
  availability?: string
  baseItemId?: number | null
  volume?: number | null
  isActive: boolean
  category?: string
}

export interface LineCleaning {
  id: string
  customerId: string
  cleaningDate: string
  numberOfLines?: number | null
  employeeId?: string | null
  employeeName?: string | null
  linesCleaned?: number | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  efficiency?: number | null
  serviceType: string
}

export interface Sale {
  id: string
  originalId?: number | null
  customerId: string
  invoiceDate?: string | null
  itemId?: string | null
  quantity?: number | null
  employeeId?: number | null
  price?: number | null
  createdAt: string
  updatedAt: string
  tabcPermit?: string | null
  transactionNumber?: string | null
  type?: string | null
  lastModified?: string | null
  lastModifiedBy?: string | null
  num?: string | null
  sourceName?: string | null
  nameAddress?: string | null
}

export interface MigrationStatus {
  message: string
  counts: {
    users: number
    items: number
    customers: number
    employees: number
    line_cleanings: number
    sales: number
  }
  sample_data: {
    sample_user?: string | null
    sample_item?: string | null
    sample_customer?: string | null
    sample_employee?: string | null
    sample_line_cleaning?: string | null
    sample_sale?: string | null
  }
  timestamp: string
}

// Error handling
export class ApiError extends Error {
  public status: number
  
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Base API class
class BaseApiService {
  protected async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new ApiError(response.status, error.error || `HTTP ${response.status}`)
    }

    return response.json()
  }
}

// User service
class UserService extends BaseApiService {
  async getUsers(): Promise<User[]> {
    return this.request<User[]>('/users')
  }

  async getUserByEmail(email: string): Promise<User> {
    return this.request<User>(`/users/${encodeURIComponent(email)}`)
  }

  async createUser(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    return this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    })
  }

  async updateUser(email: string, user: Partial<User>): Promise<User> {
    return this.request<User>(`/users/${encodeURIComponent(email)}`, {
      method: 'PUT',
      body: JSON.stringify(user),
    })
  }
}

// Employee service  
class EmployeeService extends BaseApiService {
  async getEmployees(): Promise<Employee[]> {
    return this.request<Employee[]>('/employees')
  }

  async createEmployee(employee: Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>): Promise<Employee> {
    return this.request<Employee>('/employees', {
      method: 'POST',
      body: JSON.stringify(employee),
    })
  }
}

// Customer service
class CustomerService extends BaseApiService {
  async getCustomers(): Promise<Customer[]> {
    return this.request<Customer[]>('/customers')
  }

  async getCustomersByLetter(letter: string): Promise<Customer[]> {
    return this.request<Customer[]>(`/customers/letter/${letter}`)
  }

  async createCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
    return this.request<Customer>('/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    })
  }
}

// Item service
class ItemService extends BaseApiService {
  async getItems(): Promise<Item[]> {
    return this.request<Item[]>('/items')
  }

  async createItem(item: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>): Promise<Item> {
    return this.request<Item>('/items', {
      method: 'POST',
      body: JSON.stringify(item),
    })
  }
}

// Line cleaning service
class LineCleaningService extends BaseApiService {
  async getLineCleanings(params?: {
    customerId?: string
    employeeName?: string
    fromDate?: string
    toDate?: string
  }): Promise<LineCleaning[]> {
    const searchParams = new URLSearchParams()
    if (params?.customerId) searchParams.set('customerId', params.customerId)
    if (params?.employeeName) searchParams.set('employeeName', params.employeeName)
    if (params?.fromDate) searchParams.set('fromDate', params.fromDate)
    if (params?.toDate) searchParams.set('toDate', params.toDate)

    const query = searchParams.toString()
    return this.request<LineCleaning[]>(`/line-cleanings${query ? `?${query}` : ''}`)
  }

  async createLineCleaning(lineCleaning: Omit<LineCleaning, 'id' | 'createdAt' | 'updatedAt' | 'efficiency' | 'serviceType'>): Promise<LineCleaning> {
    return this.request<LineCleaning>('/line-cleanings', {
      method: 'POST',
      body: JSON.stringify(lineCleaning),
    })
  }
}

// Migration service
class MigrationService extends BaseApiService {
  async getStatus(): Promise<MigrationStatus> {
    return this.request<MigrationStatus>('/migrate/status')
  }

  async runPhase1(): Promise<any> {
    return this.request('/migrate/phase1', { method: 'POST' })
  }

  async runPhase2(): Promise<any> {
    return this.request('/migrate/phase2', { method: 'POST' })
  }
}

// Export service instances
export const userService = new UserService()
export const employeeService = new EmployeeService()  
export const customerService = new CustomerService()
export const itemService = new ItemService()
export const lineCleaningService = new LineCleaningService()
export const migrationService = new MigrationService()

// Export a combined API service for convenience
export const apiService = {
  users: userService,
  employees: employeeService,
  customers: customerService, 
  items: itemService,
  lineCleanings: lineCleaningService,
  migration: migrationService,
}