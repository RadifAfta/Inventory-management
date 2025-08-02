import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { Calendar, TrendingUp, Package, DollarSign, AlertTriangle, Filter, RefreshCw, BarChart3, PieChart as PieChartIcon, Download, Settings, Bell, Users } from 'lucide-react';

const InventoryDashboard = () => {
    const [salesByMonth, setSalesByMonth] = useState([]);
    const [salesByCategory, setSalesByCategory] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [inventoryValue, setInventoryValue] = useState(0);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dateFilter, setDateFilter] = useState({
        startDate: '2025-01-01',
        endDate: new Date().toISOString().split('T')[0]
    });

    // API Base URL
    const API_BASE = 'http://localhost:3000';

    // Professional color palette
    const COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d'];

    // Fetch data from API
    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch sales by month
            try {
                const monthlyResponse = await fetch(`${API_BASE}/reports/sales-by-month?year=2025`);
                if (monthlyResponse.ok) {
                    const monthlyData = await monthlyResponse.json();
                    setSalesByMonth(monthlyData.salesByMonth || []);
                }
            } catch (err) {
                console.error('Error fetching monthly sales:', err);
            }

            // Fetch sales by category with date filter
            try {
                const categoryUrl = `${API_BASE}/reports/sales-by-category?startDate=${dateFilter.startDate}&endDate=${dateFilter.endDate}`;
                const categoryResponse = await fetch(categoryUrl);
                if (categoryResponse.ok) {
                    const categoryData = await categoryResponse.json();
                    setSalesByCategory(categoryData.salesByCategory || []);
                }
            } catch (err) {
                console.error('Error fetching category sales:', err);
            }

            // Fetch top products with date filter
            try {
                const topProductsUrl = `${API_BASE}/reports/top-products?limit=10&startDate=${dateFilter.startDate}&endDate=${dateFilter.endDate}`;
                const topProductsResponse = await fetch(topProductsUrl);
                if (topProductsResponse.ok) {
                    const topProductsData = await topProductsResponse.json();
                    
                    // Handle different possible response structures
                    let products = [];
                    if (topProductsData.data && Array.isArray(topProductsData.data)) {
                        products = topProductsData.data;
                    } else if (topProductsData.topProducts && Array.isArray(topProductsData.topProducts)) {
                        products = topProductsData.topProducts;
                    } else if (Array.isArray(topProductsData)) {
                        products = topProductsData;
                    }
                    
                    setTopProducts(products);
                }
            } catch (err) {
                console.error('Error fetching top products:', err);
            }

            // Fetch inventory value
            try {
                const inventoryResponse = await fetch(`${API_BASE}/reports/inventory`);
                if (inventoryResponse.ok) {
                    const inventoryData = await inventoryResponse.json();
                    setInventoryValue(inventoryData.totalValue || 0);
                }
            } catch (err) {
                console.error('Error fetching inventory:', err);
            }

            // Fetch low stock products
            try {
                const lowStockResponse = await fetch(`${API_BASE}/reports/low-stock?threshold=20`);
                if (lowStockResponse.ok) {
                    const lowStockData = await lowStockResponse.json();
                    setLowStockProducts(lowStockData.products || []);
                }
            } catch (err) {
                console.error('Error fetching low stock:', err);
            }

        } catch (error) {
            console.error('Error fetching data:', error);
            setError('Failed to fetch data from server');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [dateFilter]);

    const handleDateFilterChange = (field, value) => {
        setDateFilter(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    const formatNumber = (num) => {
        return new Intl.NumberFormat('id-ID').format(num || 0);
    };

    const calculateTotalSales = () => {
        return salesByMonth.reduce((total, month) => total + parseFloat(month.total_sales || 0), 0);
    };

    const calculateGrowthRate = () => {
        if (salesByMonth.length < 2) return 0;
        const current = parseFloat(salesByMonth[salesByMonth.length - 1]?.total_sales || 0);
        const previous = parseFloat(salesByMonth[salesByMonth.length - 2]?.total_sales || 0);
        return previous > 0 ? ((current - previous) / previous * 100) : 0;
    };

    const getCurrentMonthSales = () => {
        const currentMonth = new Date().getMonth() + 1; // JavaScript months are 0-indexed
        const currentMonthData = salesByMonth.find(month => month.month === currentMonth);
        return currentMonthData ? parseFloat(currentMonthData.total_sales || 0) : 0;
    };

    const getTotalTransactions = () => {
        return salesByMonth.reduce((total, month) => total + (month.total_transactions || 0), 0);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto"></div>
                    <p className="text-gray-600 mt-4 text-lg font-medium">Loading Dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header Section */}
            <header className="bg-white border-b border-gray-200 shadow-sm">
                <div className="px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-3">
                                <div className="bg-blue-600 p-2 rounded-lg">
                                    <BarChart3 className="h-8 w-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">Inventory Analytics</h1>
                                    <p className="text-sm text-gray-600">Enterprise Dashboard</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                                <Bell className="h-5 w-5" />
                            </button>
                            <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                                <Settings className="h-5 w-5" />
                            </button>
                            <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                                <Download className="h-4 w-4" />
                                <span className="text-sm font-medium">Export</span>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <div className="px-6 py-6">
                {/* Date Filter */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center space-x-2">
                            <Filter className="h-5 w-5 text-gray-500" />
                            <h3 className="text-lg font-semibold text-gray-900">Date Range Filter</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center space-x-2">
                                <label className="text-sm font-medium text-gray-700">From:</label>
                                <input
                                    type="date"
                                    value={dateFilter.startDate}
                                    onChange={(e) => handleDateFilterChange('startDate', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                />
                            </div>
                            <div className="flex items-center space-x-2">
                                <label className="text-sm font-medium text-gray-700">To:</label>
                                <input
                                    type="date"
                                    value={dateFilter.endDate}
                                    onChange={(e) => handleDateFilterChange('endDate', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                />
                            </div>
                            <button
                                onClick={fetchData}
                                className="flex items-center space-x-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium"
                            >
                                <RefreshCw className="h-4 w-4" />
                                <span>Refresh</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Total Inventory Value</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(inventoryValue)}</p>
                                <div className="flex items-center mt-2">
                                    <span className="text-xs text-green-600 font-medium">↗ Active Assets</span>
                                </div>
                            </div>
                            <div className="bg-blue-50 p-3 rounded-lg">
                                <DollarSign className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Current Month Revenue</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(getCurrentMonthSales())}</p>
                                <div className="flex items-center mt-2">
                                    <span className={`text-xs font-medium ${calculateGrowthRate() >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {calculateGrowthRate() >= 0 ? '↗' : '↘'} {Math.abs(calculateGrowthRate()).toFixed(1)}% vs last month
                                    </span>
                                </div>
                            </div>
                            <div className="bg-green-50 p-3 rounded-lg">
                                <TrendingUp className="h-6 w-6 text-green-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Total YTD Sales</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(calculateTotalSales())}</p>
                                <div className="flex items-center mt-2">
                                    <span className="text-xs text-blue-600 font-medium">
                                        {getTotalTransactions()} transactions
                                    </span>
                                </div>
                            </div>
                            <div className="bg-blue-50 p-3 rounded-lg">
                                <DollarSign className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Stock Alerts</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{lowStockProducts.length}</p>
                                <div className="flex items-center mt-2">
                                    <span className={`text-xs font-medium ${lowStockProducts.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {lowStockProducts.length > 0 ? '⚠ Requires Attention' : '✓ All Good'}
                                    </span>
                                </div>
                            </div>
                            <div className={`p-3 rounded-lg ${lowStockProducts.length > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                                <AlertTriangle className={`h-6 w-6 ${lowStockProducts.length > 0 ? 'text-red-600' : 'text-green-600'}`} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Monthly Sales Trend */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Monthly Sales Trend</h2>
                            <div className="bg-gray-50 p-2 rounded-lg">
                                <Calendar className="h-5 w-5 text-gray-600" />
                            </div>
                        </div>
                        {salesByMonth.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <AreaChart data={salesByMonth}>
                                    <defs>
                                        <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                                    <XAxis
                                        dataKey="month_name"
                                        stroke="#6b7280"
                                        fontSize={12}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        stroke="#6b7280"
                                        fontSize={12}
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                        }}
                                        formatter={(value) => [formatCurrency(value), 'Sales']}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="total_sales"
                                        stroke="#2563eb"
                                        strokeWidth={2}
                                        fill="url(#salesGradient)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-64 text-gray-500">
                                <div className="text-center">
                                    <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                    <p>No monthly sales data available</p>
                                    <p className="text-sm text-gray-400 mt-1">Data will appear as transactions are recorded</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Category Performance */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Sales by Category</h2>
                            <div className="bg-gray-50 p-2 rounded-lg">
                                <BarChart3 className="h-5 w-5 text-gray-600" />
                            </div>
                        </div>
                        {salesByCategory.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={salesByCategory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                                    <XAxis
                                        dataKey="category"
                                        stroke="#6b7280"
                                        fontSize={12}
                                        axisLine={false}
                                        tickLine={false}
                                        angle={-45}
                                        textAnchor="end"
                                        height={80}
                                    />
                                    <YAxis
                                        stroke="#6b7280"
                                        fontSize={12}
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                        }}
                                        formatter={(value) => [formatCurrency(value), 'Total Sales']}
                                    />
                                    <Bar
                                        dataKey="total_sales"
                                        fill="#06D6A0"
                                        radius={[4, 4, 0, 0]}
                                        name="Total Sales"
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-64 text-gray-500">
                                <div className="text-center">
                                    <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                    <p>No category data available</p>
                                    <p className="text-sm text-gray-400 mt-1">Adjust date range or check data source</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom Section - Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Top Products Table */}
                    <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <h2 className="text-xl font-bold text-gray-900">Top Performing Products</h2>
                            <p className="text-sm text-gray-600 mt-1">Best selling products by revenue and quantity</p>
                        </div>
                        <div className="p-6">
                            {topProducts.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-gray-200">
                                                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">Rank</th>
                                                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">Product</th>
                                                <th className="text-left py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">Category</th>
                                                <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">Qty Sold</th>
                                                <th className="text-right py-3 px-2 text-xs font-semibold text-gray-600 uppercase tracking-wider">Revenue</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {topProducts.slice(0, 10).map((product, index) => (
                                                <tr key={product.product_id || index} className="hover:bg-gray-50">
                                                    <td className="py-4 px-2">
                                                        <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">
                                                            {index + 1}
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-2">
                                                        <div className="font-medium text-gray-900 text-sm">
                                                            {product.name || 'N/A'}
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-2">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                            {product.category || 'N/A'}
                                                        </span>
                                                    </td>
                                                    <td className="py-4 px-2 text-right text-sm font-semibold text-gray-900">
                                                        {formatNumber(product.total_quantity_sold || product.quantity_sold || 0)}
                                                    </td>
                                                    <td className="py-4 px-2 text-right text-sm font-semibold text-green-600">
                                                        {formatCurrency(product.total_sales_value || product.sales_value || 0)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500 font-medium">No product data available</p>
                                    <p className="text-gray-400 text-sm mt-1">Adjust your date filter or check data source</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Stock Alerts */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <h2 className="text-xl font-bold text-gray-900">Stock Alerts</h2>
                            <p className="text-sm text-gray-600 mt-1">Products requiring attention</p>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {lowStockProducts.length > 0 ? (
                                    lowStockProducts.slice(0, 8).map((product, index) => (
                                        <div
                                            key={product.product_id || index}
                                            className="border border-red-200 bg-red-50 rounded-lg p-4"
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-semibold text-gray-900 truncate">
                                                        {product.name || 'N/A'}
                                                    </h4>
                                                    <p className="text-xs text-gray-600 mt-1">{product.category || 'N/A'}</p>
                                                </div>
                                                <div className="text-right ml-4">
                                                    <p className="text-lg font-bold text-red-600">{product.stock || 0}</p>
                                                    <p className="text-xs text-red-500">units left</p>
                                                </div>
                                            </div>
                                            <div className="mt-3">
                                                <div className="w-full bg-red-200 rounded-full h-1.5">
                                                    <div 
                                                        className="bg-red-600 h-1.5 rounded-full" 
                                                        style={{ width: `${Math.min((product.stock || 0) / 20 * 100, 100)}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8">
                                        <div className="bg-green-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                                            <Package className="h-8 w-8 text-green-600" />
                                        </div>
                                        <p className="text-green-600 font-semibold">All stocks healthy</p>
                                        <p className="text-green-500 text-sm mt-1">No low stock alerts</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <footer className="mt-8 py-6 border-t border-gray-200">
                    <div className="text-center text-sm text-gray-500">
                        <p>© 2025 Enterprise Inventory Management System • Real-time Analytics Dashboard</p>
                        <p className="mt-1">Last updated: {new Date().toLocaleString('id-ID')}</p>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default InventoryDashboard;