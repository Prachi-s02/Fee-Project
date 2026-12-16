import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { foodSharingApi } from '../services/api';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Textarea from '../components/common/Textarea';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

const CATEGORIES = ['All', 'Meal', 'Snacks', 'Bakery', 'Beverages', 'Other'];

export default function FoodSharingPage() {
  const { user } = useAuth();
  const { showToast } = useNotification();

  const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'my-requests' | 'my-listings'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [listings, setListings] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);

  // Create Listing Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Meal');
  const [quantity, setQuantity] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [expiryInfo, setExpiryInfo] = useState('');
  const [description, setDescription] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Claim Form State
  const [claimNotes, setClaimNotes] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimError, setClaimError] = useState('');

  // Load Listings
  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await foodSharingApi.getListings({
        category: selectedCategory === 'All' ? null : selectedCategory
      });
      setListings(data);
    } catch (err) {
      setError(err.message || 'Failed to load surplus food listings.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  // Load My Requests
  const fetchMyRequests = useCallback(async () => {
    if (!user) return;
    try {
      const data = await foodSharingApi.getMyRequests(user.id);
      setMyRequests(data);
    } catch (err) {
      console.error('Failed to load my food requests:', err);
    }
  }, [user]);

  useEffect(() => {
    fetchListings();
    if (user) fetchMyRequests();
  }, [fetchListings, fetchMyRequests, user]);

  // Handle Create Listing
  const validateCreate = () => {
    const errs = {};
    if (!title.trim()) errs.title = 'Food title is required.';
    if (!quantity.trim()) errs.quantity = 'Quantity is required (e.g. 2 boxes, 3 portions).';
    if (!pickupLocation.trim()) errs.pickupLocation = 'Pickup location is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    if (!validateCreate()) return;

    setSubmittingCreate(true);
    try {
      await foodSharingApi.createListing({
        title: title.trim(),
        category,
        quantity: quantity.trim(),
        pickup_location: pickupLocation.trim(),
        pickup_time: pickupTime.trim() || 'Available for pickup now',
        expiry_info: expiryInfo.trim() || 'Fresh today',
        description: description.trim(),
        created_by: user.id
      });

      showToast('Surplus food listing published! Thank you for saving food.', 'success');
      setShowCreateModal(false);
      setTitle('');
      setQuantity('');
      setPickupLocation('');
      setPickupTime('');
      setExpiryInfo('');
      setDescription('');
      setFormErrors({});
      await fetchListings();
    } catch (err) {
      showToast(err.message || 'Failed to post food listing.', 'error');
    } finally {
      setSubmittingCreate(false);
    }
  };

  // Open Claim Modal
  const openClaimModal = (listing) => {
    if (listing.status !== 'available') {
      showToast('This listing is no longer available.', 'warning');
      return;
    }
    if (listing.created_by === user?.id) {
      showToast('You cannot claim your own listing.', 'info');
      return;
    }
    setSelectedListing(listing);
    setClaimNotes('');
    setClaimError('');
    setShowClaimModal(true);
  };

  // Handle Claim
  const handleConfirmClaim = async (e) => {
    e.preventDefault();
    if (!selectedListing || !user) return;

    setSubmittingClaim(true);
    setClaimError('');
    try {
      await foodSharingApi.claimListing(selectedListing.id, {
        requester_id: user.id,
        notes: claimNotes.trim()
      });

      showToast(`Food listing "${selectedListing.title}" claimed! Coordinate pickup.`, 'success');
      setShowClaimModal(false);
      setSelectedListing(null);
      await fetchListings();
      await fetchMyRequests();
      setActiveTab('my-requests');
    } catch (err) {
      setClaimError(err.message || 'Failed to claim food listing.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  // Cancel Request
  const handleCancelRequest = async (requestId) => {
    if (!window.confirm('Are you sure you want to cancel this food request? The listing will become available for other students.')) {
      return;
    }

    try {
      await foodSharingApi.cancelRequest(requestId, user.id);
      showToast('Food claim cancelled. Listing released.', 'info');
      await fetchListings();
      await fetchMyRequests();
    } catch (err) {
      showToast(err.message || 'Failed to cancel request.', 'error');
    }
  };

  // Mark Listing Complete
  const handleCompleteListing = async (listingId) => {
    try {
      await foodSharingApi.completeListing(listingId, user.id);
      showToast('Listing marked as completed. Food rescued successfully!', 'success');
      await fetchListings();
      await fetchMyRequests();
    } catch (err) {
      showToast(err.message || 'Failed to complete listing.', 'error');
    }
  };

  const myListings = listings.filter(l => l.created_by === user?.id);

  return (
    <div className="food-sharing-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div>
          <span className="food-waste-badge">🌱 Food Waste Reduction Initiative</span>
          <h2 className="page-title">Campus Food Sharing Hub</h2>
          <p className="page-subtitle">
            Rescue untouched meals from mess, canteens, and college events to eliminate food waste.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Post Surplus Food
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="sharing-tabs-bar">
        <div className="tabs-pill-group">
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === 'browse' ? 'tab-pill-active' : ''}`}
            onClick={() => setActiveTab('browse')}
          >
            Available Surplus Meals ({listings.filter(l => l.status === 'available').length})
          </button>
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === 'my-requests' ? 'tab-pill-active' : ''}`}
            onClick={() => setActiveTab('my-requests')}
          >
            My Claim Requests ({myRequests.length})
          </button>
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === 'my-listings' ? 'tab-pill-active' : ''}`}
            onClick={() => setActiveTab('my-listings')}
          >
            My Offered Food ({myListings.length})
          </button>
        </div>

        {activeTab === 'browse' && (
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
        )}
      </div>

      {/* Tab 1: Available Listings */}
      {activeTab === 'browse' && (
        <>
          {loading ? (
            <div className="loading-box">
              <span className="spinner-border spinner-border-sm"></span> Loading available surplus meals...
            </div>
          ) : error ? (
            <div className="empty-state-card">
              <div className="empty-icon">⚠️</div>
              <h4>Error loading listings</h4>
              <p>{error}</p>
            </div>
          ) : listings.length === 0 ? (
            <div className="empty-state-card">
              <div className="empty-icon">🍲</div>
              <h4>No surplus food available right now</h4>
              <p>Have leftover meal portions or event snacks? Share with campus students!</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowCreateModal(true)}
              >
                Post First Surplus Food
              </button>
            </div>
          ) : (
            <div className="food-listings-grid">
              {listings.map((l) => {
                const isDonor = l.created_by === user?.id;
                const isAvailable = l.status === 'available';

                return (
                  <div key={l.id} className={`food-listing-card status-border-${l.status}`}>
                    <div className="listing-card-header">
                      <span className="category-pill">{l.category}</span>
                      <span className={`status-pill status-${l.status}`}>
                        {isAvailable ? '🟢 Available' : l.status === 'reserved' ? '🟡 Reserved' : '⚪ Completed'}
                      </span>
                    </div>

                    <h4 className="listing-title">{l.title}</h4>
                    {l.description && <p className="listing-desc">{l.description}</p>}

                    <div className="listing-specs-box">
                      <div className="spec-item">
                        <span className="spec-label">Quantity:</span>
                        <span className="spec-val">📦 {l.quantity}</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Pickup Location:</span>
                        <span className="spec-val">📍 {l.pickup_location}</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Pickup Time:</span>
                        <span className="spec-val">⏰ {l.pickup_time || 'Coordinate with donor'}</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Freshness / Expiry:</span>
                        <span className="spec-val">⏳ {l.expiry_info || 'Fresh today'}</span>
                      </div>
                    </div>

                    <div className="listing-card-footer">
                      <div className="donor-info">
                        <small>Offered by</small>
                        <strong>{l.creator_name}</strong>
                      </div>

                      {isDonor ? (
                        <span className="badge badge-neutral">Your Listing</span>
                      ) : isAvailable ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openClaimModal(l)}
                        >
                          Request / Claim ➔
                        </button>
                      ) : (
                        <span className="badge badge-neutral">Already Claimed</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Tab 2: My Claim Requests */}
      {activeTab === 'my-requests' && (
        <div className="requests-table-wrapper">
          {myRequests.length === 0 ? (
            <div className="empty-state-card">
              <div className="empty-icon">🤝</div>
              <h4>No food claims made yet</h4>
              <p>Explore surplus meals available on campus and request to rescue them.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setActiveTab('browse')}
              >
                Browse Surplus Food
              </button>
            </div>
          ) : (
            <div className="requests-cards-stack">
              {myRequests.map((req) => (
                <div key={req.request_id} className="request-card">
                  <div className="request-card-header">
                    <div>
                      <h4 className="request-title">{req.title}</h4>
                      <span className="text-muted text-xs">
                        Requested on {new Date(req.requested_at).toLocaleDateString()}
                      </span>
                    </div>
                    <span className={`status-pill status-${req.request_status}`}>
                      {req.request_status === 'pending' ? '🟡 Reserved for You' : req.request_status === 'completed' ? '🟢 Picked Up' : '⚪ Cancelled'}
                    </span>
                  </div>

                  <div className="request-body-grid">
                    <div>
                      <small className="text-muted block">Pickup Location:</small>
                      <strong>📍 {req.pickup_location}</strong>
                    </div>
                    <div>
                      <small className="text-muted block">Pickup Window:</small>
                      <strong>⏰ {req.pickup_time}</strong>
                    </div>
                    <div>
                      <small className="text-muted block">Offered by:</small>
                      <strong>{req.donor_name} ({req.donor_email})</strong>
                    </div>
                  </div>

                  {req.request_status === 'pending' && (
                    <div className="request-card-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm text-danger"
                        onClick={() => handleCancelRequest(req.request_id)}
                      >
                        Cancel Request
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: My Offered Food */}
      {activeTab === 'my-listings' && (
        <div className="my-listings-wrapper">
          {myListings.length === 0 ? (
            <div className="empty-state-card">
              <div className="empty-icon">🍱</div>
              <h4>You haven't listed any surplus food yet</h4>
              <p>Share leftover portions from mess, dining hall, or hostel parties to prevent waste.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowCreateModal(true)}
              >
                Post Surplus Food
              </button>
            </div>
          ) : (
            <div className="food-listings-grid">
              {myListings.map((l) => (
                <div key={l.id} className={`food-listing-card status-border-${l.status}`}>
                  <div className="listing-card-header">
                    <span className="category-pill">{l.category}</span>
                    <span className={`status-pill status-${l.status}`}>
                      {l.status === 'available' ? '🟢 Active' : l.status === 'reserved' ? '🟡 Claimed' : '⚪ Completed'}
                    </span>
                  </div>

                  <h4 className="listing-title">{l.title}</h4>
                  <div className="listing-specs-box">
                    <div className="spec-item">
                      <span className="spec-label">Quantity:</span>
                      <span className="spec-val">📦 {l.quantity}</span>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Location:</span>
                      <span className="spec-val">📍 {l.pickup_location}</span>
                    </div>
                  </div>

                  <div className="listing-card-footer">
                    <span className="text-xs text-muted">
                      {l.status === 'reserved' ? 'Claimed by a student' : l.status === 'completed' ? 'Food shared' : 'Waiting for claims'}
                    </span>
                    {l.status !== 'completed' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCompleteListing(l.id)}
                      >
                        ✓ Mark as Handed Over
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Post Surplus Food */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Post Surplus Food (Reduce Waste)"
      >
        <form onSubmit={handleCreateListing} noValidate>
          <Input
            id="food-title"
            label="Food Title / Meal Name"
            placeholder="e.g. Mess Lunch Extra (Rajma Rice), 4 Veg Sandwiches"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={formErrors.title}
            required
          />

          <div className="form-row-2">
            <Select
              id="food-category"
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'Meal', label: 'Meal / Thali' },
                { value: 'Snacks', label: 'Snacks / Fast Food' },
                { value: 'Bakery', label: 'Bakery & Bread' },
                { value: 'Beverages', label: 'Beverages' },
                { value: 'Other', label: 'Other Food' }
              ]}
              placeholder=""
              required
            />

            <Input
              id="food-quantity"
              label="Quantity"
              placeholder="e.g. 2 boxes, 3 portions"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              error={formErrors.quantity}
              required
            />
          </div>

          <Input
            id="food-location"
            label="Pickup Location"
            placeholder="e.g. Hostel Block B, Common Room 104"
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            error={formErrors.pickupLocation}
            required
          />

          <div className="form-row-2">
            <Input
              id="food-time"
              label="Pickup Time Window"
              placeholder="e.g. Today before 5:00 PM"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
            />

            <Input
              id="food-expiry"
              label="Freshness / Expiry Info"
              placeholder="e.g. Cooked at 1:00 PM fresh"
              value={expiryInfo}
              onChange={(e) => setExpiryInfo(e.target.value)}
            />
          </div>

          <Textarea
            id="food-desc"
            label="Additional Notes (Optional)"
            placeholder="e.g. Unopened containers, vegetarian, includes disposable cutlery"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </button>
            <LoadingButton
              type="submit"
              variant="primary"
              loading={submittingCreate}
            >
              Publish Surplus Listing
            </LoadingButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Claim / Request Food */}
      <Modal
        isOpen={showClaimModal}
        onClose={() => setShowClaimModal(false)}
        title="Confirm Food Claim"
      >
        {selectedListing && (
          <form onSubmit={handleConfirmClaim}>
            <FormError message={claimError} onDismiss={() => setClaimError('')} />

            <div className="claim-summary-card">
              <h4>{selectedListing.title}</h4>
              <p className="text-muted text-sm">{selectedListing.quantity} • Offered by {selectedListing.creator_name}</p>
              <div className="mt-2 text-xs">
                <strong>📍 Pickup at:</strong> {selectedListing.pickup_location}
              </div>
              <div className="text-xs">
                <strong>⏰ Available until:</strong> {selectedListing.pickup_time || 'Contact donor'}
              </div>
            </div>

            <Textarea
              id="claim-notes"
              label="Message to Donor (Optional)"
              placeholder="e.g. Hi! I'm nearby at the library and can pick it up in 15 minutes."
              value={claimNotes}
              onChange={(e) => setClaimNotes(e.target.value)}
              rows={2}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowClaimModal(false)}
              >
                Cancel
              </button>
              <LoadingButton
                type="submit"
                variant="primary"
                loading={submittingClaim}
              >
                Confirm Claim & Reserve Food
              </LoadingButton>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
