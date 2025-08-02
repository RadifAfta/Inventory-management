const mysql = require('mysql2/promise');
const EventEmitter = require('events');

// Custom Error Classes
class InventoryError extends Error {
    constructor(message, code = 'INVENTORY_ERROR') {
        super(message);
        this.name = 'InventoryError';
        this.code = code;
    }
}

class ValidationError extends InventoryError {
    constructor(message) {
        super(message, 'VALIDATION_ERROR');
        this.name = 'ValidationError';
    }
}

class InsufficientStockError extends InventoryError {
    constructor(message) {
        super(message, 'INSUFFICIENT_STOCK');
        this.name = 'InsufficientStockError';
    }
}

// InventoryManager Class
class InventoryManager extends EventEmitter {
    constructor(dbConfig) {
        super();
        this.dbConfig = dbConfig;
        this.pool = null;
        this.MIN_STOCK_THRESHOLD = 10; // Minimum stock threshold for notifications
    }

    // Initialize database connection
    async initialize() {
        try {
            this.pool = mysql.createPool({
                ...this.dbConfig,
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0
            });

            console.log('Database connection established');
            this.log('SYSTEM', 'Database connection initialized');
        } catch (error) {
            throw new InventoryError(`Failed to initialize database: ${error.message}`);
        }
    }

    // Logging system
    log(type, message, data = {}) {
        // Convert ISO string to MySQL datetime format
        const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const logEntry = {
            timestamp,
            type,
            message,
            data
        };

        console.log(`[${new Date().toISOString()}] ${type}: ${message}`, data);

        // You could also save logs to database or file here
        this.saveLog(logEntry);
    }

    async saveLog(logEntry) {
        try {
            const query = `
                INSERT INTO logs (timestamp, type, message, data)
                VALUES (?, ?, ?, ?)
            `;
            await this.pool.execute(query, [
                logEntry.timestamp,
                logEntry.type,
                logEntry.message,
                JSON.stringify(logEntry.data)
            ]);
        } catch (error) {
            console.error('Failed to save log:', error);
        }
    }

    // Validate input data
    validateProduct(productId, name, price, stock, category) {
        if (!productId || !name || !category) {
            throw new ValidationError('Product ID, name, and category are required');
        }

        if (price < 0) {
            throw new ValidationError('Price cannot be negative');
        }

        if (stock < 0) {
            throw new ValidationError('Stock cannot be negative');
        }
    }

    // Add new product
    async addProduct(productId, name, price, stock, category) {
        try {
            this.validateProduct(productId, name, price, stock, category);

            const query = `
                INSERT INTO products (product_id, name, price, stock, category, created_at)
                VALUES (?, ?, ?, ?, ?, NOW())
            `;

            const [result] = await this.pool.execute(query, [productId, name, price, stock, category]);

            this.log('PRODUCT_ADDED', `Product ${name} added successfully`, {
                productId, name, price, stock, category
            });

            // Check for low stock notification
            if (stock <= this.MIN_STOCK_THRESHOLD) {
                this.emit('lowStock', { productId, name, stock });
            }

            return { success: true, productId, insertId: result.insertId };
        } catch (error) {
            this.log('ERROR', `Failed to add product: ${error.message}`, { productId, name });
            throw error;
        }
    }

    // Update stock
    async updateStock(productId, quantity, transactionType) {
        try {
            if (!['add', 'subtract'].includes(transactionType)) {
                throw new ValidationError('Transaction type must be "add" or "subtract"');
            }

            // Get current stock
            const [rows] = await this.pool.execute(
                'SELECT stock, name FROM products WHERE product_id = ?',
                [productId]
            );

            if (rows.length === 0) {
                throw new InventoryError(`Product with ID ${productId} not found`);
            }

            const currentStock = rows[0].stock;
            const productName = rows[0].name;
            let newStock;

            if (transactionType === 'add') {
                newStock = currentStock + quantity;
            } else {
                if (currentStock < quantity) {
                    throw new InsufficientStockError(
                        `Insufficient stock. Current: ${currentStock}, Requested: ${quantity}`
                    );
                }
                newStock = currentStock - quantity;
            }

            // Update stock
            await this.pool.execute(
                'UPDATE products SET stock = ?, updated_at = NOW() WHERE product_id = ?',
                [newStock, productId]
            );

            this.log('STOCK_UPDATED', `Stock updated for product ${productName}`, {
                productId, previousStock: currentStock, newStock, quantity, transactionType
            });

            // Check for low stock notification
            if (newStock <= this.MIN_STOCK_THRESHOLD) {
                this.emit('lowStock', { productId, name: productName, stock: newStock });
            }

            return { success: true, previousStock: currentStock, newStock };
        } catch (error) {
            this.log('ERROR', `Failed to update stock: ${error.message}`, { productId, quantity, transactionType });
            throw error;
        }
    }

    // Create transaction
    async createTransaction(transactionId, productId, quantity, type, customerId) {
        const connection = await this.pool.getConnection();

        try {
            await connection.beginTransaction();

            if (!['purchase', 'sale'].includes(type)) {
                throw new ValidationError('Transaction type must be "purchase" or "sale"');
            }

            // Get product details
            const [productRows] = await connection.execute(
                'SELECT * FROM products WHERE product_id = ?',
                [productId]
            );

            if (productRows.length === 0) {
                throw new InventoryError(`Product with ID ${productId} not found`);
            }

            const product = productRows[0];

            // Calculate total amount
            const totalAmount = product.price * quantity;

            // Apply discount if applicable
            let discount = 0;
            if (customerId) {
                discount = await this.calculateDiscount(customerId, quantity, product.category, connection);
            }

            const finalAmount = totalAmount - (totalAmount * discount / 100);

            // Update stock based on transaction type
            const stockOperation = type === 'purchase' ? 'add' : 'subtract';
            await this.updateStock(productId, quantity, stockOperation);

            // Insert transaction record
            const transactionQuery = `
                INSERT INTO transactions (transaction_id, product_id, customer_id, quantity, type, amount, discount, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
            `;

            await connection.execute(transactionQuery, [
                transactionId, productId, customerId, quantity, type, finalAmount, discount
            ]);

            await connection.commit();

            this.log('TRANSACTION_CREATED', `Transaction ${transactionId} created successfully`, {
                transactionId, productId, quantity, type, customerId, totalAmount, discount, finalAmount
            });

            return {
                success: true,
                transactionId,
                totalAmount,
                discount,
                finalAmount
            };

        } catch (error) {
            await connection.rollback();
            this.log('ERROR', `Failed to create transaction: ${error.message}`, { transactionId, productId });
            throw error;
        } finally {
            connection.release();
        }
    }

    // Calculate discount
    async calculateDiscount(customerId, quantity, category, connection) {
        try {
            // Get customer details
            const [customerRows] = await connection.execute(
                'SELECT type FROM customers WHERE customer_id = ?',
                [customerId]
            );

            if (customerRows.length === 0) {
                return 0;
            }

            const customerType = customerRows[0].type;
            let discount = 0;

            // Customer type based discount
            switch (customerType) {
                case 'premium':
                    discount = 15;
                    break;
                case 'gold':
                    discount = 10;
                    break;
                case 'silver':
                    discount = 5;
                    break;
                default:
                    discount = 0;
            }

            // Quantity based discount
            if (quantity >= 100) {
                discount += 5;
            } else if (quantity >= 50) {
                discount += 3;
            } else if (quantity >= 20) {
                discount += 2;
            }

            // Category based discount
            if (category === 'electronics') {
                discount += 2;
            }

            return Math.min(discount, 25); // Maximum 25% discount
        } catch (error) {
            this.log('ERROR', `Failed to calculate discount: ${error.message}`, { customerId });
            return 0;
        }
    }

    // Get products by category
    async getProductsByCategory(category, page = 1, limit = 10) {
        try {
            // Ensure page and limit are valid integers with fallbacks
            let pageInt = parseInt(page);
            let limitInt = parseInt(limit);

            // Validate and set defaults
            if (isNaN(pageInt) || pageInt < 1) pageInt = 1;
            if (isNaN(limitInt) || limitInt < 1) limitInt = 10;
            if (limitInt > 100) limitInt = 100; // Maximum limit

            const offset = (pageInt - 1) * limitInt;

            const query = `
                SELECT * FROM products 
                WHERE category = ? 
                ORDER BY name
                LIMIT ? OFFSET ?
            `;

            const countQuery = 'SELECT COUNT(*) as total FROM products WHERE category = ?';

            console.log('Executing category query:', query);
            console.log('With params:', [category, limitInt, offset]);

            const [rows] = await this.pool.execute(query, [category, limitInt, offset]);
            const [countRows] = await this.pool.execute(countQuery, [category]);

            const total = countRows[0].total;
            const totalPages = Math.ceil(total / limitInt);

            return {
                products: rows,
                pagination: {
                    page: pageInt,
                    limit: limitInt,
                    total,
                    totalPages,
                    hasNext: pageInt < totalPages,
                    hasPrev: pageInt > 1
                }
            };
        } catch (error) {
            this.log('ERROR', `Failed to get products by category: ${error.message}`, { category });
            throw error;
        }
    }

    // Get inventory value
    async getInventoryValue() {
        try {
            const query = 'SELECT SUM(price * stock) as total_value FROM products';
            const [rows] = await this.pool.execute(query);

            const totalValue = rows[0].total_value || 0;

            this.log('INVENTORY_VALUE_CALCULATED', `Total inventory value calculated: ${totalValue}`);

            return { totalValue };
        } catch (error) {
            this.log('ERROR', `Failed to calculate inventory value: ${error.message}`);
            throw error;
        }
    }

    // Get product history
    async getProductHistory(productId) {
        try {
            const query = `
                SELECT t.*, p.name as product_name, c.name as customer_name
                FROM transactions t
                LEFT JOIN products p ON t.product_id = p.product_id
                LEFT JOIN customers c ON t.customer_id = c.customer_id
                WHERE t.product_id = ?
                ORDER BY t.created_at DESC
            `;

            const [rows] = await this.pool.execute(query, [productId]);

            return { history: rows };
        } catch (error) {
            this.log('ERROR', `Failed to get product history: ${error.message}`, { productId });
            throw error;
        }
    }

    // Get all products with pagination
    async getAllProducts(page = 1, limit = 10, category = null) {
        try {
            // Validasi input
            let pageInt = parseInt(page);
            let limitInt = parseInt(limit);

            if (isNaN(pageInt) || pageInt < 1) pageInt = 1;
            if (isNaN(limitInt) || limitInt < 1) limitInt = 10;
            if (limitInt > 100) limitInt = 100;

            const offset = (pageInt - 1) * limitInt;

            // Bangun query dasar
            let query = 'SELECT * FROM products';
            let countQuery = 'SELECT COUNT(*) as total FROM products';

            // Filter by category jika diberikan
            if (category && category.trim() !== '') {
                const escapedCategory = this.pool.escape(category.trim()); // aman dari SQL injection
                query += ` WHERE category = ${escapedCategory}`;
                countQuery += ` WHERE category = ${escapedCategory}`;
            }

            query += ` ORDER BY name LIMIT ${limitInt} OFFSET ${offset}`;

            // Debug (opsional)
            console.log('Executing query:', query);

            // Jalankan query
            const [rows] = await this.pool.query(query);
            const [countRows] = await this.pool.query(countQuery);

            const total = countRows[0].total;
            const totalPages = Math.ceil(total / limitInt);

            return {
                products: rows,
                pagination: {
                    page: pageInt,
                    limit: limitInt,
                    total,
                    totalPages,
                    hasNext: pageInt < totalPages,
                    hasPrev: pageInt > 1
                }
            };
        } catch (error) {
            this.log('ERROR', `Failed to get all products: ${error.message}`);
            throw error;
        }
    }


    // Update product
    async updateProduct(productId, updates) {
        try {
            const allowedFields = ['name', 'price', 'stock', 'category'];
            const updateFields = [];
            const values = [];

            for (const [key, value] of Object.entries(updates)) {
                if (allowedFields.includes(key)) {
                    updateFields.push(`${key} = ?`);
                    values.push(value);
                }
            }

            if (updateFields.length === 0) {
                throw new ValidationError('No valid fields to update');
            }

            values.push(productId);

            const query = `
                UPDATE products 
                SET ${updateFields.join(', ')}, updated_at = NOW()
                WHERE product_id = ?
            `;

            const [result] = await this.pool.execute(query, values);

            if (result.affectedRows === 0) {
                throw new InventoryError(`Product with ID ${productId} not found`);
            }

            this.log('PRODUCT_UPDATED', `Product ${productId} updated successfully`, updates);

            return { success: true };
        } catch (error) {
            this.log('ERROR', `Failed to update product: ${error.message}`, { productId, updates });
            throw error;
        }
    }

    // Get low stock products
    async getLowStockProducts(threshold = null) {
        try {
            const stockThreshold = threshold || this.MIN_STOCK_THRESHOLD;
            const query = 'SELECT * FROM products WHERE stock <= ? ORDER BY stock ASC';
            const [rows] = await this.pool.execute(query, [stockThreshold]);

            return { products: rows };
        } catch (error) {
            this.log('ERROR', `Failed to get low stock products: ${error.message}`);
            throw error;
        }
    }

    // Get sales report by month
    async getSalesReportByMonth(year = null) {
        try {
            const currentYear = year || new Date().getFullYear();
            const query = `
                SELECT 
                    MONTH(created_at) as month,
                    MONTHNAME(created_at) as month_name,
                    COUNT(*) as total_transactions,
                    SUM(amount) as total_sales
                FROM transactions 
                WHERE type = 'sale' AND YEAR(created_at) = ?
                GROUP BY MONTH(created_at), MONTHNAME(created_at)
                ORDER BY month
            `;

            const [rows] = await this.pool.execute(query, [currentYear]);
            return { salesByMonth: rows };
        } catch (error) {
            this.log('ERROR', `Failed to get sales report by month: ${error.message}`);
            throw error;
        }
    }

    // Get sales report by category
    async getSalesReportByCategory(startDate = null, endDate = null) {
        try {
            let query = `
                SELECT 
                    p.category,
                    COUNT(t.transaction_id) as total_transactions,
                    SUM(t.quantity) as total_quantity,
                    SUM(t.amount) as total_sales
                FROM transactions t
                JOIN products p ON t.product_id = p.product_id
                WHERE t.type = 'sale'
            `;

            const params = [];

            if (startDate && endDate) {
                query += ' AND DATE(t.created_at) BETWEEN ? AND ?';
                params.push(startDate, endDate);
            }

            query += ' GROUP BY p.category ORDER BY total_sales DESC';

            const [rows] = await this.pool.execute(query, params);
            return { salesByCategory: rows };
        } catch (error) {
            this.log('ERROR', `Failed to get sales report by category: ${error.message}`);
            throw error;
        }
    }

    // Get top selling products
    async getTopSellingProducts(limit = 10, startDate = null, endDate = null) {
        const parsedLimit = parseInt(limit, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1) {
            throw new ValidationError('Invalid limit');
        }

        let query = `
    SELECT p.product_id, p.name, p.category,
           SUM(t.quantity) AS total_quantity_sold,
           SUM(t.amount) AS total_sales_value
    FROM transactions t
    JOIN products p ON t.product_id = p.product_id
    WHERE t.type = 'sale'
  `;

        const params = [];

        if (startDate && endDate) {
            query += ` AND DATE(t.created_at) BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        query += ` GROUP BY p.product_id, p.name, p.category
              ORDER BY total_sales_value DESC
              LIMIT ?`;
        // Push sebagai string, bukan number
        params.push(parsedLimit.toString());

        const [rows] = await this.pool.execute(query, params);
        return { success: true, data: rows };
    }



    // Close database connection
    async close() {
        if (this.pool) {
            await this.pool.end();
            console.log('Database connection closed');
        }
    }
}

module.exports = {
    InventoryManager,
    InventoryError,
    ValidationError,
    InsufficientStockError
};