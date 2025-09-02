import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line, ResponsiveContainer, LabelList } from 'recharts';
import RegionalMap from './RegionalMap';

// Regions Sidebar Component
interface RegionsSidebarProps {
  selectedRegionId: string | null;
  selectedRegionIds: string[];
  onRegionSelect: (regionId: string | null) => void;
  onMultiRegionSelect: (regionIds: string[]) => void;
  customerStatusFilter: 'all' | 'active' | 'late' | 'lost' | 'none';
  onCustomerStatusFilterChange: (filter: 'all' | 'active' | 'late' | 'lost' | 'none') => void;
}

const RegionsSidebar: React.FC<RegionsSidebarProps> = ({ selectedRegionId, selectedRegionIds, onRegionSelect, onMultiRegionSelect, customerStatusFilter, onCustomerStatusFilterChange }) => {
  const [regions, setRegions] = useState<any[]>([]);
  const [initialLoad, setInitialLoad] = useState(true);
  const [multiSelectMode, setMultiSelectMode] = useState(false);

  useEffect(() => {
    const fetchRegions = async () => {
      try {
        const response = await fetch('http://localhost:7071/api/regions-cosmos');
        if (response.ok) {
          const data = await response.json();
          setRegions(data);
          // Auto-select first region only on initial load, not when user clicks "Show All"
          if (data.length > 0 && !selectedRegionId && initialLoad) {
            const sortedData = data.slice().sort((a, b) => a.name.localeCompare(b.name));
            onRegionSelect(sortedData[0].id);
          }
          setInitialLoad(false);
        }
      } catch (err) {
        console.error('Error fetching regions:', err);
      }
    };
    fetchRegions();
  }, [selectedRegionId, onRegionSelect, initialLoad]);

  // Sort regions alphabetically by name
  const sortedRegions = regions
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm flex flex-col h-full">
      <h3 className="text-sm font-medium text-gray-700 mb-3">Regions ({sortedRegions.length})</h3>
      
      {/* Show All / Multi-Select Toggle */}
      <div className="mb-3 space-y-2">
        <button
          onClick={() => {
            onRegionSelect(null);
            onMultiRegionSelect([]);
            setMultiSelectMode(false);
          }}
          className={`w-full px-3 py-2 text-sm font-medium rounded transition-colors ${
            selectedRegionId === null && selectedRegionIds.length === 0
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Show All Regions
        </button>
        
        <button
          onClick={() => {
            setMultiSelectMode(!multiSelectMode);
            if (!multiSelectMode) {
              // Switching to multi-select mode
              onRegionSelect(null);
              if (selectedRegionId) {
                onMultiRegionSelect([selectedRegionId]);
              }
            } else {
              // Switching back to single-select mode
              onMultiRegionSelect([]);
              if (selectedRegionIds.length > 0) {
                onRegionSelect(selectedRegionIds[0]);
              }
            }
          }}
          className={`w-full px-3 py-2 text-sm font-medium rounded transition-colors ${
            multiSelectMode
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {multiSelectMode ? '✓ Multi-Select Mode' : 'Enable Multi-Select'}
        </button>
      </div>
      
      {/* Customer Status Filter Buttons */}
      <div className="flex flex-wrap gap-1 mb-3">
        <button
          onClick={() => onCustomerStatusFilterChange('all')}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            customerStatusFilter === 'all' 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All
        </button>
        <button
          onClick={() => onCustomerStatusFilterChange('active')}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            customerStatusFilter === 'active' 
              ? 'bg-green-600 text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🟢 Active
        </button>
        <button
          onClick={() => onCustomerStatusFilterChange('late')}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            customerStatusFilter === 'late' 
              ? 'bg-yellow-600 text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🟡 Late
        </button>
        <button
          onClick={() => onCustomerStatusFilterChange('lost')}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            customerStatusFilter === 'lost' 
              ? 'bg-red-600 text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🔴 Lost
        </button>
        <button
          onClick={() => onCustomerStatusFilterChange('none')}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            customerStatusFilter === 'none' 
              ? 'bg-gray-600 text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🚫
        </button>
      </div>

      {/* Regions List */}
      <div className="space-y-2 flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 300px)' }}>
        {sortedRegions.map((region) => {
          const totalCustomers = parseInt(region.customer_count) || 0;
          const activeCustomers = Math.floor(totalCustomers * 0.75);
          const lateCustomers = Math.floor(totalCustomers * 0.15);
          const lostCustomers = totalCustomers - activeCustomers - lateCustomers;
          const coordinateCount = region.coordinates ? region.coordinates.length : 0;

          const isSingleSelected = selectedRegionId === region.id;
          const isMultiSelected = selectedRegionIds.includes(region.id);
          const isSelected = multiSelectMode ? isMultiSelected : isSingleSelected;
          
          const handleRegionClick = () => {
            if (multiSelectMode) {
              // Multi-select mode
              const newSelectedIds = isMultiSelected
                ? selectedRegionIds.filter(id => id !== region.id)
                : [...selectedRegionIds, region.id];
              onMultiRegionSelect(newSelectedIds);
            } else {
              // Single-select mode
              onRegionSelect(region.id);
            }
          };

          return (
            <div 
              key={region.id} 
              className={`border rounded p-2 transition-colors cursor-pointer ${
                isSelected 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-blue-300'
              }`}
              onClick={handleRegionClick}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    {/* Multi-select checkbox */}
                    {multiSelectMode && (
                      <input
                        type="checkbox"
                        checked={isMultiSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleRegionClick();
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                    )}
                    {/* Colored square for region */}
                    <div 
                      className="w-3 h-3 rounded-sm border border-gray-300"
                      style={{
                        backgroundColor: region.fillColor || region.fill_color || '#ffff00',
                        opacity: 0.8
                      }}
                    />
                    <h4 className={`font-medium text-sm ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                      {region.name}
                    </h4>
                  </div>
                  {/* <div className="text-xs text-gray-600 mt-1 space-y-1">
                    <div>💰 ${(region.actualRevenue || 0).toLocaleString()}</div>
                    <div>👥 {totalCustomers.toLocaleString()}</div>
                    <div>📍 {coordinateCount} points</div>
                  </div> */}
                  
                  {/* Customer Status Breakdown */}
                  {/* <div className="flex gap-1 mt-1">
                    <span className="px-1 py-0.5 text-xs rounded bg-green-100 text-green-800">
                      {activeCustomers}
                    </span>
                    <span className="px-1 py-0.5 text-xs rounded bg-yellow-100 text-yellow-800">
                      {lateCustomers}
                    </span>
                    <span className="px-1 py-0.5 text-xs rounded bg-red-100 text-red-800">
                      {lostCustomers}
                    </span>
                  </div> */}
                </div>
                
                {/* Revenue Intensity Indicator */}
                <div className="w-3 h-3 rounded-full ml-2 mt-1" 
                     style={{ 
                       backgroundColor: region.actualRevenue > 50000 ? '#ef4444' : 
                                      region.actualRevenue > 25000 ? '#f59e0b' : '#10b981' 
                     }} 
                     title={`Revenue: $${(region.actualRevenue || 0).toLocaleString()}`}>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SalesCustomer {
  id: string;
  name: string;
  streetAddress?: string;
  city: string;
  state: string;
  zip?: string;
}

interface SalesItem {
  id: string;
  description: string;
  sku?: string;
  price?: number;
  abbreviation?: string;
}

interface Sale {
  id: string;
  originalId: number;
  customerId: string;
  invoiceDate: string;
  itemId?: string;
  quantity?: number;
  price?: number;
  amount?: number;
  salesCustomer?: SalesCustomer;
  salesItem?: SalesItem;
}

interface Invoice {
  id: string;
  invoiceNumber?: string;
  customerId: string;
  invoiceDate?: string;
  dueDate?: string;
  paymentTerms?: string;
  subtotal: number;
  discountAmount: number;
  discountPercentage?: number;
  taxAmount: number;
  taxRate?: number;
  shippingAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentDate?: string;
  paymentStatus: string; // 'Pending' | 'Partial' | 'Paid' | 'Overdue'
  salesIds: string[];
  customer?: InvoiceCustomer;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  poNumber?: string;
}

interface InvoiceCustomer {
  id?: string;
  name?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  zip?: string;
  email?: string;
  phone?: string;
}

const SalesOverview: React.FC = () => {
  
  const [sales, setSales] = useState<Sale[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useInvoiceData, setUseInvoiceData] = useState(true);
  const [activeTab, setActiveTab] = useState<'analytics' | 'map'>('analytics');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [selectedRegionIds, setSelectedRegionIds] = useState<string[]>([]);
  const [customerStatusFilter, setCustomerStatusFilter] = useState<'all' | 'active' | 'late' | 'lost' | 'none'>('active');
  
  // Quarter navigation state - default to current quarter (Q3 2025)
  const getCurrentQuarter = () => {
    const now = new Date();
    const month = now.getMonth() + 1; // JavaScript months are 0-indexed
    const year = now.getFullYear();
    const quarter = Math.ceil(month / 3);
    return { year, quarter };
  };
  
  const [selectedPeriod, setSelectedPeriod] = useState(() => getCurrentQuarter());
  const [removeOutliers, setRemoveOutliers] = useState(false);
  const [removeProductOutliers, setRemoveProductOutliers] = useState(false);

  // Helper functions for quarter date ranges (moved above useEffect to avoid hoisting issues)
  const getQuarterDateRange = (year: number, quarter: number) => {
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = quarter * 3;
    const startDate = `${year}-${startMonth.toString().padStart(2, '0')}-01`;
    
    // Get the actual last day of the end month to avoid invalid dates like Sep 31
    const lastDay = new Date(year, endMonth, 0).getDate();
    const endDate = `${year}-${endMonth.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
    
    return { startDate, endDate };
  };
  
  const getQuarterName = (year: number, quarter: number) => {
    return `Q${quarter} ${year}`;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { startDate, endDate } = getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter);
        
        console.log(`Fetching data for ${getQuarterName(selectedPeriod.year, selectedPeriod.quarter)} (${startDate} to ${endDate})...`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        
        // Fetch both sales and invoices in parallel
        const [salesResponse, invoicesResponse] = await Promise.all([
          fetch(`http://localhost:7071/api/sales/range?startDate=${startDate}&endDate=${endDate}`, {
            signal: controller.signal
          }),
          // Try to fetch invoices, but don't fail if the endpoint doesn't exist yet
          fetch(`http://localhost:7071/api/invoice-range?startDate=${startDate}&endDate=${endDate}`, {
            signal: controller.signal
          }).catch(() => null)
        ]);
        
        clearTimeout(timeoutId);
        
        // Handle sales response
        if (!salesResponse.ok) {
          throw new Error(`Sales API error! status: ${salesResponse.status}`);
        }
        
        const contentType = salesResponse.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await salesResponse.text();
          throw new Error(`Expected JSON response, got: ${contentType}. Response: ${text.substring(0, 100)}`);
        }
        
        const salesData = await salesResponse.json();
        console.log(`Successfully loaded ${salesData.length} sales records`);
        setSales(salesData);
        
        // Handle invoices response (optional)
        if (invoicesResponse && invoicesResponse.ok) {
          const invoicesData = await invoicesResponse.json();
          console.log(`Successfully loaded ${invoicesData.length} invoice records`);
          setInvoices(invoicesData);
        } else {
          console.log('Invoice data not available, using sales data for revenue calculations');
          setInvoices([]);
          setUseInvoiceData(false);
        }
        
        setLoading(false);
      } catch (err) {
        if (err.name === 'AbortError') {
          setError('Request timed out - please try again');
        } else {
          setError(err instanceof Error ? err.message : 'An error occurred');
        }
        setLoading(false);
        console.error('Data fetch error:', err);
      }
    };

    fetchData();
  }, [selectedPeriod]); // Re-fetch when quarter changes

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading (512) Brewing sales data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        Error loading sales data: {error}
      </div>
    );
  }

  // Since we're now fetching data by date range, sales array already contains quarter data
  const quarterSales = sales;

  // Calculate revenue metrics using invoice data when available
  const getTotalRevenue = () => {
    if (useInvoiceData && invoices.length > 0) {
      // Use actual invoiced amounts
      return invoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0);
    } else {
      // Fall back to estimated sales data
      return quarterSales.reduce((sum, sale) => {
        const revenue = sale.amount || 
                       (sale.quantity && sale.salesItem?.price ? sale.quantity * sale.salesItem.price : 0);
        return sum + revenue;
      }, 0);
    }
  };

  const totalRevenue = getTotalRevenue();
  const averageOrderValue = quarterSales.length > 0 ? totalRevenue / quarterSales.length : 0;

  // Enhanced metrics available with invoice data
  const getInvoiceMetrics = () => {
    if (!useInvoiceData || invoices.length === 0) {
      return {
        totalTaxCollected: 0,
        totalDiscountsGiven: 0,
        grossRevenue: totalRevenue,
        netRevenue: totalRevenue,
        outstandingInvoices: 0,
        outstandingAmount: 0,
        averagePaymentDays: 0,
        paidInvoices: 0
      };
    }

    // Use actual values where available, otherwise estimate from totalAmount
    const totalTaxCollected = invoices.reduce((sum, inv) => {
      // If taxAmount is 0 but taxRate is available, calculate from totalAmount
      if (inv.taxAmount === 0 && inv.taxRate && inv.taxRate > 0) {
        return sum + (inv.totalAmount * inv.taxRate / (1 + inv.taxRate));
      }
      return sum + inv.taxAmount;
    }, 0);
    
    const totalDiscountsGiven = invoices.reduce((sum, inv) => sum + inv.discountAmount, 0);
    
    // Calculate gross revenue - if subtotal is 0, estimate from totalAmount minus estimated tax
    const grossRevenue = invoices.reduce((sum, inv) => {
      if (inv.subtotal === 0) {
        const estimatedTax = inv.taxAmount || (inv.taxRate ? (inv.totalAmount * inv.taxRate / (1 + inv.taxRate)) : 0);
        return sum + (inv.totalAmount - estimatedTax);
      }
      return sum + inv.subtotal;
    }, 0);
    
    const netRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    
    const outstandingInvoices = invoices.filter(inv => 
      inv.paymentStatus === 'Pending' || inv.paymentStatus === 'Partial' || inv.paymentStatus === 'Overdue'
    );
    const outstandingAmount = outstandingInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);
    
    const paidInvoices = invoices.filter(inv => inv.paymentStatus === 'Paid');
    const paymentDays = paidInvoices
      .filter(inv => inv.invoiceDate && inv.paymentDate)
      .map(inv => {
        const invoiceDate = new Date(inv.invoiceDate!);
        const paymentDate = new Date(inv.paymentDate!);
        return Math.ceil((paymentDate.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24));
      });
    
    const averagePaymentDays = paymentDays.length > 0 ? 
      Math.round(paymentDays.reduce((sum, days) => sum + days, 0) / paymentDays.length) : 0;

    return {
      totalTaxCollected,
      totalDiscountsGiven,
      grossRevenue,
      netRevenue,
      outstandingInvoices: outstandingInvoices.length,
      outstandingAmount,
      averagePaymentDays,
      paidInvoices: paidInvoices.length
    };
  };

  const invoiceMetrics = getInvoiceMetrics();

  // Top customers analysis with revenue
  const customerStats = quarterSales.reduce((acc, sale) => {
    if (sale.salesCustomer) {
      const customerId = sale.salesCustomer.id;
      if (!acc[customerId]) {
        acc[customerId] = {
          name: sale.salesCustomer.name,
          city: sale.salesCustomer.city,
          count: 0,
          revenue: 0
        };
      }
      acc[customerId].count++;
      
      // Add revenue calculation
      const saleRevenue = sale.amount || 
                         (sale.quantity && sale.salesItem?.price ? sale.quantity * sale.salesItem.price : 0);
      acc[customerId].revenue += saleRevenue;
    }
    return acc;
  }, {} as Record<string, { name: string; city: string; count: number; revenue: number }>);

  const allTopCustomers = Object.values(customerStats)
    .filter(customer => customer.revenue > 0) // Only include customers with revenue
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 25)
    .map(customer => ({
      name: customer.name.length > 25 ? customer.name.substring(0, 25) + '...' : customer.name,
      shortName: customer.name.length > 18 ? customer.name.substring(0, 18) + '...' : customer.name,
      fullName: customer.name,
      city: customer.city,
      orders: customer.count,
      revenue: Math.round(customer.revenue) || 0,
      avgOrderValue: customer.count > 0 ? Math.round(customer.revenue / customer.count) : 0
    }));

  // Calculate customer outliers (for both chart filtering and table styling)
  const getCustomerOutliers = () => {
    if (allTopCustomers.length === 0) return new Set();
    
    const customerRevenues = allTopCustomers.map(c => c.revenue).sort((a, b) => a - b);
    const customerMedian = customerRevenues[Math.floor(customerRevenues.length / 2)];
    
    return new Set(
      allTopCustomers
        .filter(customer => customer.revenue > customerMedian * 5)
        .map(customer => customer.fullName)
    );
  };

  const customerOutliers = getCustomerOutliers();

  // Apply customer outlier filtering for chart only (table will show all with strikethrough styling)
  const topCustomers = removeOutliers ? 
    allTopCustomers.filter(customer => !customerOutliers.has(customer.fullName)) : 
    allTopCustomers;

  // Debug logging for chart data
  console.log('Chart data for horizontal bars:', topCustomers.slice(0, 3));

  // Customer segmentation analysis
  const customerSegmentation = Object.values(customerStats).map(customer => ({
    ...customer,
    segment: customer.count >= 50 ? 'Enterprise' :
             customer.count >= 20 ? 'Business' :
             customer.count >= 5 ? 'Regular' : 'Occasional'
  }));

  const segmentStats = customerSegmentation.reduce((acc, customer) => {
    if (!acc[customer.segment]) {
      acc[customer.segment] = { customers: 0, orders: 0 };
    }
    acc[customer.segment].customers++;
    acc[customer.segment].orders += customer.count;
    return acc;
  }, {} as Record<string, { customers: number; orders: number }>);

  const segmentChartData = Object.entries(segmentStats).map(([segment, stats]) => ({
    segment,
    customers: stats.customers,
    orders: stats.orders,
    percentage: ((stats.orders / quarterSales.length) * 100).toFixed(1)
  })).sort((a, b) => b.orders - a.orders);

  // City distribution (still needed for Cities Served metric)
  const cityStats = quarterSales.reduce((acc, sale) => {
    if (sale.salesCustomer?.city) {
      const city = sale.salesCustomer.city;
      acc[city] = (acc[city] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  // Product analysis with categorization
  const productStats = quarterSales.reduce((acc, sale) => {
    if (sale.salesItem && sale.salesItem.description && !sale.salesItem.description.includes('DEPOSIT')) {
      const description = sale.salesItem.description;
      // Use description as key to avoid duplicates
      const productKey = description;
      
      // Categorize products
      const isBeer = description.includes('IPA') || description.includes('Ale') || 
                    description.includes('Lager') || description.includes('Stout') ||
                    description.includes('Porter') || description.includes('Wheat') ||
                    description.includes('Pilsner') || description.includes('Beer') ||
                    description.includes('Brew') || description.includes('(512)');
      
      if (!acc[productKey]) {
        acc[productKey] = {
          description,
          count: 0,
          category: isBeer ? 'Beer' : 'Merchandise',
          revenue: 0
        };
      }
      acc[productKey].count++;
      
      // Add revenue calculation (estimated from quantity * item price)  
      const itemRevenue = sale.amount || 
                         (sale.quantity && sale.salesItem?.price ? sale.quantity * sale.salesItem.price : 0);
      acc[productKey].revenue += itemRevenue;
    }
    return acc;
  }, {} as Record<string, { description: string; count: number; category: string; revenue: number }>);

  const allTopProducts = Object.values(productStats)
    .filter(product => product.revenue > 0) // Only include products with revenue
    .sort((a, b) => b.revenue - a.revenue) // Sort by revenue instead of count
    .slice(0, 25) // Show top 25 products
    .map(product => ({
      name: product.description.length > 25 ? product.description.substring(0, 25) + '...' : product.description,
      shortName: product.description.length > 18 ? product.description.substring(0, 18) + '...' : product.description,
      fullName: product.description,
      sales: product.count,
      category: product.category,
      revenue: Math.round(product.revenue),
      avgPrice: product.count > 0 ? Math.round(product.revenue / product.count) : 0
    }));

  // Calculate product outliers (for both chart filtering and table styling)
  const getProductOutliers = () => {
    if (allTopProducts.length === 0) return new Set();
    
    const productRevenues = allTopProducts.map(p => p.revenue).sort((a, b) => a - b);
    const productMedian = productRevenues[Math.floor(productRevenues.length / 2)];
    
    return new Set(
      allTopProducts
        .filter(product => product.revenue > productMedian * 5)
        .map(product => product.fullName)
    );
  };

  const productOutliers = getProductOutliers();

  // Apply product outlier filtering for chart only (table will show all with strikethrough styling)
  const topProducts = removeProductOutliers ? 
    allTopProducts.filter(product => !productOutliers.has(product.fullName)) : 
    allTopProducts;

  // Product category summary (kept for reference but not used in the new chart)
  const categoryStats = Object.values(productStats).reduce((acc, product) => {
    if (!acc[product.category]) {
      acc[product.category] = { count: 0, revenue: 0, products: 0 };
    }
    acc[product.category].count += product.count;
    acc[product.category].revenue += product.revenue;
    acc[product.category].products++;
    return acc;
  }, {} as Record<string, { count: number; revenue: number; products: number }>);

  const categoryChartData = Object.entries(categoryStats).map(([category, stats]) => ({
    category,
    orders: stats.count,
    revenue: stats.revenue,
    products: stats.products,
    percentage: ((stats.count / quarterSales.length) * 100).toFixed(1)
  }));

  // Generate expected months for the current quarter to ensure all months show
  const expectedMonths = Array.from({length: 3}, (_, i) => {
    const startMonth = (selectedPeriod.quarter - 1) * 3 + 1;
    const month = startMonth + i;
    return `${selectedPeriod.year}-${month.toString().padStart(2, '0')}`;
  });

  // Monthly trend for current quarter with revenue
  const monthlyStats = quarterSales.reduce((acc, sale) => {
    const month = sale.invoiceDate.substring(0, 7); // YYYY-MM format
    if (!acc[month]) {
      acc[month] = { orders: 0, revenue: 0 };
    }
    acc[month].orders++;
    
    // Add revenue calculation
    const saleRevenue = sale.amount || 
                       (sale.quantity && sale.salesItem?.price ? sale.quantity * sale.salesItem.price : 0);
    acc[month].revenue += saleRevenue;
    
    return acc;
  }, {} as Record<string, { orders: number; revenue: number }>);

  // Ensure all expected months are included, even if they have no data
  expectedMonths.forEach(month => {
    if (!monthlyStats[month]) {
      monthlyStats[month] = { orders: 0, revenue: 0 };
    }
  });

  const monthlyTrend = expectedMonths.map(month => {
    const stats = monthlyStats[month] || { orders: 0, revenue: 0 };
    return {
      month: new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      fullMonth: new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      orders: stats.orders,
      revenue: Math.round(stats.revenue),
      avgOrderValue: stats.orders > 0 ? Math.round(stats.revenue / stats.orders) : 0
    };
  });

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#0088fe', '#ff8042', '#8dd1e1'];

  // Quarter navigation functions
  const goToPreviousQuarter = () => {
    setSelectedPeriod(prev => {
      if (prev.quarter === 1) {
        return { year: prev.year - 1, quarter: 4 };
      } else {
        return { year: prev.year, quarter: prev.quarter - 1 };
      }
    });
  };

  const goToNextQuarter = () => {
    setSelectedPeriod(prev => {
      if (prev.quarter === 4) {
        return { year: prev.year + 1, quarter: 1 };
      } else {
        return { year: prev.year, quarter: prev.quarter + 1 };
      }
    });
  };

  const isCurrentQuarter = () => {
    const current = getCurrentQuarter();
    return selectedPeriod.year === current.year && selectedPeriod.quarter === current.quarter;
  };

  const isNextQuarterInFuture = () => {
    const nextQuarter = selectedPeriod.quarter === 4 
      ? { year: selectedPeriod.year + 1, quarter: 1 }
      : { year: selectedPeriod.year, quarter: selectedPeriod.quarter + 1 };
    
    const nextQuarterStartDate = getQuarterDateRange(nextQuarter.year, nextQuarter.quarter).startDate;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    
    return nextQuarterStartDate > today;
  };

  return (
    
    <div className="h-screen flex flex-col">
      
      {/* Consistent Header for Both Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="flex justify-between items-center px-6 py-4">
          <div>
            <h1 className="text-xl  text-gray-800 -mb-2">
              {activeTab === 'analytics' ? 'Sales Analytics' : 'Regional Revenue Map'}
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              {activeTab === 'analytics' 
                ? 'Comprehensive sales performance metrics and insights' 
                : 'Interactive map showing regional sales performance'
              }
            </p>
          </div>
          
          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'map'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Content Area Below Header - Different layouts for each tab */}
      { activeTab === 'analytics' ? (
        /* Analytics: Full Width Layout */
        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-8">
            
            {/* Quarter Navigation */}
            <div className="flex items-center justify-center space-x-4 mb-4">
              <button
                onClick={goToPreviousQuarter}
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                ← Previous Quarter
              </button>
              
              <div className="text-center">
                <h2 className="text-xl font-semibold text-blue-600">
                  {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}
                  {isCurrentQuarter() && <span className="text-sm text-green-600 ml-2">(Current)</span>}
                </h2>
                <p className="text-sm text-gray-500">
                  {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).startDate} to {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).endDate}
                </p>
              </div>
              
              <button
                onClick={goToNextQuarter}
                disabled={isNextQuarterInFuture()}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  isNextQuarterInFuture()
                    ? 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
                    : 'text-gray-600 bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Next Quarter →
              </button>
            </div>
            
            <p className="text-lg text-gray-600">
              Quarter Performance Overview • {quarterSales.length.toLocaleString()} Total Orders
            </p>
            
            { useInvoiceData && invoices.length > 0 ? (
              <p className="text-sm text-green-600 bg-green-50 p-2 rounded mt-2">
                ✅ Revenue figures are from actual invoiced amounts ({invoices.length} invoices). Financial data is accurate.
              </p>
            ) : (
              <p className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded mt-2">
                💡 Revenue figures are estimated from quantity × catalog price. Invoice data not available for this period.
              </p>
            )}

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
              <div className="bg-blue-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-blue-800">{quarterSales.length.toLocaleString()}</h3>
                <p className="text-blue-600 text-sm">Total Orders</p>
              </div>
              <div className="bg-green-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-green-800">${totalRevenue.toLocaleString()}</h3>
                <p className="text-green-600 text-sm">{useInvoiceData && invoices.length > 0 ? 'Net Revenue' : 'Total Revenue'}</p>
              </div>
              <div className="bg-purple-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-purple-800">${averageOrderValue.toFixed(0)}</h3>
                <p className="text-purple-600 text-sm">Avg Order Value</p>
              </div>
              <div className="bg-orange-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-orange-800">{Object.keys(customerStats).length}</h3>
                <p className="text-orange-600 text-sm">Active Customers</p>
              </div>
              <div className="bg-red-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-red-800">{Object.keys(productStats).length}</h3>
                <p className="text-red-600 text-sm">Products Sold</p>
              </div>
              <div className="bg-indigo-100 p-4 rounded-lg text-center">
                <h3 className="text-2xl font-bold text-indigo-800">{Object.keys(cityStats).length}</h3>
                <p className="text-indigo-600 text-sm">Cities Served</p>
              </div>
            </div>

            {/* Enhanced Invoice Metrics - Only show when invoice data is available */}
            {useInvoiceData && invoices.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-yellow-100 p-4 rounded-lg text-center">
                  <h3 className="text-2xl font-bold text-yellow-800">${invoiceMetrics.totalTaxCollected.toLocaleString()}</h3>
                  <p className="text-yellow-600 text-sm">Tax Collected</p>
                </div>
                <div className="bg-pink-100 p-4 rounded-lg text-center">
                  <h3 className="text-2xl font-bold text-pink-800">${invoiceMetrics.totalDiscountsGiven.toLocaleString()}</h3>
                  <p className="text-pink-600 text-sm">Discounts Given</p>
                </div>
                <div className="bg-cyan-100 p-4 rounded-lg text-center">
                  <h3 className="text-2xl font-bold text-cyan-800">{invoiceMetrics.outstandingInvoices}</h3>
                  <p className="text-cyan-600 text-sm">Outstanding Invoices</p>
                  <p className="text-xs text-cyan-500">${invoiceMetrics.outstandingAmount.toLocaleString()}</p>
                </div>
                <div className="bg-teal-100 p-4 rounded-lg text-center">
                  <h3 className="text-2xl font-bold text-teal-800">{invoiceMetrics.averagePaymentDays}</h3>
                  <p className="text-teal-600 text-sm">Avg Payment Days</p>
                  <p className="text-xs text-teal-500">{invoiceMetrics.paidInvoices} paid invoices</p>
                </div>
              </div>
            )}

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
              {/* Monthly Trend */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                
                <h2 className="text-xl font-semibold mb-4">📊 Monthly Performance - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(label) => {
                        const monthData = monthlyTrend.find(m => m.month === label);
                        return monthData ? monthData.fullMonth : label;
                      }}
                      formatter={(value, name) => [
                        name === 'revenue' ? `$${value.toLocaleString()}` : value.toLocaleString(),
                        name === 'orders' ? 'Orders' : name === 'revenue' ? 'Revenue (est.)' : 'Avg Order Value'
                      ]}
                    />
                    <Legend />
                    <Bar dataKey="orders" fill="#8884d8" name="Orders" />
                    <Bar dataKey="revenue" fill="#82ca9d" name="Revenue" />
                  </BarChart>
                </ResponsiveContainer>
                
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  {monthlyTrend.map((month) => (
                    <div key={month.month} className="text-center p-2 bg-gray-50 rounded">
                      <div className="font-semibold">{month.month}</div>
                      <div className="text-blue-600">{month.orders.toLocaleString()} orders</div>
                      <div className="text-green-600">${month.revenue.toLocaleString()} revenue</div>
                      <div className="text-purple-600">${month.avgOrderValue} avg</div>
                    </div>
                  ))}
                </div>
              
              </div>

              {/* Customer Segmentation */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">🎯 Customer Segmentation - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={segmentChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="segment" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name) => [
                        value,
                        name === 'orders' ? 'Total Orders' : 'Customers'
                      ]}
                    />
                    <Legend />
                    <Bar dataKey="customers" fill="#8884d8" name="Customers" />
                    <Bar dataKey="orders" fill="#82ca9d" name="Orders" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
                  {segmentChartData.map((segment) => (
                    <div key={segment.segment} className="text-center p-2 bg-gray-50 rounded">
                      <div className="font-semibold">{segment.segment}</div>
                      <div>{segment.customers} customers</div>
                      <div>{segment.orders} orders ({segment.percentage}%)</div>
                    </div>
                  ))}
                </div>
              </div>
            
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Top Products by Revenue */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">💰 Top Products by Revenue - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                  <label className="flex items-center space-x-3 text-sm">
                    <span className="text-gray-700">Remove Outliers</span>
                    <button
                      type="button"
                      className={`${
                        removeProductOutliers ? 'bg-blue-600' : 'bg-gray-200'
                      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2`}
                      role="switch"
                      aria-checked={removeProductOutliers}
                      onClick={() => setRemoveProductOutliers(!removeProductOutliers)}
                    >
                      <span
                        aria-hidden="true"
                        className={`${
                          removeProductOutliers ? 'translate-x-5' : 'translate-x-0'
                        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                      />
                    </button>
                  </label>
                </div>                                   
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart 
                    data={topProducts} 
                    margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="shortName" 
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis 
                      domain={removeProductOutliers ? [0, 'dataMax + 1000'] : [0, 'dataMax + 5000']}
                      tick={{ fontSize: 10 }}
                      tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      labelFormatter={(label) => {
                        const product = topProducts.find(p => p.shortName === label);
                        return product?.fullName || label;
                      }}
                      formatter={(value, name) => [
                        name === 'revenue' ? `$${value.toLocaleString()}` : value,
                        name === 'revenue' ? 'Revenue (est.)' : name === 'sales' ? 'Sales' : 'Avg Price'
                      ]}
                    />
                    <Bar 
                      dataKey="revenue" 
                      fill="#8884d8"
                      name="Revenue"
                    >
                      <LabelList 
                        dataKey="revenue" 
                        position="top" 
                        formatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                        style={{ fill: '#333', fontSize: '9px', fontWeight: 'bold' }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Top Customers */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">🏪 Top Customers by Revenue - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                  <label className="flex items-center space-x-3 text-sm">
                    <span className="text-gray-700">Remove Outliers</span>
                    <button
                      type="button"
                      className={`${
                        removeOutliers ? 'bg-blue-600' : 'bg-gray-200'
                      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2`}
                      role="switch"
                      aria-checked={removeOutliers}
                      onClick={() => setRemoveOutliers(!removeOutliers)}
                    >
                      <span
                        aria-hidden="true"
                        className={`${
                          removeOutliers ? 'translate-x-5' : 'translate-x-0'
                        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                      />
                    </button>
                  </label>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart 
                    data={topCustomers} 
                    margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="shortName" 
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis domain={removeOutliers ? [0, 'dataMax + 500'] : [0, 'dataMax + 2000']}
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip labelFormatter={(label) => {
                        const customer = topCustomers.find(c => c.shortName === label);
                        return customer?.fullName || label;
                      }}
                      formatter={(value, name) => [
                        `$${value.toLocaleString()}`,
                        'Revenue (est.)'
                      ]}
                    />
                    <Bar 
                      dataKey="revenue" 
                      fill="#82ca9d" 
                      name="Revenue"
                    >
                      <LabelList 
                        dataKey="revenue" 
                        position="top" 
                        formatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                        style={{ fill: '#333', fontSize: '10px', fontWeight: 'bold' }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            
            </div>

            {/* Top Performers Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Top Products by Revenue */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">💰 Top Products by Revenue - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full table-auto border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Rank</th>
                        <th className="border p-2 text-left">Product</th>
                        <th className="border p-2 text-center">Category</th>
                        <th className="border p-2 text-right">Revenue</th>
                        <th className="border p-2 text-right">Orders</th>
                        <th className="border p-2 text-right">Avg Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allTopProducts
                        .slice(0, 25)
                        .map((product, index) => {
                          const isOutlier = productOutliers.has(product.fullName);
                          const isStrikethrough = removeProductOutliers && isOutlier;
                          return (
                            <tr key={`product-${index}-${product.fullName}`} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                              <td className={`border p-2 text-center font-semibold ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                                {index + 1}
                              </td>
                              <td className={`border p-2 ${isStrikethrough ? 'line-through text-gray-400' : ''}`} title={product.fullName}>
                                {product.name}
                                {isOutlier && removeProductOutliers && <span className="ml-1 text-xs text-orange-500">(outlier)</span>}
                              </td>
                              <td className="border p-2 text-center">
                                <span className={`px-2 py-1 rounded text-xs ${
                                  product.category === 'Beer' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                                } ${isStrikethrough ? 'opacity-50' : ''}`}>
                                  {product.category}
                                </span>
                              </td>
                              <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                                ${product.revenue.toLocaleString()}
                              </td>
                              <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                                {product.sales}
                              </td>
                              <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                                ${product.avgPrice.toFixed(0)}
                              </td>
                            </tr>
                          );
                        })
                      }
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Customers Summary */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">🏪 Top Customers by Revenue - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full table-auto border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Rank</th>
                        <th className="border p-2 text-left">Customer Name</th>
                        <th className="border p-2 text-left">City</th>
                        <th className="border p-2 text-right">Revenue</th>
                        <th className="border p-2 text-right">Orders</th>
                        <th className="border p-2 text-right">Avg Order</th>
                        <th className="border p-2 text-right">% Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allTopCustomers.slice(0, 25).map((customer, index) => {
                        const isOutlier = customerOutliers.has(customer.fullName);
                        const isStrikethrough = removeOutliers && isOutlier;
                        return (
                          <tr key={customer.fullName} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                            <td className={`border p-2 text-center font-semibold ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                              {index < 3 ? ['🥇', '🥈', '🥉'][index] : index + 1}
                            </td>
                            <td className={`border p-2 ${isStrikethrough ? 'line-through text-gray-400' : ''}`} title={customer.fullName}>
                              {customer.name}
                              {isOutlier && removeOutliers && <span className="ml-1 text-xs text-orange-500">(outlier)</span>}
                            </td>
                            <td className={`border p-2 ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>{customer.city}</td>
                            <td className={`border p-2 text-right font-mono font-semibold ${isStrikethrough ? 'line-through text-gray-400' : 'text-green-700'}`}>
                              ${customer.revenue.toLocaleString()}
                            </td>
                            <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>{customer.orders.toLocaleString()}</td>
                            <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>${customer.avgOrderValue}</td>
                            <td className={`border p-2 text-right font-mono ${isStrikethrough ? 'line-through text-gray-400' : ''}`}>
                              {((customer.revenue / totalRevenue) * 100).toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Map: 20% Left Sidebar + 80% Map Layout */
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Sidebar -300px width */}
          <div className="w-[300px] border-r border-gray-200 overflow-hidden">
            <RegionsSidebar 
              selectedRegionId={selectedRegionId}
              selectedRegionIds={selectedRegionIds}
              onRegionSelect={setSelectedRegionId}
              onMultiRegionSelect={setSelectedRegionIds}
              customerStatusFilter={customerStatusFilter}
              onCustomerStatusFilterChange={setCustomerStatusFilter}
            />
          </div>
          
          {/* Map Area - remaining width */}
          <div className="flex-1 relative">
            <RegionalMap 
              selectedRegionId={selectedRegionId}
              selectedRegionIds={selectedRegionIds}
              customerStatusFilter={customerStatusFilter}
              multiSelectMode={selectedRegionIds.length > 0}
            />
          </div>
        </div>
      )}
    </div>
    )
};

export default SalesOverview;