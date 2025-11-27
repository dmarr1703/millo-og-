// Millo E-commerce Main Application Logic

// Global State
let currentUser = null;
let cartItems = [];
let products = [];

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 Millo E-commerce initializing...');
  
  // Check authentication
  currentUser = api.getUser();
  
  if (currentUser) {
    showUserInterface();
    await loadCart();
  } else {
    showGuestInterface();
  }
  
  // Load products
  await loadProducts();
  
  // Check API health
  try {
    const health = await api.checkHealth();
    console.log('✓ API Status:', health.status);
  } catch (error) {
    console.error('⚠ API connection failed:', error);
    showNotification('Warning: Backend API not connected. Some features may not work.', 'warning');
  }
});

// ==================== UI STATE MANAGEMENT ====================

function showUserInterface() {
  document.getElementById('not-logged-in').classList.add('hidden');
  document.getElementById('user-info').classList.remove('hidden');
  
  document.getElementById('user-name').textContent = `Welcome, ${currentUser.fullName}!`;
  document.getElementById('user-role').textContent = currentUser.userType.toUpperCase();
  
  // Show appropriate dashboard
  if (currentUser.userType === 'supplier') {
    // Enable supplier features
  } else if (currentUser.userType === 'owner') {
    // Enable owner features
  }
}

function showGuestInterface() {
  document.getElementById('not-logged-in').classList.remove('hidden');
  document.getElementById('user-info').classList.add('hidden');
}

function showSection(sectionId) {
  // Hide all sections
  document.querySelectorAll('main > section').forEach(section => {
    section.classList.add('hidden');
  });
  
  // Show requested section
  const section = document.getElementById(sectionId);
  if (section) {
    section.classList.remove('hidden');
  }
}

// ==================== PRODUCT MANAGEMENT ====================

async function loadProducts() {
  try {
    const response = await api.getProducts();
    products = response.products || [];
    displayProducts(products);
  } catch (error) {
    console.error('Failed to load products:', error);
    showNotification('Failed to load products. Using sample data.', 'warning');
    displaySampleProducts();
  }
}

function displayProducts(productsToDisplay) {
  const container = document.getElementById('products-container');
  
  if (!productsToDisplay || productsToDisplay.length === 0) {
    container.innerHTML = '<p class="text-center text-gray-400 col-span-full">No products available</p>';
    return;
  }
  
  container.innerHTML = productsToDisplay.map(product => `
    <div class="card p-6">
      <img src="${product.image_url || 'https://via.placeholder.com/300x200'}" 
           alt="${product.name}" 
           class="w-full h-48 object-cover rounded-lg mb-4"
           onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
      <h3 class="text-xl font-semibold mb-2">${product.name}</h3>
      <p class="text-gray-300 mb-4 line-clamp-2">${product.description || 'No description available'}</p>
      <div class="flex justify-between items-center mb-4">
        <span class="text-2xl font-bold text-yellow-400">$${parseFloat(product.price).toFixed(2)}</span>
        <span class="text-sm text-gray-400">${product.stock_quantity || 0} in stock</span>
      </div>
      <button class="btn w-full" onclick="addProductToCart(${product.id}, '${product.name}', ${product.price})">
        <i class="fas fa-shopping-cart mr-2"></i>Add to Cart
      </button>
    </div>
  `).join('');
}

function displaySampleProducts() {
  // Fallback sample products if API fails
  const sampleProducts = [
    {
      id: 1,
      name: 'Premium Headphones',
      description: 'High-quality wireless headphones with noise cancellation',
      price: 299.99,
      image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300',
      stock_quantity: 50
    },
    {
      id: 2,
      name: 'Smart Watch',
      description: 'Advanced fitness tracking and notifications',
      price: 399.99,
      image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300',
      stock_quantity: 35
    },
    {
      id: 3,
      name: 'Designer Jacket',
      description: 'Premium Italian leather jacket',
      price: 599.99,
      image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=300',
      stock_quantity: 25
    }
  ];
  
  displayProducts(sampleProducts);
}

// ==================== CART MANAGEMENT ====================

async function loadCart() {
  if (!api.isAuthenticated()) {
    // Load from localStorage for guests
    const savedCart = localStorage.getItem(CONFIG.STORAGE_KEYS.CART_DATA);
    cartItems = savedCart ? JSON.parse(savedCart) : [];
  } else {
    try {
      const response = await api.getCart();
      cartItems = response.cartItems || [];
    } catch (error) {
      console.error('Failed to load cart:', error);
      cartItems = [];
    }
  }
  
  updateCartUI();
}

async function addProductToCart(productId, productName, productPrice) {
  if (!api.isAuthenticated()) {
    showNotification('Please login to add items to cart', 'warning');
    showLoginModal();
    return;
  }
  
  try {
    await api.addToCart(productId, 1);
    showNotification(`${productName} added to cart!`, 'success');
    await loadCart();
  } catch (error) {
    console.error('Failed to add to cart:', error);
    showNotification('Failed to add item to cart', 'error');
  }
}

async function removeFromCart(productId) {
  if (!api.isAuthenticated()) {
    return;
  }
  
  try {
    await api.removeFromCart(productId);
    showNotification('Item removed from cart', 'success');
    await loadCart();
  } catch (error) {
    console.error('Failed to remove from cart:', error);
    showNotification('Failed to remove item', 'error');
  }
}

function updateCartUI() {
  const cartCount = document.getElementById('cart-count');
  const cartItemsContainer = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn');
  
  // Update cart count
  const totalItems = cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
  cartCount.textContent = totalItems;
  
  // Update cart display
  if (cartItems.length === 0) {
    cartItemsContainer.innerHTML = '<p class="text-center text-gray-400 py-8">Your cart is empty</p>';
    cartTotal.textContent = '$0.00';
    checkoutBtn.disabled = true;
    return;
  }
  
  // Calculate total
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
  const shipping = CONFIG.SHIPPING_FEE;
  const tax = subtotal * CONFIG.TAX_RATE;
  const total = subtotal + shipping + tax;
  
  // Display cart items
  cartItemsContainer.innerHTML = cartItems.map(item => `
    <div class="flex items-center justify-between p-4 border-b border-gray-600">
      <div class="flex items-center flex-1">
        <img src="${item.image_url || 'https://via.placeholder.com/80'}" 
             alt="${item.name}" 
             class="w-20 h-20 object-cover rounded-lg mr-4">
        <div>
          <h4 class="font-semibold">${item.name}</h4>
          <p class="text-sm text-gray-400">Quantity: ${item.quantity || 1}</p>
          <p class="text-yellow-400 font-bold">$${(item.price * (item.quantity || 1)).toFixed(2)}</p>
        </div>
      </div>
      <button class="btn-danger btn-compact" onclick="removeFromCart(${item.product_id})">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `).join('');
  
  cartItemsContainer.innerHTML += `
    <div class="mt-6 space-y-2 text-lg">
      <div class="flex justify-between">
        <span>Subtotal:</span>
        <span>$${subtotal.toFixed(2)}</span>
      </div>
      <div class="flex justify-between">
        <span>Shipping:</span>
        <span>$${shipping.toFixed(2)}</span>
      </div>
      <div class="flex justify-between">
        <span>Tax (${(CONFIG.TAX_RATE * 100).toFixed(0)}%):</span>
        <span>$${tax.toFixed(2)}</span>
      </div>
    </div>
  `;
  
  cartTotal.textContent = `$${total.toFixed(2)}`;
  checkoutBtn.disabled = false;
}

// ==================== CHECKOUT & PAYMENT ====================

async function proceedToCheckout() {
  if (!api.isAuthenticated()) {
    showNotification('Please login to checkout', 'warning');
    showLoginModal();
    return;
  }
  
  if (cartItems.length === 0) {
    showNotification('Your cart is empty', 'warning');
    return;
  }
  
  try {
    showNotification('Creating checkout session...', 'info');
    
    const response = await api.createCheckoutSession(cartItems);
    
    if (response.sessionId && response.url) {
      // Redirect to Stripe Checkout
      window.location.href = response.url;
    } else {
      throw new Error('Invalid checkout session response');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    showNotification('Failed to create checkout session. Please try again.', 'error');
  }
}

// ==================== AUTHENTICATION ====================

function showLoginModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.add('show');
  }
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('show');
  }
}

async function handleLogin(event) {
  event.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  try {
    const response = await api.login(email, password);
    
    if (response.success) {
      currentUser = response.user;
      showNotification(`Welcome back, ${currentUser.fullName}!`, 'success');
      showUserInterface();
      closeAuthModal();
      await loadCart();
    }
  } catch (error) {
    showNotification(error.message || 'Login failed', 'error');
  }
}

async function handleRegister(event) {
  event.preventDefault();
  
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;
  const fullName = document.getElementById('register-name').value;
  const userType = document.querySelector('input[name="userType"]:checked')?.value || 'customer';
  
  try {
    const response = await api.register({
      email,
      password,
      fullName,
      userType
    });
    
    if (response.success) {
      currentUser = response.user;
      showNotification(`Account created successfully! Welcome, ${currentUser.fullName}!`, 'success');
      showUserInterface();
      closeAuthModal();
    }
  } catch (error) {
    showNotification(error.message || 'Registration failed', 'error');
  }
}

function logout() {
  api.logout();
  currentUser = null;
  cartItems = [];
  showGuestInterface();
  updateCartUI();
  showSection('marketplace');
  showNotification('Logged out successfully', 'success');
}

// ==================== SUPPLIER APPLICATION ====================

async function showSupplierApplication() {
  showSection('supplier-application');
  // Implementation from original HTML
}

async function submitSupplierApplication(event) {
  event.preventDefault();
  
  const formData = {
    fullName: document.getElementById('supplier-name').value,
    email: document.getElementById('supplier-email').value,
    companyName: document.getElementById('company-name').value,
    businessType: document.getElementById('business-type').value,
    phone: document.getElementById('supplier-phone').value,
    productCategory: document.getElementById('product-category').value,
    businessDescription: document.getElementById('business-description').value
  };
  
  try {
    const response = await api.submitSupplierApplication(formData);
    
    if (response.success) {
      showNotification('Application submitted successfully! We will review it shortly.', 'success');
      // Reset form and redirect
      event.target.reset();
      showSection('marketplace');
    }
  } catch (error) {
    showNotification(error.message || 'Failed to submit application', 'error');
  }
}

// ==================== NOTIFICATIONS ====================

function showNotification(message, type = 'info') {
  const container = document.getElementById('notification-container');
  
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  
  const icon = {
    success: 'fa-check-circle',
    error: 'fa-exclamation-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
  }[type] || 'fa-info-circle';
  
  notification.innerHTML = `
    <i class="fas ${icon} mr-2"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(notification);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

// ==================== UTILITY FUNCTIONS ====================

function formatPrice(price) {
  return `${CONFIG.CURRENCY_SYMBOL}${parseFloat(price).toFixed(2)}`;
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// Make functions globally accessible
window.showSection = showSection;
window.showLoginModal = showLoginModal;
window.closeAuthModal = closeAuthModal;
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.logout = logout;
window.addProductToCart = addProductToCart;
window.removeFromCart = removeFromCart;
window.proceedToCheckout = proceedToCheckout;
window.showSupplierApplication = showSupplierApplication;
window.submitSupplierApplication = submitSupplierApplication;
