import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { foodMenuApi } from '../services/api';
import {
  addToCart,
  selectCartItems,
  selectCartItemCount,
  selectCartSubtotal,
  toggleCart
} from '../store/cartSlice';
import { useNotification } from '../hooks/useNotification';

const CATEGORIES = ['All', 'Pizza', 'Biryani', 'Burger', 'Rolls', 'Chinese', 'Desserts', 'Beverages'];

export default function FoodOrderPage() {
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const cartCount = useSelector(selectCartItemCount);
  const cartSubtotal = useSelector(selectCartSubtotal);
  const { showToast } = useNotification();

  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadMenu() {
      setLoading(true);
      setError('');
      try {
        const data = await foodMenuApi.getMenu(selectedCategory === 'All' ? null : selectedCategory);
        if (isMounted) setMenu(data);
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load food menu.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadMenu();
    return () => { isMounted = false; };
  }, [selectedCategory]);

  const handleAddToCart = (item) => {
    dispatch(addToCart(item));
    showToast(`Added ${item.name} to shared cart!`, 'info');
  };

  const getItemQuantityInCart = (id) => {
    const found = cartItems.find(i => i.id === id);
    return found ? found.quantity : 0;
  };

  const filteredMenu = menu.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="food-order-page">
      {/* Header Banner */}
      <div className="order-page-header">
        <div>
          <span className="order-badge">Redux Toolkit Mini-Project</span>
          <h2 className="page-title">Shared Food Ordering</h2>
          <p className="page-subtitle">
            Order food together, calculate dynamic totals, and post the bill directly into your group expenses!
          </p>
        </div>

        {cartCount > 0 && (
          <button
            type="button"
            className="btn btn-primary btn-cart-top"
            onClick={() => dispatch(toggleCart())}
          >
            🛒 View Cart ({cartCount} items • ₹{cartSubtotal.toFixed(2)})
          </button>
        )}
      </div>

      {/* Category Pills & Search */}
      <div className="menu-filter-section">
        <div className="category-scroll-bar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-pill-btn ${selectedCategory === cat ? 'cat-pill-active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="search-input-wrapper">
          <input
            type="text"
            placeholder="🔍 Search dishes, snacks, beverages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input search-input"
          />
        </div>
      </div>

      {/* Food Menu Grid */}
      {loading ? (
        <div className="loading-box">
          <span className="spinner-border spinner-border-sm"></span> Loading student food menu...
        </div>
      ) : error ? (
        <div className="empty-state-card">
          <div className="empty-icon">⚠️</div>
          <h4>Unable to load menu</h4>
          <p>{error}</p>
        </div>
      ) : filteredMenu.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon">🍽️</div>
          <h4>No food items found</h4>
          <p>No dishes match your selected filter or search keyword.</p>
        </div>
      ) : (
        <div className="food-menu-grid">
          {filteredMenu.map((item) => {
            const qty = getItemQuantityInCart(item.id);

            return (
              <div key={item.id} className="food-item-card">
                <div className="food-card-img-wrapper">
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80'}
                    alt={item.name}
                    className="food-card-img"
                    loading="lazy"
                  />
                  <span className="food-card-category">{item.category}</span>
                </div>

                <div className="food-card-content">
                  <div className="food-card-header">
                    <h4 className="food-item-name">{item.name}</h4>
                    <span className="food-item-price">₹{Number(item.price).toFixed(2)}</span>
                  </div>
                  <p className="food-item-desc">{item.description}</p>

                  <div className="food-card-actions">
                    {qty > 0 && (
                      <span className="in-cart-indicator">
                        {qty} in cart
                      </span>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${qty > 0 ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => handleAddToCart(item)}
                    >
                      {qty > 0 ? '+ Add More' : '+ Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Cart Bar on Mobile/Desktop */}
      {cartCount > 0 && (
        <div className="sticky-cart-bar">
          <div className="sticky-cart-inner">
            <div className="sticky-cart-info">
              <span className="sticky-cart-badge">{cartCount}</span>
              <div className="sticky-cart-pricing">
                <span className="sticky-cart-total">₹{cartSubtotal.toFixed(2)}</span>
                <span className="sticky-cart-hint">Click to split with group</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => dispatch(toggleCart())}
            >
              Review & Split ➔
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
