// Millo E-commerce API Client
class MilloAPI {
  constructor() {
    this.baseURL = CONFIG.API_BASE_URL;
    this.token = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
  }

  // Get authorization headers
  getHeaders(includeAuth = true) {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (includeAuth && this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    return headers;
  }

  // Generic fetch wrapper
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers: this.getHeaders(options.auth !== false)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // ==================== AUTH ====================
  
  async register(userData) {
    const response = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
      auth: false
    });
    
    if (response.token) {
      this.setAuth(response.token, response.user);
    }
    
    return response;
  }

  async login(email, password) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      auth: false
    });
    
    if (response.token) {
      this.setAuth(response.token, response.user);
    }
    
    return response;
  }

  setAuth(token, user) {
    this.token = token;
    localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, token);
    localStorage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
  }

  logout() {
    this.token = null;
    localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.USER_DATA);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.CART_DATA);
  }

  getUser() {
    const userData = localStorage.getItem(CONFIG.STORAGE_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  }

  isAuthenticated() {
    return !!this.token;
  }

  // ==================== PRODUCTS ====================
  
  async getProducts() {
    return await this.request('/products', { auth: false });
  }

  async getProduct(id) {
    return await this.request(`/products/${id}`, { auth: false });
  }

  async createProduct(productData) {
    return await this.request('/products', {
      method: 'POST',
      body: JSON.stringify(productData)
    });
  }

  // ==================== CART ====================
  
  async getCart() {
    return await this.request('/cart');
  }

  async addToCart(productId, quantity = 1) {
    return await this.request('/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity })
    });
  }

  async removeFromCart(productId) {
    return await this.request(`/cart/${productId}`, {
      method: 'DELETE'
    });
  }

  // ==================== CHECKOUT ====================
  
  async createCheckoutSession(cartItems) {
    return await this.request('/checkout/create-session', {
      method: 'POST',
      body: JSON.stringify({ cartItems })
    });
  }

  // ==================== PAYMENTS ====================
  
  async createListingFeePayment(productId) {
    return await this.request('/payments/listing-fee', {
      method: 'POST',
      body: JSON.stringify({ productId })
    });
  }

  // ==================== ORDERS ====================
  
  async getOrders() {
    return await this.request('/orders');
  }

  async getOrder(id) {
    return await this.request(`/orders/${id}`);
  }

  // ==================== SUPPLIER ====================
  
  async submitSupplierApplication(applicationData) {
    return await this.request('/supplier/apply', {
      method: 'POST',
      body: JSON.stringify(applicationData),
      auth: false
    });
  }

  async getSupplierApplications() {
    return await this.request('/owner/applications');
  }

  // ==================== HEALTH ====================
  
  async checkHealth() {
    return await this.request('/health', { auth: false });
  }
}

// Create global API instance
const api = new MilloAPI();
