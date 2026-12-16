import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  selectCartItems,
  selectCartSubtotal,
  selectCartItemCount,
  selectSplitGroupId,
  selectIsCartOpen,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  clearCart,
  setSplitGroupId,
  setCartOpen
} from '../../store/cartSlice';
import { useGroups } from '../../hooks/useGroups';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { groupsApi } from '../../services/api';
import LoadingButton from '../common/LoadingButton';

export default function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const itemCount = useSelector(selectCartItemCount);
  const splitGroupId = useSelector(selectSplitGroupId);
  const isOpen = useSelector(selectIsCartOpen);

  const { myGroups, fetchUserGroups } = useGroups();
  const { user } = useAuth();
  const { showToast } = useNotification();

  const [submittingExpense, setSubmittingExpense] = useState(false);
  const [splitType, setSplitType] = useState('equal');
  const [groupMembers, setGroupMembers] = useState([]);
  const [customSplits, setCustomSplits] = useState({});
  const [splitError, setSplitError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentStatus, setPaymentStatus] = useState('Paid');

  // Fetch members of the selected group so user can do Equal or Custom Split
  useEffect(() => {
    if (!isOpen || !splitGroupId) {
      setGroupMembers([]);
      setCustomSplits({});
      setSplitError('');
      return;
    }

    groupsApi.getMembers(splitGroupId)
      .then((members) => {
        const list = Array.isArray(members) ? members : [];
        setGroupMembers(list);
        const init = {};
        list.forEach((m) => {
          init[m.id] = '';
        });
        setCustomSplits(init);
        setSplitError('');
      })
      .catch(() => {
        setGroupMembers([]);
      });
  }, [isOpen, splitGroupId]);

  if (!isOpen) return null;

  const selectedGroup = myGroups.find(g => g.id === Number(splitGroupId));
  const memberCount = groupMembers.length || (selectedGroup ? selectedGroup.member_count || 1 : 1);
  const estimatedShare = selectedGroup ? (subtotal / memberCount) : subtotal;

  const customTotal = groupMembers.reduce((sum, m) => {
    const val = parseFloat(customSplits[m.id]);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const handleSplitTypeChange = (type) => {
    setSplitType(type);
    setSplitError('');
    if (type === 'custom' && groupMembers.length > 0 && subtotal > 0) {
      const hasVal = groupMembers.some((m) => customSplits[m.id] !== '' && customSplits[m.id] !== undefined);
      if (!hasVal) {
        const each = (subtotal / groupMembers.length).toFixed(2);
        const prefilled = {};
        groupMembers.forEach((m, idx) => {
          if (idx === groupMembers.length - 1) {
            const prevSum = Number(each) * (groupMembers.length - 1);
            prefilled[m.id] = (subtotal - prevSum).toFixed(2);
          } else {
            prefilled[m.id] = each;
          }
        });
        setCustomSplits(prefilled);
      }
    }
  };

  const handlePostAsExpense = async () => {
    if (!user) {
      showToast('Please log in first to split expenses.', 'warning');
      navigate('/login');
      dispatch(setCartOpen(false));
      return;
    }

    if (!splitGroupId) {
      showToast('Please select a group to split this food order with.', 'warning');
      return;
    }

    if (splitType === 'custom') {
      if (groupMembers.length === 0) {
        setSplitError('Unable to load group members for custom split.');
        return;
      }
      for (const m of groupMembers) {
        const val = parseFloat(customSplits[m.id]);
        if (customSplits[m.id] === '' || isNaN(val) || val < 0) {
          const msg = `Please enter a valid amount (₹0 or more) for ${m.name}.`;
          setSplitError(msg);
          showToast(msg, 'error');
          return;
        }
      }
      if (Math.abs(customTotal - subtotal) > 0.01) {
        const msg = `Custom split total (₹${customTotal.toFixed(2)}) must equal order total (₹${subtotal.toFixed(2)}).`;
        setSplitError(msg);
        showToast(msg, 'error');
        return;
      }
    }

    const splitsPayload = splitType === 'custom'
      ? groupMembers.map((m) => ({
          user_id: m.id,
          amount: parseFloat(customSplits[m.id]) || 0
        }))
      : groupMembers.map((m) => ({
          user_id: m.id,
          amount: Math.round((subtotal / memberCount) * 100) / 100
        }));

    const itemNames = items.map(i => `${i.quantity}x ${i.name}`).join(', ');
    const description = `Food Order: ${itemNames.length > 50 ? itemNames.slice(0, 47) + '...' : itemNames}`;

    setSubmittingExpense(true);
    try {
      await groupsApi.addExpense({
        group_id: splitGroupId,
        description,
        amount: subtotal,
        paid_by: user.id,
        date: new Date().toISOString().split('T')[0],
        split_type: splitType,
        splits: splitsPayload,
        payment_method: paymentMethod,
        payment_status: paymentStatus
      });

      showToast(`Shared food order of ₹${subtotal.toFixed(2)} posted to ${selectedGroup.name}!`, 'success');
      dispatch(clearCart());
      dispatch(setCartOpen(false));
      setSplitType('equal');
      setSplitError('');
      await fetchUserGroups();
      navigate(`/groups/${splitGroupId}`);
    } catch (err) {
      showToast(err.message || 'Failed to post expense', 'error');
    } finally {
      setSubmittingExpense(false);
    }
  };

  return (
    <div className="cart-backdrop" onClick={() => dispatch(setCartOpen(false))}>
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Shared food order cart">
        {/* Header */}
        <div className="cart-header">
          <div className="cart-header-title">
            <span className="cart-header-icon">🛒</span>
            <h3>Shared Food Order</h3>
            <span className="cart-badge-count">{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
          </div>
          <button
            type="button"
            className="cart-close-btn"
            onClick={() => dispatch(setCartOpen(false))}
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="cart-body">
          {items.length === 0 ? (
            <div className="cart-empty-state">
              <span className="empty-cart-icon">🍔</span>
              <h4>Your food cart is empty</h4>
              <p>Add food items from our student menu to coordinate a shared food order.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  dispatch(setCartOpen(false));
                  navigate('/food-order');
                }}
              >
                Browse Food Menu
              </button>
            </div>
          ) : (
            <div className="cart-items-list">
              {items.map((item) => (
                <div key={item.id} className="cart-item-row">
                  {item.image && (
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                  )}
                  <div className="cart-item-info">
                    <span className="cart-item-name">{item.name}</span>
                    <span className="cart-item-category">{item.category}</span>
                    <span className="cart-item-unit-price">₹{item.price.toFixed(2)} each</span>
                  </div>

                  <div className="cart-item-controls">
                    <div className="quantity-stepper">
                      <button
                        type="button"
                        onClick={() => dispatch(decreaseQuantity(item.id))}
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="quantity-display">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => dispatch(increaseQuantity(item.id))}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-item-total">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </div>

                    <button
                      type="button"
                      className="cart-remove-btn"
                      onClick={() => dispatch(removeFromCart(item.id))}
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer & Group Split Controls */}
        {items.length > 0 && (
          <div className="cart-footer">
            <div className="cart-summary-line">
              <span>Order Subtotal:</span>
              <strong className="cart-subtotal-amount">₹{subtotal.toFixed(2)}</strong>
            </div>

            <div className="cart-group-split-card">
              <label htmlFor="cart-split-group" className="split-label">
                ⚖️ Split this food order with a group:
              </label>

              {myGroups.length === 0 ? (
                <div className="split-no-groups">
                  <p>You haven't joined any groups yet to split this bill.</p>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => {
                      dispatch(setCartOpen(false));
                      navigate('/groups');
                    }}
                  >
                    Join or Create a Group
                  </button>
                </div>
              ) : (
                <>
                  <select
                    id="cart-split-group"
                    value={splitGroupId || ''}
                    onChange={(e) => dispatch(setSplitGroupId(e.target.value))}
                    className="form-select split-select"
                  >
                    <option value="">-- Choose group to split with --</option>
                    {myGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.member_count} member{g.member_count !== 1 ? 's' : ''})
                      </option>
                    ))}
                  </select>

                  {selectedGroup && (
                    <>
                      {/* Split Type Options in Cart */}
                      <div className="cart-payment-box">
                        <span className="split-label">⚖️ Split Option:</span>
                        <div className="option-pill-group compact">
                          <button
                            type="button"
                            className={`option-pill-btn ${splitType === 'equal' ? 'active' : ''}`}
                            onClick={() => handleSplitTypeChange('equal')}
                          >
                            ⚖️ Equal Split
                          </button>
                          <button
                            type="button"
                            className={`option-pill-btn ${splitType === 'custom' ? 'active' : ''}`}
                            onClick={() => handleSplitTypeChange('custom')}
                          >
                            ✏️ Custom Split
                          </button>
                        </div>
                      </div>

                      {splitType === 'equal' ? (
                        <div className="split-breakdown-box">
                          <div className="split-calc-line">
                            <span>Group Members:</span>
                            <strong>{memberCount}</strong>
                          </div>
                          <div className="split-calc-line highlight">
                            <span>Each Member's Share:</span>
                            <strong>₹{estimatedShare.toFixed(2)}</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="custom-split-box">
                          <div className="custom-split-list">
                            {groupMembers.map((m) => (
                              <div key={m.id} className="custom-split-row">
                                <span className="custom-split-name">
                                  {m.name} {Number(m.id) === Number(user?.id) ? '(You)' : ''}
                                </span>
                                <div className="custom-split-input-wrap">
                                  <span className="currency-prefix">₹</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="form-input custom-split-input"
                                    placeholder="0.00"
                                    value={customSplits[m.id] ?? ''}
                                    onChange={(e) => {
                                      setCustomSplits((prev) => ({ ...prev, [m.id]: e.target.value }));
                                      setSplitError('');
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className={`custom-split-summary ${Math.abs(customTotal - subtotal) <= 0.01 && subtotal > 0 ? 'match' : 'mismatch'}`}>
                            <span>Entered: <strong>₹{customTotal.toFixed(2)}</strong></span>
                            <span>Total: <strong>₹{subtotal.toFixed(2)}</strong></span>
                          </div>
                          {splitError && <span className="field-error-text">{splitError}</span>}
                        </div>
                      )}
                    </>
                  )}

                  {/* Payment Options */}
                  <div className="cart-payment-box">
                    <span className="split-label">💳 Payment Option:</span>
                    <div className="option-pill-group compact">
                      {['UPI', 'Cash', 'Pay Later'].map((method) => (
                        <button
                          key={method}
                          type="button"
                          className={`option-pill-btn ${paymentMethod === method ? 'active' : ''}`}
                          onClick={() => {
                            setPaymentMethod(method);
                            if (method === 'Pay Later') setPaymentStatus('Pending');
                          }}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                    <div className="payment-status-row">
                      <span className="payment-status-label">Status:</span>
                      <div className="option-pill-group compact">
                        {['Paid', 'Pending'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            className={`option-pill-btn ${st === 'Paid' ? 'status-paid' : 'status-pending'} ${paymentStatus === st ? 'active' : ''}`}
                            onClick={() => setPaymentStatus(st)}
                          >
                            {st === 'Paid' ? '✓ Paid' : '⏳ Pending'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="cart-footer-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => dispatch(clearCart())}
              >
                Clear Cart
              </button>

              <LoadingButton
                type="button"
                variant="primary"
                loading={submittingExpense}
                disabled={!splitGroupId}
                onClick={handlePostAsExpense}
                className="btn-block"
              >
                {splitGroupId ? `Post to ${selectedGroup?.name || 'Group'}` : 'Select Group to Split'}
              </LoadingButton>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
