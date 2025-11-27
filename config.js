// Millo E-commerce Configuration
const CONFIG = {
  // API Configuration
  API_BASE_URL: 'http://localhost:3000/api',
  
  // Stripe Configuration
  STRIPE_PUBLISHABLE_KEY: 'pk_live_51Ndm3QRwc1RkBb2PSIWPn92BbDYkt33NLCly9ZDbrgtlyy57gzC8Q3K0ttC4D95MQOQA95fPPA03D9qGIXpGGkzH00Ih1IrhdK',
  
  // Application Settings
  APP_NAME: 'Millo',
  LISTING_FEE: 25.00,
  TAX_RATE: 0.08,
  SHIPPING_FEE: 9.99,
  
  // Currency
  CURRENCY: 'USD',
  CURRENCY_SYMBOL: '$',
  
  // Local Storage Keys
  STORAGE_KEYS: {
    AUTH_TOKEN: 'millo_auth_token',
    USER_DATA: 'millo_user_data',
    CART_DATA: 'millo_cart_data'
  }
};

// Initialize Stripe
const stripe = Stripe(CONFIG.STRIPE_PUBLISHABLE_KEY);
