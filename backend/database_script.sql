-- Database Script for Inventory Management System
-- MySQL/MariaDB

-- Create database
CREATE DATABASE IF NOT EXISTS inventory_management;
USE inventory_management;

-- Create products table
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    stock INT NOT NULL DEFAULT 0,
    category VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_product_id (product_id),
    INDEX idx_category (category),
    INDEX idx_stock (stock)
);

-- Create customers table
CREATE TABLE customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    type ENUM('regular', 'silver', 'gold', 'premium') DEFAULT 'regular',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customer_id (customer_id),
    INDEX idx_type (type)
);

-- Create suppliers table
CREATE TABLE suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_supplier_id (supplier_id)
);

-- Create transactions table
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(50) UNIQUE NOT NULL,
    product_id VARCHAR(50) NOT NULL,
    customer_id VARCHAR(50),
    supplier_id VARCHAR(50),
    quantity INT NOT NULL,
    type ENUM('purchase', 'sale') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(5, 2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_transaction_id (transaction_id),
    INDEX idx_product_id (product_id),
    INDEX idx_customer_id (customer_id),
    INDEX idx_supplier_id (supplier_id),
    INDEX idx_type (type),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL
);

-- Create logs table for comprehensive logging
CREATE TABLE logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    type VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    data JSON,
    INDEX idx_timestamp (timestamp),
    INDEX idx_type (type)
);

-- Insert sample data

-- Sample customers
INSERT INTO customers (customer_id, name, email, phone, type) VALUES
('CUST0001', 'John Doe', 'john.doe@email.com', '081234567890', 'premium'),
('CUST0002', 'Jane Smith', 'jane.smith@email.com', '081234567891', 'gold'),
('CUST0003', 'Bob Johnson', 'bob.johnson@email.com', '081234567892', 'silver'),
('CUST0004', 'Alice Brown', 'alice.brown@email.com', '081234567893', 'regular'),
('CUST0005', 'Charlie Wilson', 'charlie.wilson@email.com', '081234567894', 'premium');

-- Sample suppliers
INSERT INTO suppliers (supplier_id, name, contact_person, email, phone, address) VALUES
('SUPP0001', 'Tech Supply Co', 'Michael Chen', 'michael@techsupply.com', '081234567800', 'Jakarta'),
('SUPP0002', 'Electronics World', 'Sarah Lee', 'sarah@electronicsworld.com', '081234567801', 'Surabaya'),
('SUPP0003', 'Fashion Hub', 'David Kim', 'david@fashionhub.com', '081234567802', 'Bandung'),
('SUPP0004', 'Book Paradise', 'Lisa Wang', 'lisa@bookparadise.com', '081234567803', 'Yogyakarta'),
('SUPP0005', 'Sports Equipment', 'Mark Taylor', 'mark@sportseq.com', '081234567804', 'Medan');

-- Sample products
INSERT INTO products (product_id, name, price, stock, category) VALUES
('PROD0001', 'Laptop ASUS ROG', 15000000, 25, 'electronics'),
('PROD0002', 'iPhone 14 Pro', 18000000, 15, 'electronics'),
('PROD0003', 'Samsung Galaxy S23', 12000000, 30, 'electronics'),
('PROD0004', 'Mechanical Keyboard', 1500000, 50, 'electronics'),
('PROD0005', 'Gaming Mouse', 800000, 75, 'electronics'),
('PROD0006', 'T-Shirt Premium', 250000, 100, 'clothing'),
('PROD0007', 'Jeans Denim', 450000, 60, 'clothing'),
('PROD0008', 'Sneakers Nike', 1200000, 40, 'clothing'),
('PROD0009', 'Programming Book', 350000, 80, 'books'),
('PROD0010', 'Fiction Novel', 150000, 120, 'books'),
('PROD0011', 'Basketball', 300000, 35, 'sports'),
('PROD0012', 'Tennis Racket', 800000, 20, 'sports'),
('PROD0013', 'Yoga Mat', 200000, 45, 'sports'),
('PROD0014', 'Protein Powder', 500000, 25, 'health'),
('PROD0015', 'Vitamin C', 150000, 90, 'health');

-- Sample transactions
INSERT INTO transactions (transaction_id, product_id, customer_id, quantity, type, amount, discount) VALUES
('TXN0001', 'PROD0001', 'CUST0001', 2, 'sale', 28500000, 15),
('TXN0002', 'PROD0002', 'CUST0002', 1, 'sale', 16200000, 10),
('TXN0003', 'PROD0003', 'CUST0003', 3, 'sale', 34200000, 5),
('TXN0004', 'PROD0004', 'CUST0004', 5, 'sale', 7500000, 0),
('TXN0005', 'PROD0005', 'CUST0005', 10, 'sale', 7200000, 15),
('TXN0006', 'PROD0006', 'CUST0001', 20, 'sale', 4750000, 15),
('TXN0007', 'PROD0007', 'CUST0002', 5, 'sale', 2025000, 10),
('TXN0008', 'PROD0008', 'CUST0003', 2, 'sale', 2280000, 5),
('TXN0009', 'PROD0009', 'CUST0004', 8, 'sale', 2800000, 0),
('TXN0010', 'PROD0010', 'CUST0005', 15, 'sale', 2137500, 15);

-- Add more transactions for different months to have better data for dashboard
INSERT INTO transactions (transaction_id, product_id, customer_id, quantity, type, amount, discount, created_at) VALUES
('TXN0011', 'PROD0001', 'CUST0002', 1, 'sale', 13500000, 10, '2024-11-15 10:30:00'),
('TXN0012', 'PROD0002', 'CUST0001', 2, 'sale', 32400000, 15, '2024-11-20 14:45:00'),
('TXN0013', 'PROD0003', 'CUST0003', 1, 'sale', 11400000, 5, '2024-12-05 09:15:00'),
('TXN0014', 'PROD0004', 'CUST0004', 3, 'sale', 4500000, 0, '2024-12-10 16:20:00'),
('TXN0015', 'PROD0005', 'CUST0005', 8, 'sale', 6120000, 15, '2024-12-15 11:30:00'),
('TXN0016', 'PROD0011', 'CUST0001', 5, 'sale', 1425000, 15, '2025-01-05 13:45:00'),
('TXN0017', 'PROD0012', 'CUST0002', 2, 'sale', 1440000, 10, '2025-01-10 10:15:00'),
('TXN0018', 'PROD0013', 'CUST0003', 10, 'sale', 1900000, 5, '2025-01-15 15:30:00');

-- Create views for better reporting
CREATE VIEW v_product_sales AS
SELECT 
    p.product_id,
    p.name,
    p.category,
    p.price,
    p.stock,
    COALESCE(SUM(CASE WHEN t.type = 'sale' THEN t.quantity ELSE 0 END), 0) as total_sold,
    COALESCE(SUM(CASE WHEN t.type = 'sale' THEN t.amount ELSE 0 END), 0) as total_sales_value
FROM products p
LEFT JOIN transactions t ON p.product_id = t.product_id
GROUP BY p.product_id, p.name, p.category, p.price, p.stock;

CREATE VIEW v_monthly_sales AS
SELECT 
    YEAR(created_at) as year,
    MONTH(created_at) as month,
    MONTHNAME(created_at) as month_name,
    COUNT(*) as total_transactions,
    SUM(amount) as total_sales,
    AVG(amount) as avg_transaction_value
FROM transactions 
WHERE type = 'sale'
GROUP BY YEAR(created_at), MONTH(created_at), MONTHNAME(created_at)
ORDER BY year DESC, month DESC;

CREATE VIEW v_category_sales AS
SELECT 
    p.category,
    COUNT(t.transaction_id) as total_transactions,
    SUM(t.quantity) as total_quantity,
    SUM(t.amount) as total_sales,
    AVG(t.amount) as avg_transaction_value
FROM transactions t
JOIN products p ON t.product_id = p.product_id
WHERE t.type = 'sale'
GROUP BY p.category
ORDER BY total_sales DESC;

-- Create stored procedures for complex operations
DELIMITER //

CREATE PROCEDURE GetInventoryReport()
BEGIN
    SELECT 
        COUNT(*) as total_products,
        SUM(stock) as total_stock,
        SUM(price * stock) as total_inventory_value,
        COUNT(CASE WHEN stock <= 10 THEN 1 END) as low_stock_count
    FROM products;
END //

CREATE PROCEDURE GetTopSellingProducts(IN limit_count INT, IN start_date DATE, IN end_date DATE)
BEGIN
    SELECT 
        p.product_id,
        p.name,
        p.category,
        SUM(t.quantity) as total_quantity_sold,
        SUM(t.amount) as total_sales_value,
        COUNT(t.transaction_id) as transaction_count
    FROM transactions t
    JOIN products p ON t.product_id = p.product_id
    WHERE t.type = 'sale'
    AND (start_date IS NULL OR DATE(t.created_at) >= start_date)
    AND (end_date IS NULL OR DATE(t.created_at) <= end_date)
    GROUP BY p.product_id, p.name, p.category
    ORDER BY total_sales_value DESC
    LIMIT limit_count;
END //

DELIMITER ;

-- Create indexes for better performance
CREATE INDEX idx_transactions_date_type ON transactions(created_at, type);
CREATE INDEX idx_products_category_stock ON products(category, stock);
CREATE INDEX idx_transactions_product_date ON transactions(product_id, created_at);