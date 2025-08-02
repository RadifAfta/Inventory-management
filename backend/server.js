const http = require('http');
const url = require('url');
const { InventoryManager, InventoryError, ValidationError, InsufficientStockError } = require('./InventoryManager');

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', // Change this to your MySQL password
    database: 'inventory_management'
};

// Initialize Inventory Manager
const inventoryManager = new InventoryManager(dbConfig);

// Setup event listeners for notifications
inventoryManager.on('lowStock', (data) => {
    console.log(`🚨 LOW STOCK ALERT: Product ${data.name} (ID: ${data.productId}) has only ${data.stock} units left!`);
    // Here you could send email notifications, SMS, etc.
});

// Helper function to parse JSON body
const parseBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
};

// Helper function to send JSON response
const sendResponse = (res, statusCode, data) => {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(JSON.stringify(data));
};

// Helper function to handle errors
const handleError = (res, error) => {
    console.error('Error:', error);
    
    let statusCode = 500;
    let message = 'Internal Server Error';
    
    if (error instanceof ValidationError) {
        statusCode = 400;
        message = error.message;
    } else if (error instanceof InsufficientStockError) {
        statusCode = 409;
        message = error.message;
    } else if (error instanceof InventoryError) {
        statusCode = 404;
        message = error.message;
    } else if (error.message === 'Invalid JSON') {
        statusCode = 400;
        message = 'Invalid JSON format';
    }
    
    sendResponse(res, statusCode, {
        success: false,
        error: message,
        code: error.code || 'UNKNOWN_ERROR'
    });
};

// Helper function to safely parse integer with default
const parseIntWithDefault = (value, defaultValue) => {
    const parsed = parseInt(value);
    return isNaN(parsed) ? defaultValue : parsed;
};

// Route handlers
const routes = {
    // POST /products - Add new product
    'POST /products': async (req, res, parsedUrl) => {
        try {
            const body = await parseBody(req);
            const { productId, name, price, stock, category } = body;
            
            if (!productId || !name || price === undefined || stock === undefined || !category) {
                throw new ValidationError('Missing required fields: productId, name, price, stock, category');
            }
            
            const result = await inventoryManager.addProduct(productId, name, parseFloat(price), parseInt(stock), category);
            sendResponse(res, 201, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /products - Get all products with pagination and filtering
    'GET /products': async (req, res, parsedUrl) => {
        try {
            const query = parsedUrl.query || {};
            
            // Safely parse query parameters with defaults
            const page = parseIntWithDefault(query.page, 1);
            const limit = parseIntWithDefault(query.limit, 10);
            const category = query.category && query.category.trim() !== '' ? query.category.trim() : null;
            
            console.log('Query parameters:', { page, limit, category });
            
            const result = await inventoryManager.getAllProducts(page, limit, category);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // PUT /products/:id - Update product
    'PUT /products/:id': async (req, res, parsedUrl) => {
        try {
            const pathParts = parsedUrl.pathname.split('/');
            const productId = pathParts[2];
            
            if (!productId) {
                throw new ValidationError('Product ID is required');
            }
            
            const body = await parseBody(req);
            const result = await inventoryManager.updateProduct(productId, body);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // POST /transactions - Create new transaction
    'POST /transactions': async (req, res, parsedUrl) => {
        try {
            const body = await parseBody(req);
            const { transactionId, productId, quantity, type, customerId } = body;
            
            if (!transactionId || !productId || !quantity || !type) {
                throw new ValidationError('Missing required fields: transactionId, productId, quantity, type');
            }
            
            const result = await inventoryManager.createTransaction(
                transactionId, 
                productId, 
                parseInt(quantity), 
                type, 
                customerId
            );
            sendResponse(res, 201, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /reports/inventory - Get inventory report
    'GET /reports/inventory': async (req, res, parsedUrl) => {
        try {
            const result = await inventoryManager.getInventoryValue();
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /reports/low-stock - Get low stock products
    'GET /reports/low-stock': async (req, res, parsedUrl) => {
        try {
            const query = parsedUrl.query || {};
            const threshold = parseIntWithDefault(query.threshold, null);
            
            const result = await inventoryManager.getLowStockProducts(threshold);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /reports/sales-by-month - Get sales report by month
    'GET /reports/sales-by-month': async (req, res, parsedUrl) => {
        try {
            const query = parsedUrl.query || {};
            const year = parseIntWithDefault(query.year, null);
            
            const result = await inventoryManager.getSalesReportByMonth(year);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /reports/sales-by-category - Get sales report by category
    'GET /reports/sales-by-category': async (req, res, parsedUrl) => {
        try {
            const query = parsedUrl.query || {};
            const startDate = query.startDate || null;
            const endDate = query.endDate || null;
            
            const result = await inventoryManager.getSalesReportByCategory(startDate, endDate);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /reports/top-products - Get top selling products
    'GET /reports/top-products': async (req, res, parsedUrl) => {
        try {
            const query = parsedUrl.query || {};
            const limit = parseIntWithDefault(query.limit, 10);
            const startDate = query.startDate || null;
            const endDate = query.endDate || null;
            
            const result = await inventoryManager.getTopSellingProducts(limit, startDate, endDate);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // GET /products/:id/history - Get product transaction history
    'GET /products/:id/history': async (req, res, parsedUrl) => {
        try {
            const pathParts = parsedUrl.pathname.split('/');
            const productId = pathParts[2];
            
            if (!productId) {
                throw new ValidationError('Product ID is required');
            }
            
            const result = await inventoryManager.getProductHistory(productId);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    },

    // PUT /products/:id/stock - Update product stock
    'PUT /products/:id/stock': async (req, res, parsedUrl) => {
        try {
            const pathParts = parsedUrl.pathname.split('/');
            const productId = pathParts[2];
            
            if (!productId) {
                throw new ValidationError('Product ID is required');
            }
            
            const body = await parseBody(req);
            const { quantity, transactionType } = body;
            
            if (quantity === undefined || !transactionType) {
                throw new ValidationError('Missing required fields: quantity, transactionType');
            }
            
            const result = await inventoryManager.updateStock(productId, parseInt(quantity), transactionType);
            sendResponse(res, 200, result);
        } catch (error) {
            handleError(res, error);
        }
    }
};

// Create HTTP server
const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const method = req.method;
    const pathname = parsedUrl.pathname;
    
    console.log(`${method} ${pathname}`, parsedUrl.query);
    
    // Handle CORS preflight requests
    if (method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        });
        res.end();
        return;
    }
    
    // Route matching
    let routeFound = false;
    
    // Exact route matching
    const exactRoute = `${method} ${pathname}`;
    if (routes[exactRoute]) {
        routeFound = true;
        await routes[exactRoute](req, res, parsedUrl);
    } else {
        // Pattern matching for routes with parameters
        for (const [route, handler] of Object.entries(routes)) {
            const [routeMethod, routePath] = route.split(' ');
            
            if (method === routeMethod) {
                // Handle parameterized routes
                if (routePath.includes(':id')) {
                    const routePattern = routePath.replace(':id', '[^/]+');
                    const regex = new RegExp(`^${routePattern}$`);
                    
                    if (regex.test(pathname)) {
                        routeFound = true;
                        await handler(req, res, parsedUrl);
                        break;
                    }
                } else if (pathname.startsWith(routePath.replace('/:id', '')) && routePath.includes(':id')) {
                    // Handle specific patterns like /products/:id/history
                    const baseRoute = routePath.split('/:id')[0];
                    const endRoute = routePath.split('/:id')[1];
                    
                    if (pathname.startsWith(baseRoute) && (!endRoute || pathname.includes(endRoute))) {
                        routeFound = true;
                        await handler(req, res, parsedUrl);
                        break;
                    }
                }
            }
        }
    }
    
    if (!routeFound) {
        sendResponse(res, 404, {
            success: false,
            error: 'Route not found',
            availableRoutes: [
                'POST /products',
                'GET /products',
                'PUT /products/:id',
                'POST /transactions',
                'GET /reports/inventory',
                'GET /reports/low-stock',
                'GET /reports/sales-by-month',
                'GET /reports/sales-by-category',
                'GET /reports/top-products',
                'GET /products/:id/history',
                'PUT /products/:id/stock'
            ]
        });
    }
});

// Initialize and start server
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await inventoryManager.initialize();
        
        server.listen(PORT, () => {
            console.log(`🚀 Inventory Management API Server running on http://localhost:${PORT}`);
            console.log('\n📋 Available Endpoints:');
            console.log('POST   /products              - Add new product');
            console.log('GET    /products              - Get all products (with pagination)');
            console.log('PUT    /products/:id          - Update product');
            console.log('POST   /transactions          - Create transaction');
            console.log('GET    /reports/inventory     - Get inventory value');
            console.log('GET    /reports/low-stock     - Get low stock products');
            console.log('GET    /reports/sales-by-month - Get sales by month');
            console.log('GET    /reports/sales-by-category - Get sales by category');
            console.log('GET    /reports/top-products  - Get top selling products');
            console.log('GET    /products/:id/history  - Get product history');
            console.log('PUT    /products/:id/stock    - Update product stock');
            console.log('\n💡 Query parameters supported:');
            console.log('- page, limit (pagination)');
            console.log('- category (filter)');
            console.log('- startDate, endDate (date range)');
            console.log('- threshold (low stock)');
            console.log('- year (sales by month)');
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    await inventoryManager.close();
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down server...');
    await inventoryManager.close();
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

// Start the server
startServer();