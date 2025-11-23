// API Base URL
// Mac IP: 192.168.31.10
// For iOS Simulator/Android Emulator: use "http://localhost:3000"
// For physical device: use "http://192.168.31.10:3000"
// Change this value based on where you're testing:
const BASE_URL = "http://192.168.31.10:3000";  // Physical device
// const BASE_URL = "http://localhost:3000";  // Simulator/Emulator (uncomment to use)

// Types
export type UserRole = "CUSTOMER" | "SHOPKEEPER";

export interface AuthUser {
  id: number;
  phone: string;
  role: UserRole;
  createdAt?: string;
}

export interface RequestOtpResponse {
  otp: string;
}

export interface VerifyOtpResponse {
  token: string;
  user: AuthUser;
}

export interface ApiError {
  message: string;
  status?: number;
}

// Shop and Product Types
export interface Shop {
  id: number;
  name: string;
  category: string;
  distanceKm?: number | null;
  address?: string | null;
  city?: string | null;
  pincode?: string | null;
  ownerId?: number | null;
  products?: Product[];
}

export interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  inStock: number;
  imageUrl?: string | null;
  shopId: number;
}

// API Response Types
export interface GetShopsResponse {
  shops: Shop[];
}

export interface GetShopResponse {
  shop: Shop | null;
}

export interface GetProductsResponse {
  products: Product[];
}

// Generic API request helper
interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: any; // Allow any type for body, we'll stringify objects
}

async function api<T>(path: string, options?: ApiOptions): Promise<T> {
  const url = `${BASE_URL}${path}`;
  
  // Log the request for debugging (only in development)
  if (__DEV__) {
    console.log(`[API] ${options?.method || 'GET'} ${url}`);
    if (options?.body) {
      console.log('[API] Body:', options.body);
    }
  }
  
  const config: RequestInit = {
    method: options?.method || 'GET',
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  };

  // Add body as JSON if provided (and not already a string/FormData)
  if (options?.body !== undefined) {
    if (typeof options.body === "object" && !(options.body instanceof FormData) && !(options.body instanceof Blob)) {
      config.body = JSON.stringify(options.body);
    } else {
      config.body = options.body as BodyInit;
    }
  }
  
  // Copy other options
  if (options?.signal) config.signal = options.signal;
  if (options?.cache) config.cache = options.cache;
  if (options?.credentials) config.credentials = options.credentials;

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: `HTTP ${response.status}: ${response.statusText}`,
      }));
      
      const error: ApiError = {
        message: errorData.message || `Request failed with status ${response.status}`,
        status: response.status,
      };
      
      throw error;
    }

    const data = await response.json();
    return data as T;
  } catch (error) {
    if (error && typeof error === "object" && "message" in error) {
      throw error;
    }
    
    // Provide more helpful error messages
    const errorMessage = error instanceof Error 
      ? error.message 
      : "Network request failed";
    
    // Check if it's a network error (backend not running)
    if (errorMessage.includes("Network request failed") || errorMessage.includes("Failed to fetch")) {
      if (__DEV__) {
        console.error(`[API Error] Cannot connect to ${BASE_URL}`);
        console.error('[API Error] Make sure:');
        console.error('  1. Backend server is running (cd backend && npm run dev)');
        console.error('  2. Both devices are on the same WiFi network');
        console.error('  3. Mac firewall allows connections on port 3000');
        console.error('  4. For iOS: Check App Transport Security settings');
      }
      throw {
        message: `Cannot connect to backend at ${BASE_URL}.\n\nMake sure:\n1. Backend is running (cd backend && npm run dev)\n2. Both devices on same WiFi\n3. Check firewall settings`,
        status: 0,
      } as ApiError;
    }
    
    throw {
      message: errorMessage,
    } as ApiError;
  }
}

// Auth API functions

/**
 * Request OTP for phone number
 * @param phone - Phone number (10 digits)
 * @returns OTP response (will be "123456" in dev)
 */
export async function requestOtp(phone: string): Promise<RequestOtpResponse> {
  return api<RequestOtpResponse>("/auth/request-otp", {
    method: "POST",
    body: { phone },
  });
}

/**
 * Verify OTP and get authentication token
 * @param phone - Phone number
 * @param role - User role (CUSTOMER or SHOPKEEPER)
 * @param otp - OTP code (use "123456" for dev)
 * @returns Authentication token and user data
 */
export async function verifyOtp(
  phone: string,
  role: UserRole,
  otp: string
): Promise<VerifyOtpResponse> {
  return api<VerifyOtpResponse>("/auth/verify-otp", {
    method: "POST",
    body: { phone, role, otp },
  });
}

// Shop API functions

/**
 * Get all shops
 * @returns List of all shops
 */
export async function getShops(): Promise<Shop[]> {
  const response = await api<GetShopsResponse>("/shops", {
    method: "GET",
  });
  return response.shops;
}

/**
 * Get shop details by ID
 * @param id - Shop ID
 * @returns Shop details with products
 */
export async function getShop(id: number): Promise<Shop | null> {
  const response = await api<GetShopResponse>(`/shops/${id}`, {
    method: "GET",
  });
  return response.shop;
}

/**
 * Get shop by ID (alias for getShop)
 * @param shopId - Shop ID
 * @returns Shop details with products
 */
export async function getShopById(shopId: number): Promise<Shop | null> {
  return getShop(shopId);
}

/**
 * Get shopkeeper's shop by phone number
 * Note: This is a temporary solution. In production, backend should provide
 * an endpoint like GET /shops/owner?phone=xxxx to get shopkeeper's shop directly.
 * @param phone - Shopkeeper's phone number
 * @returns Shop owned by the shopkeeper, or null if not found
 */
export async function getShopkeeperShop(phone: string): Promise<Shop | null> {
  try {
    // Fetch all shops and return the first one
    // TODO: Backend should provide GET /shops/owner?phone=xxxx endpoint
    // For now, we assume shopkeeper has at least one shop
    const shops = await getShops();
    if (shops.length === 0) {
      return null;
    }
    // Return first shop (in production, filter by ownerId from user lookup)
    // This is a limitation - we need backend endpoint to properly match owner
    return shops[0];
  } catch (error) {
    console.error('getShopkeeperShop error:', error);
    return null;
  }
}

// Product API functions

/**
 * Get products by shop ID
 * @param shopId - Shop ID
 * @returns List of products for the shop
 */
export async function getProducts(shopId: number): Promise<Product[]> {
  const response = await api<GetProductsResponse>(`/api/products/shop/${shopId}`, {
    method: "GET",
  });
  return response.products;
}

/**
 * Get products by shop ID (alias for getProducts)
 * @param shopId - Shop ID
 * @returns List of products for the shop
 */
export async function getProductsByShopId(shopId: number): Promise<Product[]> {
  return getProducts(shopId);
}

// Product Management API Types
export interface CreateProductPayload {
  shopId: number;
  name: string;
  description?: string;
  price: number;
  inStock: number;
  imageUrl?: string;
}

export interface UpdateProductPayload {
  name?: string;
  description?: string;
  price?: number;
  inStock?: number;
  imageUrl?: string;
}

export interface CreateProductResponse {
  product: Product;
}

export interface UpdateProductResponse {
  product: Product;
}

export interface DeleteProductResponse {
  message: string;
}

export interface UpdateStockResponse {
  product: Product;
}

// Product Management API functions

/**
 * Create a new product
 * @param payload Product data (shopId, name, description, price, inStock, imageUrl)
 * @returns Created product
 */
export async function createProduct(payload: CreateProductPayload): Promise<CreateProductResponse> {
  return api<CreateProductResponse>(`/api/products`, {
    method: 'POST',
    body: payload,
  });
}

/**
 * Update an existing product
 * @param productId Product ID
 * @param payload Partial product data to update
 * @returns Updated product
 */
export async function updateProduct(
  productId: number,
  payload: UpdateProductPayload
): Promise<UpdateProductResponse> {
  return api<UpdateProductResponse>(`/api/products/${productId}`, {
    method: 'PUT',
    body: payload,
  });
}

/**
 * Update product stock
 * @param productId Product ID
 * @param inStock New stock quantity
 * @returns Updated product
 */
export async function updateProductStock(
  productId: number,
  inStock: number
): Promise<UpdateStockResponse> {
  return api<UpdateStockResponse>(`/api/products/${productId}/stock`, {
    method: 'PATCH',
    body: { inStock },
  });
}

/**
 * Delete a product
 * @param productId Product ID
 * @returns Success message
 */
export async function deleteProduct(productId: number): Promise<DeleteProductResponse> {
  return api<DeleteProductResponse>(`/api/products/${productId}`, {
    method: 'DELETE',
  });
}

// Cart API functions

// Cart Types
export interface CartItem {
  id: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    price: number;
    description?: string | null;
    shopId: number; // Include shopId from backend
  } | null;
}

export interface GetCartResponse {
  items: CartItem[];
  total: number;
}

// Cart API functions

/**
 * Get cart items for a user by phone number.
 * @param phone The user's phone number.
 * @returns A promise that resolves to an object containing cart items and total.
 */
export async function getCart(phone: string): Promise<GetCartResponse> {
  return api<GetCartResponse>(`/api/cart?phone=${encodeURIComponent(phone)}`, {
    method: 'GET',
  });
}

/**
 * Add a product to the user's cart.
 * @param phone The user's phone number.
 * @param productId The ID of the product to add.
 * @param quantity The quantity to add (defaults to 1).
 * @returns A promise that resolves to the added/updated cart item.
 */
export async function addToCartApi(phone: string, productId: number, quantity: number = 1): Promise<any> {
  return api<any>(`/api/cart/add`, {
    method: 'POST',
    body: { phone, productId, quantity },
  });
}

/**
 * Update the quantity of a product in the user's cart.
 * @param phone The user's phone number.
 * @param productId The ID of the product to update.
 * @param quantity The new quantity for the product.
 * @returns A promise that resolves to the updated cart item or a success message.
 */
export async function updateCartItemApi(phone: string, productId: number, quantity: number): Promise<any> {
  return api<any>(`/api/cart/update`, {
    method: 'POST',
    body: { phone, productId, quantity },
  });
}

/**
 * Remove a product from the user's cart.
 * @param phone The user's phone number.
 * @param productId The ID of the product to remove.
 * @returns A promise that resolves to a success message.
 */
export async function removeCartItemApi(phone: string, productId: number): Promise<any> {
  // Backend removes item when quantity is 0
  return api<any>(`/api/cart/update`, {
    method: 'POST',
    body: { phone, productId, quantity: 0 },
  });
}

/**
 * Clear all items from the user's cart.
 * @param phone The user's phone number.
 * @returns A promise that resolves to a success message.
 */
export async function clearCartApi(phone: string): Promise<any> {
  return api<any>(`/api/cart/clear`, {
    method: 'POST',
    body: { phone },
  });
}

// Order Types
export interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product: {
    id: number;
    name: string;
    price: number;
    description?: string | null;
  };
}

export interface Order {
  id: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  shop: {
    id: number;
    name: string;
    category: string;
  };
  items: OrderItem[];
  address?: {
    id: number;
    label: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
  } | null;
}

export interface CreateOrderResponse {
  success: boolean;
  order: Order;
  message: string;
}

export interface GetOrdersResponse {
  orders: Order[];
}

// Order API functions

/**
 * Get orders for a user by phone number.
 * @param phone The user's phone number.
 * @returns A promise that resolves to a list of orders.
 */
export async function getOrdersByPhone(phone: string): Promise<Order[]> {
  const response = await api<GetOrdersResponse>(`/orders/phone?phone=${encodeURIComponent(phone)}`, {
    method: 'GET',
  });
  return response.orders;
}

/**
 * Create a new order from cart items (checkout).
 * @param phone The user's phone number.
 * @param shopId The ID of the shop to order from.
 * @param addressId Optional address ID for delivery.
 * @returns A promise that resolves to the created order.
 */
export async function createOrderApi(
  phone: string,
  shopId: number,
  addressId?: number
): Promise<CreateOrderResponse> {
  return api<CreateOrderResponse>(`/orders/create`, {
    method: 'POST',
    body: { phone, shopId, addressId: addressId || undefined },
  });
}

// Shopkeeper Order Types
export interface ShopOrderItem {
  quantity: number;
  product: {
    name: string;
    price: number;
  } | null;
}

export interface ShopOrder {
  id: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  shop: {
    name: string;
  } | null;
  items: ShopOrderItem[];
  user?: {
    id: number;
    phone: string;
  } | null;
}

export interface GetShopOrdersResponse {
  orders: ShopOrder[];
}

/**
 * Get orders for a shopkeeper by phone number.
 * @param phone The shopkeeper's phone number.
 * @returns A promise that resolves to a list of shop orders.
 */
export async function getShopOrders(phone: string): Promise<ShopOrder[]> {
  const response = await api<GetShopOrdersResponse>(
    `/orders/shop?phone=${encodeURIComponent(phone)}`,
    {
      method: 'GET',
    }
  );
  return response.orders;
}

/**
 * Update order status (shopkeeper only).
 * @param phone The shopkeeper's phone number.
 * @param orderId The ID of the order to update.
 * @param status The new status (CONFIRMED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED).
 * @returns A promise that resolves to the updated order.
 */
export async function updateOrderStatusApi(
  phone: string,
  orderId: number,
  status: string
): Promise<any> {
  return api<any>(`/orders/update-status`, {
    method: 'POST',
    body: { phone, orderId, status },
  });
}

// Address Types
export interface Address {
  id: number;
  label: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface GetAddressesResponse {
  addresses: Address[];
}

export interface CreateAddressResponse {
  success: boolean;
  address: Address;
}

export interface UpdateAddressResponse {
  success: boolean;
  address: Address;
}

export interface DeleteAddressResponse {
  success: boolean;
  message: string;
}

// Address API functions

/**
 * Get addresses for a user by phone number.
 * @param phone The user's phone number.
 * @returns A promise that resolves to a list of addresses.
 */
export async function getAddresses(phone: string): Promise<Address[]> {
  const response = await api<GetAddressesResponse>(
    `/addresses/phone?phone=${encodeURIComponent(phone)}`,
    {
      method: 'GET',
    }
  );
  return response.addresses || [];
}

/**
 * Create a new address.
 * @param phone The user's phone number.
 * @param payload Address data (label, line1, line2, city, state, pincode, isDefault).
 * @returns A promise that resolves to the created address.
 */
export async function createAddress(
  phone: string,
  payload: Omit<Address, 'id'> & { isDefault?: boolean }
): Promise<CreateAddressResponse> {
  return api<CreateAddressResponse>(`/addresses/create`, {
    method: 'POST',
    body: { phone, ...payload },
  });
}

/**
 * Update an existing address.
 * @param phone The user's phone number.
 * @param id The address ID.
 * @param payload Partial address data to update.
 * @returns A promise that resolves to the updated address.
 */
export async function updateAddress(
  phone: string,
  id: number,
  payload: Partial<Address>
): Promise<UpdateAddressResponse> {
  return api<UpdateAddressResponse>(`/addresses/update`, {
    method: 'PUT',
    body: { phone, id, ...payload },
  });
}

/**
 * Delete an address.
 * @param phone The user's phone number.
 * @param id The address ID.
 * @returns A promise that resolves to a success message.
 */
export async function deleteAddress(
  phone: string,
  id: number
): Promise<DeleteAddressResponse> {
  return api<DeleteAddressResponse>(`/addresses/delete`, {
    method: 'DELETE',
    body: { phone, id },
  });
}

