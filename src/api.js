// SplitBite - Reusable API Service Layer
// Handles async requests, JSON parsing, error normalization, and server communication

const API_BASE = '/api';

/**
 * Core fetch helper that parses JSON responses and normalizes error handling
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  let currentUserId = null;
  try {
    const savedUser = localStorage.getItem('splitbite_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      if (parsed && parsed.id) {
        currentUserId = parsed.id;
      }
    }
  } catch (e) {}

  const headers = {
    'Content-Type': 'application/json',
    ...(currentUserId ? { 'x-user-id': String(currentUserId) } : {}),
    ...(options.headers || {})
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage = data.error || data.message || `Request failed with status ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (!error.status) {
      error.message = 'Unable to connect to the SplitBite server. Please ensure the backend is running.';
    }
    throw error;
  }
}

// ==========================================
// AUTHENTICATION APIS
// ==========================================
export const authApi = {
  login: (email, password) =>
    request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  signup: (name, email, password) =>
    request('/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    }),

  getProfileStats: (userId) =>
    request(`/users/${userId}/stats`),

  updateProfile: (userId, data) =>
    request(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
};

// ==========================================
// GROUPS APIS
// ==========================================
export const groupsApi = {
  getAll: () => request('/groups'),

  getUserGroups: (userId) => request(`/users/${userId}/groups`),

  getById: (groupId) => request(`/groups/${groupId}`),

  create: (groupData) =>
    request('/groups', {
      method: 'POST',
      body: JSON.stringify(groupData)
    }),

  join: (groupId, user_id) =>
    request(`/groups/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify({ user_id })
    }),

  getMembers: (groupId) => request(`/groups/${groupId}/members`),

  getExpenses: (groupId) => request(`/groups/${groupId}/expenses`),

  addExpense: (data) =>
    request('/expenses', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateExpensePayment: (expenseId, data) =>
    request(`/expenses/${expenseId}/payment`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
};

// ==========================================
// FOOD SHARING & WASTE REDUCTION APIS
// ==========================================
export const foodSharingApi = {
  getListings: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.category && filters.category !== 'All') params.append('category', filters.category);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/food-listings${query}`);
  },

  createListing: (data) =>
    request('/food-listings', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  claimListing: (listingId, data) =>
    request(`/food-listings/${listingId}/claim`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  getMyRequests: (userId) =>
    request(`/food-requests/my/${userId}`),

  cancelRequest: (requestId, user_id) =>
    request(`/food-requests/${requestId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ user_id })
    }),

  completeListing: (listingId, user_id) =>
    request(`/food-listings/${listingId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ user_id })
    })
};

// ==========================================
// FOOD ORDERING / MENU APIS
// ==========================================
export const foodMenuApi = {
  getMenu: (category) => {
    const query = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request(`/food-menu${query}`);
  }
};

// ==========================================
// GROUP REAL-TIME CHAT APIS
// ==========================================
export const chatApi = {
  getMessages: (groupId) => request(`/groups/${groupId}/messages`),

  sendMessage: (groupId, message) =>
    request(`/groups/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message })
    })
};
