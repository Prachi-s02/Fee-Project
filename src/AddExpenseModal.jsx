import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Select from '../common/Select';
import LoadingButton from '../common/LoadingButton';
import FormError from '../common/FormError';
import { groupsApi } from '../../services/api';
import { useNotification } from '../../hooks/useNotification';

export default function AddExpenseModal({
  isOpen,
  onClose,
  groupId,
  groupMembers = [],
  currentUserId,
  defaultSplitType = 'equal',
  onExpenseAdded
}) {
  const { showToast } = useNotification();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [splitType, setSplitType] = useState(defaultSplitType);
  const [customSplits, setCustomSplits] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  // Set default payer to current user or first member & reset split map
  useEffect(() => {
    setSplitType(defaultSplitType === 'custom' ? 'custom' : 'equal');
    if (groupMembers.length > 0) {
      const isCurrentInGroup = groupMembers.some(m => Number(m.id) === Number(currentUserId));
      setPaidBy(isCurrentInGroup ? String(currentUserId) : String(groupMembers[0].id));
      const initialSplits = {};
      groupMembers.forEach((m) => {
        initialSplits[m.id] = '';
      });
      setCustomSplits(initialSplits);
    }
  }, [groupMembers, currentUserId, defaultSplitType, isOpen]);

  const parsedTotal = parseFloat(amount) || 0;
  const equalShare = groupMembers.length > 0 ? parsedTotal / groupMembers.length : 0;

  const customTotal = groupMembers.reduce((sum, m) => {
    const val = parseFloat(customSplits[m.id]);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const handleSplitTypeChange = (type) => {
    setSplitType(type);
    setErrors((prev) => ({ ...prev, customSplits: undefined }));
    if (type === 'custom' && parsedTotal > 0 && groupMembers.length > 0) {
      const hasAnyValue = groupMembers.some((m) => customSplits[m.id] !== '' && customSplits[m.id] !== undefined);
      if (!hasAnyValue) {
        const each = (parsedTotal / groupMembers.length).toFixed(2);
        const prefilled = {};
        groupMembers.forEach((m, idx) => {
          if (idx === groupMembers.length - 1) {
            const prevSum = Number(each) * (groupMembers.length - 1);
            prefilled[m.id] = (parsedTotal - prevSum).toFixed(2);
          } else {
            prefilled[m.id] = each;
          }
        });
        setCustomSplits(prefilled);
      }
    }
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    if (method === 'Pay Later') {
      setPaymentStatus('Pending');
    }
  };

  const validate = () => {
    const errs = {};
    if (!description.trim()) {
      errs.description = 'Please describe what this food expense was for.';
    }
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      errs.amount = 'Please enter a valid amount greater than ₹0.';
    }
    if (!paidBy) {
      errs.paidBy = 'Please select who paid for this expense.';
    }
    if (!date) {
      errs.date = 'Date is required.';
    }

    if (splitType === 'custom' && !isNaN(numAmount) && numAmount > 0) {
      let sum = 0;
      for (const m of groupMembers) {
        const val = parseFloat(customSplits[m.id]);
        if (customSplits[m.id] === '' || isNaN(val) || val < 0) {
          errs.customSplits = `Please enter a valid amount (₹0 or more) for ${m.name}.`;
          break;
        }
        sum += val;
      }
      if (!errs.customSplits && Math.abs(sum - numAmount) > 0.01) {
        errs.customSplits = `Custom split total (₹${sum.toFixed(2)}) must equal the total bill (₹${numAmount.toFixed(2)}).`;
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    if (!validate()) return;

    const numAmount = parseFloat(amount);
    const splitsPayload = splitType === 'custom'
      ? groupMembers.map((m) => ({
          user_id: m.id,
          amount: parseFloat(customSplits[m.id]) || 0
        }))
      : groupMembers.map((m) => ({
          user_id: m.id,
          amount: Math.round((numAmount / (groupMembers.length || 1)) * 100) / 100
        }));

    setLoading(true);
    try {
      await groupsApi.addExpense({
        group_id: groupId,
        description: description.trim(),
        amount: numAmount,
        paid_by: Number(paidBy),
        date: date || new Date().toISOString().split('T')[0],
        split_type: splitType,
        splits: splitsPayload,
        payment_method: paymentMethod,
        payment_status: paymentStatus
      });

      showToast('Food expense added successfully!', 'success');
      setDescription('');
      setAmount('');
      setSplitType('equal');
      setPaymentMethod('Cash');
      setPaymentStatus('Paid');
      setDate(new Date().toISOString().split('T')[0]);
      setErrors({});
      onClose();
      if (onExpenseAdded) onExpenseAdded();
    } catch (err) {
      setGeneralError(err.message || 'Failed to add expense.');
      showToast(err.message || 'Failed to add expense.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const memberOptions = groupMembers.map((m) => ({
    value: String(m.id),
    label: `${m.name} ${Number(m.id) === Number(currentUserId) ? '(You)' : ''}`
  }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Shared Food Expense">
      <FormError message={generalError} onDismiss={() => setGeneralError('')} />

      <form onSubmit={handleSubmit} noValidate>
        <Input
          id="exp-desc"
          label="Food Item / Description"
          placeholder="e.g. 2 Large Veggie Pizzas & Drinks, Midnight Biryani"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          required
        />

        <Input
          id="exp-amount"
          label="Amount (₹)"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="e.g. 600"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
          required
        />

        <Select
          id="exp-paidby"
          label="Who Paid?"
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          options={memberOptions}
          error={errors.paidBy}
          placeholder=""
          required
        />

        <Input
          id="exp-date"
          label="Date of Expense"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
          required
        />

        {/* Split Type Section */}
        <div className="form-section-box">
          <label className="form-label">
            Split Options <span className="required-star">*</span>
          </label>
          <div className="option-pill-group">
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

          {splitType === 'equal' ? (
            <div className="split-preview-box">
              <div className="split-preview-header">
                <span>Equal share per person ({groupMembers.length} member{groupMembers.length !== 1 ? 's' : ''}):</span>
                <strong>₹{equalShare.toFixed(2)}</strong>
              </div>
              <div className="split-member-chips">
                {groupMembers.map((m) => (
                  <span key={m.id} className="split-member-chip">
                    {m.name.split(' ')[0]}: ₹{equalShare.toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="custom-split-box">
              <div className="custom-split-list">
                {groupMembers.map((m) => (
                  <div key={m.id} className="custom-split-row">
                    <span className="custom-split-name">
                      {m.name} {Number(m.id) === Number(currentUserId) ? '(You)' : ''}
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
                          setErrors((prev) => ({ ...prev, customSplits: undefined }));
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className={`custom-split-summary ${Math.abs(customTotal - parsedTotal) <= 0.01 && parsedTotal > 0 ? 'match' : 'mismatch'}`}>
                <span>Entered: <strong>₹{customTotal.toFixed(2)}</strong></span>
                <span>Bill Total: <strong>₹{parsedTotal.toFixed(2)}</strong></span>
              </div>
              {errors.customSplits && (
                <span className="field-error-text">{errors.customSplits}</span>
              )}
            </div>
          )}
        </div>

        {/* Payment Options Section */}
        <div className="form-section-box">
          <label className="form-label">Payment Method & Status</label>
          <div className="option-pill-group">
            {[
              { id: 'UPI', label: '📱 UPI' },
              { id: 'Cash', label: '💵 Cash' },
              { id: 'Pay Later', label: '🕒 Pay Later' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`option-pill-btn ${paymentMethod === opt.id ? 'active' : ''}`}
                onClick={() => handlePaymentMethodChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="payment-status-row">
            <span className="payment-status-label">Payment Status:</span>
            <div className="option-pill-group compact">
              <button
                type="button"
                className={`option-pill-btn status-paid ${paymentStatus === 'Paid' ? 'active' : ''}`}
                onClick={() => setPaymentStatus('Paid')}
              >
                ✓ Paid
              </button>
              <button
                type="button"
                className={`option-pill-btn status-pending ${paymentStatus === 'Pending' ? 'active' : ''}`}
                onClick={() => setPaymentStatus('Pending')}
              >
                ⏳ Pending
              </button>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <LoadingButton
            type="submit"
            variant="primary"
            loading={loading}
          >
            Add Expense
          </LoadingButton>
        </div>
      </form>
    </Modal>
  );
}
