import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useGroups } from '../hooks/useGroups';
import { authApi, foodSharingApi } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const { myGroups, loading: groupsLoading } = useGroups();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    groupsCount: 0,
    totalExpensesPaid: 0,
    foodListingsCount: 0,
    foodRequestsCount: 0
  });
  const [recentListings, setRecentListings] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      if (!user) return;
      try {
        const [statsData, listingsData] = await Promise.all([
          authApi.getProfileStats(user.id).catch(() => ({})),
          foodSharingApi.getListings().catch(() => [])
        ]);

        if (isMounted) {
          setStats({
            groupsCount: statsData.groupsCount || myGroups.length,
            totalExpensesPaid: Number(statsData.totalExpensesPaid || 0),
            foodListingsCount: Number(statsData.foodListingsCount || 0),
            foodRequestsCount: Number(statsData.foodRequestsCount || 0)
          });
          setRecentListings(listingsData.slice(0, 3));
        }
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        if (isMounted) setLoadingDashboard(false);
      }
    }

    loadDashboardData();
    return () => { isMounted = false; };
  }, [user, myGroups.length]);

  return (
    <div className="dashboard-view">
      {/* Hero Welcome Banner */}
      <section className="dashboard-hero">
        <div className="hero-content">
          <h2>Welcome, {user?.name}! 👋</h2>
          <p>
            Track shared food orders, split bills equally with campus friends, and rescue surplus meals to reduce food waste.
          </p>
        </div>

        <div className="hero-actions">
          <Link to="/groups/create" className="btn btn-primary">
            + Create Group
          </Link>
          <Link to="/groups/join" className="btn btn-secondary">
            🔗 Join Group
          </Link>
          <Link to="/food-order" className="btn btn-outline" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
            🛒 Order Food
          </Link>
          <Link to="/food-sharing" className="btn btn-outline" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
            ♻️ Share Surplus
          </Link>
        </div>
      </section>

      {/* Real-time Stats Grid */}
      <section className="dashboard-stats-grid">
        <div className="stat-card">
          <span className="stat-icon">👥</span>
          <span className="stat-label">My Groups</span>
          <span className="stat-value">{myGroups.length}</span>
          <span className="stat-caption">Active food sharing circles</span>
        </div>

        <div className="stat-card highlight">
          <span className="stat-icon">💰</span>
          <span className="stat-label">Total Expenses Paid</span>
          <span className="stat-value">₹{stats.totalExpensesPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          <span className="stat-caption">Your lifetime payments</span>
        </div>

        <div className="stat-card">
          <span className="stat-icon">♻️</span>
          <span className="stat-label">Food Listings Shared</span>
          <span className="stat-value">{stats.foodListingsCount}</span>
          <span className="stat-caption">Surplus meals offered</span>
        </div>

        <div className="stat-card">
          <span className="stat-icon">🤝</span>
          <span className="stat-label">Food Claims Rescued</span>
          <span className="stat-value">{stats.foodRequestsCount}</span>
          <span className="stat-caption">Meals saved from waste</span>
        </div>
      </section>

      {/* Main Two Column Dashboard Content */}
      <div className="dashboard-sections-grid">
        {/* Left Column: My Groups */}
        <div className="dashboard-column">
          <div className="section-header">
            <div>
              <h3 className="section-title">My Food Expense Groups</h3>
              <p className="section-subtitle">Groups you participate in for bill splitting</p>
            </div>
            <Link to="/groups" className="link-button text-sm">
              View All ({myGroups.length}) ➔
            </Link>
          </div>

          {groupsLoading || loadingDashboard ? (
            <div className="loading-box">
              <span className="spinner-border spinner-border-sm"></span> Loading your groups...
            </div>
          ) : myGroups.length === 0 ? (
            <div className="empty-state-card">
              <div className="empty-icon">🍕</div>
              <h4>No groups joined yet</h4>
              <p>Create or join a group with your roommates to split meals equally.</p>
              <div className="empty-actions">
                <Link to="/groups/create" className="btn btn-primary btn-sm">
                  Create Group
                </Link>
                <Link to="/groups/join" className="btn btn-secondary btn-sm">
                  Join with Code
                </Link>
              </div>
            </div>
          ) : (
            <div className="groups-cards-stack">
              {myGroups.slice(0, 3).map((grp) => (
                <div
                  key={grp.id}
                  className="group-card dashboard-group-card"
                  onClick={() => navigate(`/groups/${grp.id}`)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="group-card-header">
                    <span className="group-id-tag">Group #{grp.id}</span>
                    {grp.created_by === user?.id && <span className="creator-badge">Creator</span>}
                  </div>
                  <h4 className="group-title">{grp.name}</h4>
                  <p className="group-desc">{grp.description || 'No description provided.'}</p>
                  <div className="group-card-footer">
                    <span className="stat-pill">👥 {grp.member_count} member{grp.member_count !== 1 ? 's' : ''}</span>
                    <span className="stat-pill highlight">₹{Number(grp.total_expenses || 0).toLocaleString('en-IN')} total</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Food Waste Reduction Activity */}
        <div className="dashboard-column">
          <div className="section-header">
            <div>
              <h3 className="section-title">Surplus Food Rescue</h3>
              <p className="section-subtitle">Campus meals available for sharing right now</p>
            </div>
            <Link to="/food-sharing" className="link-button text-sm">
              Open Hub ➔
            </Link>
          </div>

          {recentListings.length === 0 ? (
            <div className="empty-state-card">
              <div className="empty-icon">🌱</div>
              <h4>No active surplus food</h4>
              <p>Be the first student to list extra meals or snacks from mess or events!</p>
              <Link to="/food-sharing" className="btn btn-primary btn-sm">
                Post Surplus Food
              </Link>
            </div>
          ) : (
            <div className="dashboard-food-listings">
              {recentListings.map((listing) => (
                <div key={listing.id} className="food-listing-card-compact">
                  <div className="compact-header">
                    <span className="category-pill">{listing.category}</span>
                    <span className={`status-pill status-${listing.status}`}>
                      {listing.status === 'available' ? '🟢 Available' : listing.status === 'reserved' ? '🟡 Reserved' : '⚪ Completed'}
                    </span>
                  </div>
                  <h5 className="compact-title">{listing.title}</h5>
                  <div className="compact-details">
                    <span>📦 {listing.quantity}</span>
                    <span className="bullet-sep">•</span>
                    <span>📍 {listing.pickup_location}</span>
                  </div>
                  <div className="compact-footer">
                    <small>Offered by <strong>{listing.creator_name}</strong></small>
                    <Link to="/food-sharing" className="link-button text-xs font-bold">
                      View details ➔
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Educational Food Waste Banner */}
          <div className="food-waste-mission-card mt-4">
            <div className="mission-icon">♻️</div>
            <div className="mission-text">
              <strong>SplitBite Food Waste Mission</strong>
              <p>
                College hostels and events often discard untouched food. Every listing claimed saves ₹ and prevents nutritious food from ending up in landfills.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
