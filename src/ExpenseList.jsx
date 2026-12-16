import React, { useState } from 'react';
import { groupsApi } from '../../services/api';
import { useNotification } from '../../hooks/useNotification';

export default function ExpenseList({ expenses = [], onOpenAddExpense, onExpenseUpdated }) {
  const { showToast } = useNotification();
  const [updatingId, setUpdatingId] = useState(null);

  const handleTogglePaymentStatus = async (exp) => {
    const nextStatus = exp.payment_status === 'Paid' ? 'Pending' : 'Paid';
    setUpdatingId(exp.id);
    try {
      await groupsApi.updateExpensePayment(exp.id, {
        payment_method: exp.payment_method || 'Cash',
        payment_status: nextStatus
      });
      showToast(`Payment marked as ${nextStatus}`, 'success');
      if (onExpenseUpdated) onExpenseUpdated();
    } catch (err) {
      showToast(err.message || 'Failed to update payment status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="card expense-card-wrapper">
      <div className="card-header">
        <div>
          <h4 className="card-title">Shared Expense History</h4>
          <p className="card-subtitle">{expenses.length} food bill{expenses.length !== 1 ? 's' : ''} recorded</p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onOpenAddExpense}
        >
          + Add Expense
        </button>
      </div>

      {expenses.length === 0 ? (
        <div className="empty-expenses">
          <div className="empty-food-icon">🍔</div>
          <h5>No expenses recorded yet</h5>
          <p>Add the first shared food order or grocery bill to split with your group!</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenAddExpense}
          >
            Add First Expense
          </button>
        </div>
      ) : (
        <div className="expenses-list">
          {expenses.map((exp) => {
            const isCustom = exp.split_type === 'custom';
            const payMethod = exp.payment_method || 'Cash';
            const payStatus = exp.payment_status || 'Pending';

            return (
              <div key={exp.id} className="expense-card">
                <div className="expense-details">
                  <div className="expense-header-line">
                    <span className="expense-desc">{exp.description}</span>
                    <span className="expense-amount">₹{Number(exp.amount).toFixed(2)}</span>
                  </div>

                  <div className="expense-meta-line">
                    <span className="expense-payer">
                      Paid by <strong>{exp.payer_name || 'Member'}</strong>
                    </span>
                    <span className="bullet-sep">•</span>
                    <span className="expense-date">📅 {exp.date}</span>
                    <span className="bullet-sep">•</span>
                    <span className={`split-type-badge ${isCustom ? 'custom' : 'equal'}`}>
                      {isCustom ? '✏️ Custom Split' : '⚖️ Equal Split'}
                    </span>
                  </div>

                  {/* Per-member split breakdown */}
                  {Array.isArray(exp.splits) && exp.splits.length > 0 && (
                    <div className="expense-splits-row">
                      {exp.splits.map((s) => (
                        <span key={s.user_id} className="split-member-chip">
                          {s.user_name.split(' ')[0]}: ₹{Number(s.amount).toFixed(2)}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Payment Method & Status */}
                  <div className="expense-payment-row">
                    <span className="payment-method-badge">
                      {payMethod === 'UPI' ? '📱 UPI' : payMethod === 'Pay Later' ? '🕒 Pay Later' : '💵 Cash'}
                    </span>
                    <span className={`payment-status-badge ${payStatus === 'Paid' ? 'paid' : 'pending'}`}>
                      {payStatus === 'Paid' ? '✓ Paid' : '⏳ Pending'}
                    </span>
                    <button
                      type="button"
                      className="btn-link-sm"
                      disabled={updatingId === exp.id}
                      onClick={() => handleTogglePaymentStatus(exp)}
                    >
                      {updatingId === exp.id
                        ? 'Updating...'
                        : payStatus === 'Paid'
                          ? 'Mark Pending'
                          : 'Mark Paid'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
