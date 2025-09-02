import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface SalesUser {
  id: string;
  listId?: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface Sale {
  id: string;
  originalId: number;
  customerId: string;
  invoiceDate: string;
  itemId?: string;
  quantity?: number;
  price?: number;
  salesUser?: SalesUser;
}

interface RepPerformance {
  repName: string;
  repId: string;
  totalSales: number;
  monthlyData: { [key: string]: number };
  avgPerMonth: number;
  rank: number;
}

const SalesByRep: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Quarter navigation state - default to current quarter (Q3 2025)
  const getCurrentQuarter = () => {
    const now = new Date();
    const month = now.getMonth() + 1; // JavaScript months are 0-indexed
    const year = now.getFullYear();
    const quarter = Math.ceil(month / 3);
    // We only have data through 2025, so default to Q3 2025 if current is beyond that
    return year > 2025 ? { year: 2025, quarter: 3 } : { year, quarter };
  };
  
  const [selectedPeriod, setSelectedPeriod] = useState(() => getCurrentQuarter());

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
    const fetchSalesData = async () => {
      try {
        setLoading(true);
        const { startDate, endDate } = getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter);
        
        console.log(`Fetching sales by rep data for ${getQuarterName(selectedPeriod.year, selectedPeriod.quarter)} (${startDate} to ${endDate})...`);
        const response = await fetch(`http://localhost:7071/api/sales/range?startDate=${startDate}&endDate=${endDate}`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log(`Successfully loaded ${data.length} sales records for ${getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}`);
        setSales(data);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        setLoading(false);
        console.error('Sales by rep data fetch error:', err);
      }
    };

    fetchSalesData();
  }, [selectedPeriod]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading sales by rep data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        Error loading sales by rep data: {error}
      </div>
    );
  }

  // Filter sales with rep data
  const salesWithReps = sales.filter(sale => 
    sale.salesUser && 
    sale.salesUser.firstName && 
    sale.salesUser.firstName.trim() !== ''
  );

  // Debug logging
  console.log(`Total sales for ${getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}: ${sales.length}`);
  console.log(`Sales with reps: ${salesWithReps.length}`);
  console.log(`Sales with reps percentage: ${sales.length > 0 ? ((salesWithReps.length / sales.length) * 100).toFixed(1) : 0}%`);

  // Calculate rep performance
  const repStats = salesWithReps.reduce((acc, sale) => {
    const rep = sale.salesUser!;
    const repName = `${rep.firstName} ${rep.lastName || ''}`.trim();
    const repId = rep.id;
    const month = sale.invoiceDate.substring(0, 7); // YYYY-MM format
    
    if (!acc[repId]) {
      acc[repId] = {
        repName,
        repId,
        totalSales: 0,
        monthlyData: {},
        avgPerMonth: 0,
        rank: 0
      };
    }
    
    acc[repId].totalSales++;
    acc[repId].monthlyData[month] = (acc[repId].monthlyData[month] || 0) + 1;
    
    return acc;
  }, {} as Record<string, RepPerformance>);

  // Calculate averages and rankings
  const repsArray = Object.values(repStats).map(rep => {
    const monthCount = Object.keys(rep.monthlyData).length;
    rep.avgPerMonth = monthCount > 0 ? rep.totalSales / monthCount : 0;
    return rep;
  }).sort((a, b) => b.totalSales - a.totalSales);

  // Assign ranks
  repsArray.forEach((rep, index) => {
    rep.rank = index + 1;
  });

  // Generate month columns for the selected quarter
  const months = Array.from({length: 3}, (_, i) => {
    const startMonth = (selectedPeriod.quarter - 1) * 3 + 1;
    const month = startMonth + i;
    return `${selectedPeriod.year}-${month.toString().padStart(2, '0')}`;
  });

  const allMonthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  
  // Get month names for the selected quarter
  const monthNames = Array.from({length: 3}, (_, i) => {
    const startMonth = (selectedPeriod.quarter - 1) * 3;
    return allMonthNames[startMonth + i];
  });

  // Summary stats
  const totalSalesWithReps = salesWithReps.length;
  const totalSales = sales.length;
  const coveragePercentage = sales.length > 0 ? (totalSalesWithReps / totalSales) * 100 : 0;
  const totalReps = repsArray.length;

  // If no reps found, show message
  if (totalReps === 0) {
    return (
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">🍺 Recent Sales by Rep</h1>
            <p className="text-gray-600">(512) Brewing Company - Sales Representative Performance</p>
          </div>
          
          {/* Quarter Navigation */}
          <div className="flex items-center justify-center space-x-4 mt-4">
            <button
              onClick={() => setSelectedPeriod(prev => {
                if (prev.quarter === 1) {
                  return { year: prev.year - 1, quarter: 4 };
                } else {
                  return { year: prev.year, quarter: prev.quarter - 1 };
                }
              })}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              ← Previous Quarter
            </button>
            
            <div className="text-center">
              <h2 className="text-xl font-semibold text-blue-600">
                {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}
              </h2>
              <p className="text-sm text-gray-500">
                {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).startDate} to {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).endDate}
              </p>
            </div>
            
            <button
              onClick={() => setSelectedPeriod(prev => {
                if (prev.quarter === 4) {
                  return { year: prev.year + 1, quarter: 1 };
                } else {
                  return { year: prev.year, quarter: prev.quarter + 1 };
                }
              })}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Next Quarter →
            </button>
          </div>
        </div>

        {/* No Data Message */}
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-6 rounded text-center">
          <h3 className="text-lg font-semibold mb-2">⚠️ Sales Rep Data Missing</h3>
          <p className="mb-2">
            Found {totalSales.toLocaleString()} total sales for {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}, 
            but {totalSalesWithReps} have embedded salesUser information ({coveragePercentage.toFixed(1)}% coverage).
          </p>
          <div className="bg-white p-4 rounded mb-4 text-left">
            <h4 className="font-semibold mb-2">🔍 Technical Details:</h4>
            <p className="text-sm mb-1">• All sales records have <code>salesUser: null</code></p>
            <p className="text-sm mb-1">• Expected ~14.6% of sales to have embedded salesUser data (8 reps)</p>
            <p className="text-sm">• This suggests the embedded salesUser data needs to be re-imported</p>
          </div>
          <p className="font-semibold">The sales rep embedding process needs to be re-run to restore this functionality.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">🍺 Recent Sales by Rep</h1>
          <p className="text-gray-600">(512) Brewing Company - Sales Representative Performance</p>
        </div>
        
        {/* Quarter Navigation */}
        <div className="flex items-center justify-center space-x-4 mt-4">
          <button
            onClick={() => setSelectedPeriod(prev => {
              if (prev.quarter === 1) {
                return { year: prev.year - 1, quarter: 4 };
              } else {
                return { year: prev.year, quarter: prev.quarter - 1 };
              }
            })}
            className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            ← Previous Quarter
          </button>
          
          <div className="text-center">
            <h2 className="text-xl font-semibold text-blue-600">
              {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}
            </h2>
            <p className="text-sm text-gray-500">
              {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).startDate} to {getQuarterDateRange(selectedPeriod.year, selectedPeriod.quarter).endDate}
            </p>
          </div>
          
          <button
            onClick={() => setSelectedPeriod(prev => {
              if (prev.quarter === 4) {
                return { year: prev.year + 1, quarter: 1 };
              } else {
                return { year: prev.year, quarter: prev.quarter + 1 };
              }
            })}
            className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Next Quarter →
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-100 p-4 rounded-lg">
          <div className="text-2xl font-bold text-blue-800">{totalSalesWithReps.toLocaleString()}</div>
          <div className="text-blue-600 text-sm">Sales with Reps</div>
        </div>
        <div className="bg-green-100 p-4 rounded-lg">
          <div className="text-2xl font-bold text-green-800">{totalReps}</div>
          <div className="text-green-600 text-sm">Active Reps</div>
        </div>
        <div className="bg-purple-100 p-4 rounded-lg">
          <div className="text-2xl font-bold text-purple-800">{coveragePercentage.toFixed(1)}%</div>
          <div className="text-purple-600 text-sm">Rep Coverage</div>
        </div>
        <div className="bg-orange-100 p-4 rounded-lg">
          <div className="text-2xl font-bold text-orange-800">{Math.round(totalSalesWithReps / Math.max(totalReps, 1))}</div>
          <div className="text-orange-600 text-sm">Avg per Rep</div>
        </div>
      </div>

      {/* Monthly Performance Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="bg-blue-600 text-white p-4">
          <h2 className="text-lg font-semibold">Monthly Sales Performance by Rep - {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sales Rep</th>
                {monthNames.map((month, index) => (
                  <th key={month} className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {month}
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Avg/Month</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {repsArray.map((rep, index) => (
                <tr key={rep.repId} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-3 text-sm text-center font-semibold">
                    {rep.rank === 1 && '🥇'}
                    {rep.rank === 2 && '🥈'} 
                    {rep.rank === 3 && '🥉'}
                    {rep.rank > 3 && rep.rank}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{rep.repName}</td>
                  {months.map(month => {
                    const count = rep.monthlyData[month] || 0;
                    return (
                      <td key={month} className="px-2 py-3 text-center text-sm">
                        {count > 0 ? (
                          <span className={`inline-flex items-center justify-center w-8 h-8 rounded text-xs font-medium ${
                            count >= 100 ? 'bg-green-500 text-white' : 
                            count >= 50 ? 'bg-blue-500 text-white' :
                            count >= 20 ? 'bg-yellow-500 text-white' :
                            count > 0 ? 'bg-gray-300 text-gray-800' : ''
                          }`}>
                            {count}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-right text-sm font-bold text-gray-900">
                    {rep.totalSales.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-gray-600">
                    {rep.avgPerMonth.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rep Performance Bar Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold mb-4">Rep Performance Ranking</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={repsArray} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis 
                dataKey="repName" 
                type="category" 
                width={100}
                tick={{ fontSize: 12 }}
              />
              <Tooltip formatter={(value) => [`${value} sales`, 'Total Sales']} />
              <Bar dataKey="totalSales" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Performers */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold mb-4">🏆 Top Performers {getQuarterName(selectedPeriod.year, selectedPeriod.quarter)}</h3>
          <div className="space-y-4">
            {repsArray.slice(0, 5).map((rep, index) => (
              <div key={rep.repId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full text-sm font-bold text-blue-800">
                    {rep.rank}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{rep.repName}</div>
                    <div className="text-sm text-gray-500">
                      {rep.avgPerMonth.toFixed(1)} sales/month
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">{rep.totalSales.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">total sales</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesByRep;