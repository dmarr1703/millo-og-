-- Millo E-commerce Sample Data
-- This file contains sample data for testing

-- Insert Demo Owner Account (password: owner123)
INSERT INTO users (email, password_hash, full_name, user_type, status, created_at) VALUES
('owner@millo.com', '$2b$10$YourHashedPasswordHere', 'Platform Owner', 'owner', 'active', datetime('now'));

-- Insert Demo Supplier Accounts (password: supplier123)
INSERT INTO users (email, password_hash, full_name, user_type, status, phone, address, city, country, created_at) VALUES
('supplier1@techcorp.com', '$2b$10$YourHashedPasswordHere', 'John Smith', 'supplier', 'active', '+1-555-0101', '123 Tech Ave', 'San Francisco', 'USA', datetime('now')),
('supplier2@fashionplus.com', '$2b$10$YourHashedPasswordHere', 'Sarah Johnson', 'supplier', 'active', '+1-555-0102', '456 Fashion Blvd', 'New York', 'USA', datetime('now')),
('supplier3@homegoods.com', '$2b$10$YourHashedPasswordHere', 'Mike Chen', 'supplier', 'active', '+1-555-0103', '789 Home Street', 'Los Angeles', 'USA', datetime('now'));

-- Insert Demo Customer Accounts (password: customer123)
INSERT INTO users (email, password_hash, full_name, user_type, status, phone, address, city, country, created_at) VALUES
('customer1@email.com', '$2b$10$YourHashedPasswordHere', 'Alice Brown', 'customer', 'active', '+1-555-0201', '321 Main St', 'Chicago', 'USA', datetime('now')),
('customer2@email.com', '$2b$10$YourHashedPasswordHere', 'Bob Wilson', 'customer', 'active', '+1-555-0202', '654 Oak Ave', 'Miami', 'USA', datetime('now'));

-- Insert Supplier Details
INSERT INTO suppliers (user_id, company_name, business_type, approval_status, approved_at, rating, total_sales, commission_rate) VALUES
(2, 'TechCorp Inc.', 'Electronics', 'approved', datetime('now', '-30 days'), 4.8, 12450.75, 0.10),
(3, 'Fashion Plus Ltd', 'Fashion & Apparel', 'approved', datetime('now', '-25 days'), 4.6, 8920.50, 0.10),
(4, 'Home Goods Co.', 'Home & Garden', 'approved', datetime('now', '-20 days'), 4.9, 15680.25, 0.10);

-- Insert Sample Products
INSERT INTO products (supplier_id, name, description, price, cost_price, stock_quantity, category, image_url, status, listing_fee_paid, listing_fee_paid_at, created_at, views, sales_count) VALUES
-- TechCorp Products
(1, 'Premium Wireless Headphones', 'High-quality wireless headphones with active noise cancellation, 30-hour battery life, and premium sound quality.', 299.99, 150.00, 50, 'Electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500', 'active', 1, datetime('now', '-25 days'), datetime('now', '-25 days'), 1250, 89),
(1, 'Smart Watch Pro', 'Advanced fitness tracking, heart rate monitor, GPS, water-resistant smartwatch with AMOLED display.', 399.99, 200.00, 35, 'Electronics', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500', 'active', 1, datetime('now', '-24 days'), datetime('now', '-24 days'), 980, 67),
(1, 'USB-C Hub 7-in-1', 'Multi-port USB-C hub with HDMI, USB 3.0, SD card reader, and power delivery support.', 49.99, 20.00, 120, 'Electronics', 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=500', 'active', 1, datetime('now', '-23 days'), datetime('now', '-23 days'), 2100, 234),

-- Fashion Plus Products
(2, 'Designer Leather Jacket', 'Premium Italian leather jacket with modern slim fit design, available in multiple sizes.', 399.99, 180.00, 25, 'Fashion', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500', 'active', 1, datetime('now', '-22 days'), datetime('now', '-22 days'), 890, 45),
(2, 'Running Shoes Elite', 'Professional running shoes with advanced cushioning technology and breathable mesh design.', 159.99, 70.00, 80, 'Fashion', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500', 'active', 1, datetime('now', '-21 days'), datetime('now', '-21 days'), 1560, 128),
(2, 'Luxury Designer Handbag', 'Elegant leather handbag with gold-tone hardware and adjustable strap. Perfect for any occasion.', 599.99, 250.00, 15, 'Fashion', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500', 'active', 1, datetime('now', '-20 days'), datetime('now', '-20 days'), 670, 34),

-- Home Goods Products
(3, 'Premium Coffee Maker', 'Programmable coffee maker with thermal carafe, 12-cup capacity, and brew strength control.', 129.99, 55.00, 45, 'Home & Kitchen', 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=500', 'active', 1, datetime('now', '-19 days'), datetime('now', '-19 days'), 1120, 98),
(3, 'Luxury Bedding Set', 'Egyptian cotton bedding set including duvet cover, fitted sheet, and pillowcases. King size.', 249.99, 100.00, 30, 'Home & Garden', 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=500', 'active', 1, datetime('now', '-18 days'), datetime('now', '-18 days'), 780, 56),
(3, 'Designer Wall Clock', 'Modern minimalist wall clock with silent movement and elegant gold frame. 12-inch diameter.', 79.99, 30.00, 60, 'Home Decor', 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=500', 'active', 1, datetime('now', '-17 days'), datetime('now', '-17 days'), 1450, 112);

-- Insert Sample Orders
INSERT INTO orders (order_number, customer_id, total_amount, subtotal, tax, shipping, status, payment_status, payment_method, stripe_payment_intent_id, created_at, paid_at) VALUES
('ORD-2024-0001', 5, 329.98, 299.99, 24.00, 9.99, 'delivered', 'paid', 'stripe', 'pi_test_123456789', datetime('now', '-15 days'), datetime('now', '-15 days')),
('ORD-2024-0002', 6, 179.98, 159.99, 12.80, 9.99, 'shipped', 'paid', 'stripe', 'pi_test_234567890', datetime('now', '-10 days'), datetime('now', '-10 days')),
('ORD-2024-0003', 5, 659.97, 599.99, 48.00, 9.99, 'processing', 'paid', 'stripe', 'pi_test_345678901', datetime('now', '-5 days'), datetime('now', '-5 days'));

-- Insert Order Items
INSERT INTO order_items (order_id, product_id, supplier_id, quantity, unit_price, subtotal, supplier_commission, platform_fee) VALUES
-- Order 1
(1, 1, 1, 1, 299.99, 299.99, 269.99, 30.00),

-- Order 2
(2, 5, 2, 1, 159.99, 159.99, 143.99, 16.00),

-- Order 3
(3, 6, 2, 1, 599.99, 599.99, 539.99, 60.00);

-- Insert Sample Reviews
INSERT INTO reviews (product_id, user_id, order_id, rating, title, comment, verified_purchase, helpful_count, created_at) VALUES
(1, 5, 1, 5, 'Amazing Sound Quality!', 'These headphones are absolutely incredible. The noise cancellation works perfectly and the battery lasts all day.', 1, 15, datetime('now', '-12 days')),
(5, 6, 2, 5, 'Best Running Shoes Ever', 'Super comfortable and great support. Perfect for long distance running.', 1, 8, datetime('now', '-8 days')),
(1, 6, NULL, 4, 'Great Product', 'Love the sound quality, but wish they came in more colors.', 0, 5, datetime('now', '-6 days'));

-- Insert Sample Payments
INSERT INTO payments (payment_type, user_id, order_id, product_id, amount, stripe_payment_intent_id, status, description, created_at, completed_at) VALUES
-- Listing fees
('listing_fee', 2, NULL, 1, 25.00, 'pi_listing_001', 'succeeded', 'Product listing fee for Premium Wireless Headphones', datetime('now', '-25 days'), datetime('now', '-25 days')),
('listing_fee', 2, NULL, 2, 25.00, 'pi_listing_002', 'succeeded', 'Product listing fee for Smart Watch Pro', datetime('now', '-24 days'), datetime('now', '-24 days')),
('listing_fee', 3, NULL, 4, 25.00, 'pi_listing_003', 'succeeded', 'Product listing fee for Designer Leather Jacket', datetime('now', '-22 days'), datetime('now', '-22 days')),

-- Order payments
('order', 5, 1, NULL, 329.98, 'pi_test_123456789', 'succeeded', 'Order ORD-2024-0001', datetime('now', '-15 days'), datetime('now', '-15 days')),
('order', 6, 2, NULL, 179.98, 'pi_test_234567890', 'succeeded', 'Order ORD-2024-0002', datetime('now', '-10 days'), datetime('now', '-10 days')),
('order', 5, 3, NULL, 659.97, 'pi_test_345678901', 'succeeded', 'Order ORD-2024-0003', datetime('now', '-5 days'), datetime('now', '-5 days'));

-- Insert Activity Log
INSERT INTO activity_log (user_id, action_type, description, created_at) VALUES
(1, 'login', 'Owner logged in', datetime('now', '-1 hour')),
(2, 'product_created', 'Created product: Premium Wireless Headphones', datetime('now', '-25 days')),
(3, 'product_created', 'Created product: Designer Leather Jacket', datetime('now', '-22 days')),
(5, 'order_placed', 'Placed order ORD-2024-0001', datetime('now', '-15 days')),
(6, 'order_placed', 'Placed order ORD-2024-0002', datetime('now', '-10 days'));

-- Insert Sample Supplier Applications (some pending for demo)
INSERT INTO supplier_applications (full_name, email, company_name, business_type, phone, product_category, business_description, status, created_at) VALUES
('Emma Watson', 'emma@beautyworld.com', 'Beauty World LLC', 'Beauty & Cosmetics', '+1-555-0301', 'Beauty Products', 'Premium beauty and skincare products from top brands.', 'pending', datetime('now', '-2 days')),
('David Lee', 'david@sportsgear.com', 'Sports Gear Pro', 'Sports Equipment', '+1-555-0302', 'Sports & Outdoors', 'Professional sports equipment and outdoor gear.', 'pending', datetime('now', '-1 day')),
('Lisa Anderson', 'lisa@bookstore.com', 'The Book Haven', 'Books & Media', '+1-555-0303', 'Books', 'Curated collection of bestselling books and educational materials.', 'pending', datetime('now')),
('Tom Harris', 'tom@gadgets.com', 'Tech Gadgets Inc', 'Electronics', '+1-555-0304', 'Electronics', 'Latest tech gadgets and innovative electronic products.', 'approved', datetime('now', '-15 days')),
('Rachel Green', 'rachel@jewelry.com', 'Elegant Jewelry', 'Jewelry', '+1-555-0305', 'Accessories', 'Handcrafted jewelry with precious metals and gemstones.', 'rejected', datetime('now', '-20 days'));

-- Insert Notifications
INSERT INTO notifications (user_id, title, message, type, read, created_at) VALUES
(1, 'New Supplier Application', 'Emma Watson from Beauty World LLC has applied to become a supplier.', 'info', 0, datetime('now', '-2 days')),
(1, 'New Supplier Application', 'David Lee from Sports Gear Pro has applied to become a supplier.', 'info', 0, datetime('now', '-1 day')),
(2, 'Product Sale', 'Your product "Premium Wireless Headphones" has been sold!', 'success', 1, datetime('now', '-15 days')),
(3, 'Product Sale', 'Your product "Designer Leather Jacket" has been sold!', 'success', 1, datetime('now', '-10 days'));

-- Update user last_login timestamps
UPDATE users SET last_login = datetime('now') WHERE user_type = 'owner';
UPDATE users SET last_login = datetime('now', '-2 hours') WHERE user_type = 'supplier';
UPDATE users SET last_login = datetime('now', '-1 day') WHERE user_type = 'customer';
