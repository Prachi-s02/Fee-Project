import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useGroups } from '../hooks/useGroups';
import { useNotification } from '../hooks/useNotification';
import { groupsApi } from '../services/api';
import BalanceBreakdown from '../components/group/BalanceBreakdown';
import ExpenseList from '../components/group/ExpenseList';
import AddExpenseModal from '../components/group/AddExpenseModal';
import GroupChat from '../components/chat/GroupChat';

export default function GroupDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { joinGroup } = useGroups();
  const { showToast } = useNotification();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [joining, setJoining] = useState(false);

  // Active tab state: 'expenses' or 'chat'
  const activeTab = searchParams.get('tab') === 'chat' ? 'chat' : 'expenses';

  const setActiveTab = (tab) => {
    setSearchParams({ tab });
  };

  const fetchGroupData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [groupData, membersData, expensesData] = await Promise.all([
        groupsApi.getById(id),
        groupsApi.getMembers(id),
        groupsApi.getExpenses(id)
      ]);
      setGroup(groupData);
      setMembers(membersData);
      setExpenses(expensesData);
    } catch (err) {
      setError(err.message || 'Failed to load group details.');
      showToast('Group not found or unable to load details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    fetchGroupData();
  }, [fetchGroupData]);

  const copyGroupCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(String(id));
      showToast(`Group code #${id} copied to clipboard! Share with friends.`, 'info');
    } else {
      showToast(`Group code is #${id}`, 'info');
    }
  };

  const handleJoinGroup = async () => {
    if (!user || joining) return;
    setJoining(true);
    try {
      await joinGroup(Number(id));
      await fetchGroupData();
    } catch (err) {
      await fetchGroupData();
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loading-box">
        <span className="spinner-border" role="status"></span>
        <p>Loading group details and members...</p>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="empty-state-card mt-6">
        <div className="empty-icon">⚠️</div>
        <h4>Group Not Found</h4>
        <p>{error || 'This group may have been deleted or does not exist.'}</p>
        <Link to="/groups" className="btn btn-primary btn-sm">
          Return to My Groups
        </Link>
      </div>
    );
  }

  const isMember = members.some((m) => Number(m.id) === Number(user?.id));
  const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const fairShare = members.length > 0 ? totalExpense / members.length : 0;

  return (
    <div className="group-details-view">
      {/* Top Nav Navigation */}
      <div className="group-nav-bar">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => navigate('/groups')}
        >
          ← Back to Groups
        </button>

        <div
          className="group-quick-code"
          onClick={copyGroupCode}
          role="button"
          tabIndex={0}
          title="Click to copy group code"
        >
          <span>Share Group Code:</span>
          <strong>#{id}</strong>
          <span className="copy-icon">📋</span>
        </div>
      </div>

      {/* Tab Navigation Controls at Top */}
      {isMember && (
        <div className="group-tabs-nav group-tabs-top" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'expenses'}
            className={`group-tab-item ${activeTab === 'expenses' ? 'group-tab-active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            💰 Expenses &amp; Balances
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chat'}
            className={`group-tab-item ${activeTab === 'chat' ? 'group-tab-active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            💬 Group Chat
          </button>
        </div>
      )}

      {/* Non-Member Banner Warning */}
      {!isMember && (
        <div className="non-member-banner" role="alert">
          <div className="non-member-info">
            <span className="warning-icon">🔒</span>
            <div>
              <strong>You are not a member of this group yet.</strong>
              <p>Join this group to access member expenses, add food bills, and chat in real-time.</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleJoinGroup}
            disabled={joining}
          >
            {joining ? 'Joining...' : 'Join Group Now'}
          </button>
        </div>
      )}

      {/* Group Header Card */}
      <div className="group-header-card">
        <div className="group-header-info">
          <div className="group-meta-row">
            <span className="group-id-badge">Group #{group.id}</span>
            <span className="creator-info">Admin: {group.creator_name || 'Member'}</span>
            {isMember && <span className="member-status-pill">✓ Member</span>}
          </div>
          <h2 className="active-group-title">{group.name}</h2>
          {group.description && <p className="active-group-desc">{group.description}</p>}

          {(group.restaurant_name || group.cuisine_type || group.restaurant_location || group.meetup_date) && (
            <div className="group-meetup-details-grid">
              {group.restaurant_name && (
                <div className="meetup-detail-item">
                  <span className="meetup-detail-label">🍽️ Restaurant / Food</span>
                  <strong className="meetup-detail-value">{group.restaurant_name}</strong>
                </div>
              )}
              {group.cuisine_type && (
                <div className="meetup-detail-item">
                  <span className="meetup-detail-label">🥘 Cuisine</span>
                  <strong className="meetup-detail-value">{group.cuisine_type}</strong>
                </div>
              )}
              {group.restaurant_location && (
                <div className="meetup-detail-item">
                  <span className="meetup-detail-label">📍 Location</span>
                  <strong className="meetup-detail-value">{group.restaurant_location}</strong>
                </div>
              )}
              {(group.meetup_date || group.meetup_time) && (
                <div className="meetup-detail-item">
                  <span className="meetup-detail-label">📅 Meetup Date &amp; Time</span>
                  <strong className="meetup-detail-value">
                    {group.meetup_date || 'TBD'} {group.meetup_time ? `at ${group.meetup_time}` : ''}
                  </strong>
                </div>
              )}
              <div className="meetup-detail-item">
                <span className="meetup-detail-label">👥 Members</span>
                <strong className="meetup-detail-value">
                  {members.length} / {group.max_members || 4} max
                </strong>
              </div>
              {Number(group.estimated_cost) > 0 && (
                <div className="meetup-detail-item">
                  <span className="meetup-detail-label">💵 Est. Cost / Person</span>
                  <strong className="meetup-detail-value">₹{Number(group.estimated_cost).toFixed(2)}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="group-header-actions">
          {isMember && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddExpense(true)}
            >
              + Add Food Expense
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Views */}
      {activeTab === 'chat' && isMember ? (
        <div className="group-chat-tab-view">
          <GroupChat
            groupId={group.id}
            groupName={group.name}
            members={members}
          />
        </div>
      ) : (
        <>
          {/* Stat Cards Row */}
          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-icon">💰</span>
              <span className="stat-label">Total Expenses</span>
              <span className="stat-value">
                ₹{totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="stat-caption">{expenses.length} expense{expenses.length !== 1 ? 's' : ''} recorded</span>
            </div>

            <div className="stat-card">
              <span className="stat-icon">👥</span>
              <span className="stat-label">Group Members</span>
              <span className="stat-value">{members.length}</span>
              <span className="stat-caption">{members.map((m) => m.name.split(' ')[0]).join(', ')}</span>
            </div>

            <div className="stat-card highlight">
              <span className="stat-icon">⚖️</span>
              <span className="stat-label">Each Person's Share</span>
              <span className="stat-value">
                ₹{fairShare.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="stat-caption">Equal split across {members.length} member{members.length !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Two Column Grid: Balances + Expenses */}
          <div className="group-content-grid">
            <div className="content-col balances-col">
              <BalanceBreakdown
                groupMembers={members}
                groupExpenses={expenses}
                currentUserId={user?.id}
              />
            </div>

            <div className="content-col expenses-col">
              <ExpenseList
                expenses={expenses}
                onOpenAddExpense={() => setShowAddExpense(true)}
                onExpenseUpdated={fetchGroupData}
              />
            </div>
          </div>
        </>
      )}

      {/* Add Expense Modal */}
      {isMember && (
        <AddExpenseModal
          isOpen={showAddExpense}
          onClose={() => setShowAddExpense(false)}
          groupId={group.id}
          groupMembers={members}
          currentUserId={user?.id}
          onExpenseAdded={fetchGroupData}
        />
      )}
    </div>
  );
}
