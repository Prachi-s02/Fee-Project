import { createSlice } from '@reduxjs/toolkit';

// Load initial cart from localStorage if present
const loadSavedCart = () => {
  try {
    const saved = localStorage.getItem('splitbite_cart');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const initialState = {
  items: loadSavedCart(),
  splitGroupId: null,
  isCartOpen: false
};

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const food = action.payload;
      const existing = state.items.find(item => item.id === food.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({
          id: food.id,
          name: food.name,
          price: Number(food.price),
          category: food.category,
          image: food.image,
          quantity: 1
        });
      }
      try {
        localStorage.setItem('splitbite_cart', JSON.stringify(state.items));
      } catch (err) {
        console.error('Failed to save cart to localStorage:', err);
      }
    },

    removeFromCart: (state, action) => {
      const id = action.payload;
      state.items = state.items.filter(item => item.id !== id);
      try {
        localStorage.setItem('splitbite_cart', JSON.stringify(state.items));
      } catch (err) {
        console.error('Failed to save cart to localStorage:', err);
      }
    },

    increaseQuantity: (state, action) => {
      const id = action.payload;
      const item = state.items.find(item => item.id === id);
      if (item) {
        item.quantity += 1;
        try {
          localStorage.setItem('splitbite_cart', JSON.stringify(state.items));
        } catch (err) {
          console.error('Failed to save cart to localStorage:', err);
        }
      }
    },

    decreaseQuantity: (state, action) => {
      const id = action.payload;
      const item = state.items.find(item => item.id === id);
      if (item) {
        if (item.quantity > 1) {
          item.quantity -= 1;
        } else {
          state.items = state.items.filter(i => i.id !== id);
        }
        try {
          localStorage.setItem('splitbite_cart', JSON.stringify(state.items));
        } catch (err) {
          console.error('Failed to save cart to localStorage:', err);
        }
      }
    },

    clearCart: (state) => {
      state.items = [];
      state.splitGroupId = null;
      try {
        localStorage.removeItem('splitbite_cart');
      } catch (err) {
        console.error('Failed to clear cart in localStorage:', err);
      }
    },

    setSplitGroupId: (state, action) => {
      state.splitGroupId = action.payload ? Number(action.payload) : null;
    },

    toggleCart: (state) => {
      state.isCartOpen = !state.isCartOpen;
    },

    setCartOpen: (state, action) => {
      state.isCartOpen = !!action.payload;
    }
  }
});

// Selectors
export const selectCartItems = (state) => state.cart.items;
export const selectCartItemCount = (state) =>
  state.cart.items.reduce((total, item) => total + item.quantity, 0);
export const selectCartSubtotal = (state) =>
  state.cart.items.reduce((total, item) => total + item.price * item.quantity, 0);
export const selectSplitGroupId = (state) => state.cart.splitGroupId;
export const selectIsCartOpen = (state) => state.cart.isCartOpen;

export const {
  addToCart,
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  clearCart,
  setSplitGroupId,
  toggleCart,
  setCartOpen
} = cartSlice.actions;

export default cartSlice.reducer;
