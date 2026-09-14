// SplitBite - Food Expense-Sharing Application
// Frontend React Application (App.jsx)
// "Share the food. Split the cost."

import React, { useState, useEffect } from 'react';
import './App.css';

export default function App() {
  // Navigation & User State
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('splitbite_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [currentScreen, setCurrentScreen] = useState(() => {
    const savedUser = localStorage.getItem('splitbite_user');
    const savedGroup = localStorage.getItem('splitbite_group_id');
    if (!savedUser) return 'login';
    if (savedGroup) return 'group-details';
    return 'dashboard';
  });

  // Auth Form State
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Dashboard / Groups State
  const [myGroups, setMyGroups] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showJoinGroupModal, setShowJoinGroupModal] = useState(false);

  // Create Group Form
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [groupActionError, setGroupActionError] = useState('');

  // Join Group Form
  const [joinGroupId, setJoinGroupId] = useState('');

  // Active Group Details State
  const [activeGroupId, setActiveGroupId] = useState(() => {
    return localStorage.getItem('splitbite_group_id') ? Number(localStorage.getItem('splitbite_group_id')) : null;
  });
  const [activeGroup, setActiveGroup] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupExpenses, setGroupExpenses] = useState([]);
  const [loadingGroupDetails, setLoadingGroupDetails] = useState(false);

  // Add Expense Form & Modal State
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expensePaidBy, setExpensePaidBy] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expenseError, setExpenseError] = useState('');

  // Notification / Toast
  const [toastMessage, setToastMessage] = useState('');

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3500);
  }

  // Persist user & active group in localStorage for seamless refresh
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('splitbite_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('splitbite_user');
      localStorage.removeItem('splitbite_group_id');
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeGroupId) {
      localStorage.setItem('splitbite_group_id', String(activeGroupId));
    } else {
      localStorage.removeItem('splitbite_group_id');
    }
  }, [activeGroupId]);

  // Load user groups when on dashboard or when currentUser changes
  useEffect(() => {
    if (currentUser) {
      fetchUserGroups();
    }
  }, [currentUser]);

  // Load group details when activeGroupId changes
  useEffect(() => {
    if (currentUser && activeGroupId) {
      fetchGroupDetails(activeGroupId);
    }
  }, [currentUser, activeGroupId]);

  // API Call: Fetch groups user is a member of
  async function fetchUserGroups() {
    if (!currentUser) return;
    setLoadingGroups(true);
    try {
      const res = await fetch(`/api/users/${currentUser.id}/groups`);
      if (res.ok) {
        const data = await res.json();
        setMyGroups(data);
      }
    } catch (err) {
      console.error('Error loading user groups:', err);
    } finally {
      setLoadingGroups(false);
    }
  }

  // API Call: Fetch all groups (for browse/join)
  async function fetchAllGroups() {
    try {
      const res = await fetch('/api/groups');
      if (res.ok) {
        const data = await res.json();
        setAllGroups(data);
      }
    } catch (err) {
      console.error('Error loading all groups:', err);
    }
  }

  // API Call: Fetch full details for a group
  async function fetchGroupDetails(groupId) {
    setLoadingGroupDetails(true);
    try {
      // 1. Group info
      const groupRes = await fetch(`/api/groups/${groupId}`);
      if (groupRes.ok) {
        const groupData = await groupRes.json();
        setActiveGroup(groupData);
      } else {
        showToast('Group not found');
        handleBackToDashboard();
        return;
      }

      // 2. Members
      const membersRes = await fetch(`/api/groups/${groupId}/members`);
      if (membersRes.ok) {
        const membersData = await membersRes.json();
        setGroupMembers(membersData);
        // Default expense payer to current user if they are a member, otherwise first member
        if (membersData.length > 0) {
          const isCurrentInGroup = membersData.some(m => m.id === currentUser.id);
          setExpensePaidBy(isCurrentInGroup ? String(currentUser.id) : String(membersData[0].id));
        }
      }

      // 3. Expenses
      const expRes = await fetch(`/api/groups/${groupId}/expenses`);
      if (expRes.ok) {
        const expData = await expRes.json();
        setGroupExpenses(expData);
      }
    } catch (err) {
      console.error('Error loading group details:', err);
    } finally {
      setLoadingGroupDetails(false);
    }
  }

  // Handler: Login
  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!authEmail.trim() || !authPassword) {
      setAuthError('Please enter both email and password.');
      return;
    }

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim(), password: authPassword })
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Failed to login');
        return;
      }

      setCurrentUser(data.user);
      setCurrentScreen('dashboard');
      showToast(`Welcome back, ${data.user.name}!`);
      setAuthEmail('');
      setAuthPassword('');
    } catch (err) {
      setAuthError('Server error. Please ensure backend is running.');
    }
  }

  // Handler: Signup
  async function handleSignup(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!authName.trim() || !authEmail.trim() || !authPassword) {
      setAuthError('Please fill out all fields.');
      return;
    }

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Signup failed');
        return;
      }

      setAuthSuccess('Account created successfully! Please log in.');
      setAuthName('');
      setCurrentScreen('login');
      showToast('Registration successful! You can now log in.');
    } catch (err) {
      setAuthError('Server error. Please ensure backend is running.');
    }
  }

  // Handler: Logout
  function handleLogout() {
    setCurrentUser(null);
    setActiveGroupId(null);
    setActiveGroup(null);
    setMyGroups([]);
    setCurrentScreen('login');
    showToast('Logged out successfully.');
  }

  // Handler: Create Group
  async function handleCreateGroup(e) {
    e.preventDefault();
    setGroupActionError('');

    if (!newGroupName.trim()) {
      setGroupActionError('Please enter a group name.');
      return;
    }

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newGroupName.trim(),
          description: newGroupDesc.trim(),
          created_by: currentUser.id
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setGroupActionError(data.error || 'Failed to create group');
        return;
      }

      setShowCreateGroupModal(false);
      setNewGroupName('');
      setNewGroupDesc('');
      showToast(`Group "${data.group.name}" created!`);
      
      // Refresh groups list and open the new group immediately
      await fetchUserGroups();
      openGroup(data.group.id);
    } catch (err) {
      setGroupActionError('Server error. Failed to create group.');
    }
  }

  // Handler: Join Group
  async function handleJoinGroup(e, targetGroupId = null) {
    if (e) e.preventDefault();
    setGroupActionError('');

    const gId = targetGroupId || joinGroupId;
    if (!gId) {
      setGroupActionError('Please enter a valid Group ID.');
      return;
    }

    try {
      const res = await fetch(`/api/groups/${gId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id })
      });
      const data = await res.json();

      if (!res.ok) {
        setGroupActionError(data.error || 'Failed to join group');
        return;
      }

      setShowJoinGroupModal(false);
      setJoinGroupId('');
      showToast(data.message || 'Joined group successfully!');
      
      // Refresh user's groups and open joined group
      await fetchUserGroups();
      openGroup(Number(gId));
    } catch (err) {
      setGroupActionError('Server error. Failed to join group.');
    }
  }

  // Handler: Open Group
  function openGroup(groupId) {
    setActiveGroupId(groupId);
    setCurrentScreen('group-details');
  }

  // Handler: Back to Dashboard
  function handleBackToDashboard() {
    setActiveGroupId(null);
    setActiveGroup(null);
    setCurrentScreen('dashboard');
    fetchUserGroups();
  }

  // Handler: Add Expense
  async function handleAddExpense(e) {
    e.preventDefault();
    setExpenseError('');

    if (!expenseDesc.trim()) {
      setExpenseError('Please enter what this expense was for.');
      return;
    }

    const numAmount = parseFloat(expenseAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setExpenseError('Please enter a valid amount greater than ₹0.');
      return;
    }

    if (!expensePaidBy) {
      setExpenseError('Please select who paid for this expense.');
      return;
    }

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group_id: activeGroupId,
          description: expenseDesc.trim(),
          amount: numAmount,
          paid_by: Number(expensePaidBy),
          date: expenseDate || new Date().toISOString().split('T')[0]
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setExpenseError(data.error || 'Failed to add expense');
        return;
      }

      setShowAddExpenseModal(false);
      setExpenseDesc('');
      setExpenseAmount('');
      setExpenseDate(new Date().toISOString().split('T')[0]);
      showToast('Food expense added successfully!');

      // Refresh group details to update expense list and equal split balances
      fetchGroupDetails(activeGroupId);
    } catch (err) {
      setExpenseError('Server error. Failed to add expense.');
    }
  }

  // =========================================================
  // EQUAL SPLITTING AND BALANCE CALCULATION LOGIC
  // =========================================================
  // 1. Total expense of group
  const totalExpense = groupExpenses.reduce((sum, item) => sum + Number(item.amount), 0);

  // 2. Member count
  const memberCount = groupMembers.length;

  // 3. Each person's fair share
  const fairShare = memberCount > 0 ? (totalExpense / memberCount) : 0;

  // 4. Calculate for each member: total paid and net balance
  // netBalance = totalPaid - fairShare
  // If netBalance > 0: member receives money back
  // If netBalance < 0: member owes money
  const memberBalances = groupMembers.map(member => {
    const totalPaidByMember = groupExpenses
      .filter(exp => Number(exp.paid_by) === Number(member.id))
      .reduce((sum, exp) => sum + Number(exp.amount), 0);

    const netBalance = totalPaidByMember - fairShare;

    return {
      ...member,
      totalPaid: totalPaidByMember,
      fairShare: fairShare,
      netBalance: netBalance
    };
  });

  // Calculate settlement transactions (who owes who)
  function getSettlementSuggestions() {
    if (memberCount <= 1 || totalExpense === 0) return [];

    // Clone balances for greedy debt settling
    const debtors = []; // owes money (net < 0)
    const creditors = []; // receives money (net > 0)

    memberBalances.forEach(m => {
      const roundedNet = Math.round(m.netBalance * 100) / 100;
      if (roundedNet < -0.01) {
        debtors.push({ name: m.name, id: m.id, amount: Math.abs(roundedNet) });
      } else if (roundedNet > 0.01) {
        creditors.push({ name: m.name, id: m.id, amount: roundedNet });
      }
    });

    const settlements = [];
    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const payAmount = Math.min(debtor.amount, creditor.amount);

      if (payAmount > 0.01) {
        settlements.push({
          from: debtor.name,
          to: creditor.name,
          amount: payAmount.toFixed(2)
        });
      }

      debtor.amount -= payAmount;
      creditor.amount -= payAmount;

      if (debtor.amount <= 0.01) i++;
      if (creditor.amount <= 0.01) j++;
    }

    return settlements;
  }

  const settlements = getSettlementSuggestions();

  // =========================================================
  // RENDER SCREENS
  // =========================================================

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notification">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Global App Header (when logged in) */}
      {currentUser && (
        <header className="app-header">
          <div className="header-brand" onClick={handleBackToDashboard} role="button" tabIndex={0}>
            <span className="brand-logo">🍕</span>
            <div>
              <h1 className="brand-title">SplitBite</h1>
              <p className="brand-tagline">Share the food. Split the cost.</p>
            </div>
          </div>

          <div className="header-user-actions">
            <div className="user-badge">
              <span className="user-avatar">{currentUser.name.charAt(0).toUpperCase()}</span>
              <div className="user-meta">
                <span className="user-name">{currentUser.name}</span>
                <span className="user-email">{currentUser.email}</span>
              </div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={handleLogout} title="Sign out">
              Log Out
            </button>
          </div>
        </header>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="main-content">
        {/* =================================================== */}
        {/* SCREEN 1: LOGIN */}
        {/* =================================================== */}
        {!currentUser && currentScreen === 'login' && (
          <div className="auth-wrapper">
            <div className="auth-card">
              <div className="auth-header">
                <div className="auth-logo-icon">🍕</div>
                <h1 className="auth-title">SplitBite</h1>
                <p className="auth-subtitle">Share the food. Split the cost.</p>
                <div className="auth-tag">College Food Expense Sharing</div>
              </div>

              {authError && <div className="alert alert-danger">{authError}</div>}
              {authSuccess && <div className="alert alert-success">{authSuccess}</div>}

              <form onSubmit={handleLogin} className="auth-form">
                <div className="form-group">
                  <label htmlFor="login-email">Email Address</label>
                  <input
                    id="login-email"
                    type="email"
                    placeholder="e.g. rahul@college.edu"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-block">
                  Log In
                </button>
              </form>

              <div className="auth-footer">
                <span>Don't have an account? </span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setAuthError('');
                    setAuthSuccess('');
                    setCurrentScreen('signup');
                  }}
                >
                  Create account
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 2: SIGNUP */}
        {/* =================================================== */}
        {!currentUser && currentScreen === 'signup' && (
          <div className="auth-wrapper">
            <div className="auth-card">
              <div className="auth-header">
                <div className="auth-logo-icon">🍕</div>
                <h1 className="auth-title">SplitBite</h1>
                <p className="auth-subtitle">Share the food. Split the cost.</p>
                <h2 className="auth-heading">Create an Account</h2>
              </div>

              {authError && <div className="alert alert-danger">{authError}</div>}

              <form onSubmit={handleSignup} className="auth-form">
                <div className="form-group">
                  <label htmlFor="signup-name">Full Name</label>
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="signup-email">Email Address</label>
                  <input
                    id="signup-email"
                    type="email"
                    placeholder="e.g. rahul@college.edu"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="signup-password">Password</label>
                  <input
                    id="signup-password"
                    type="password"
                    placeholder="Choose a password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-block">
                  Sign Up
                </button>
              </form>

              <div className="auth-footer">
                <span>Already have an account? </span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setAuthError('');
                    setAuthSuccess('');
                    setCurrentScreen('login');
                  }}
                >
                  Log in
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 3: DASHBOARD */}
        {/* =================================================== */}
        {currentUser && currentScreen === 'dashboard' && (
          <div className="dashboard-view">
            {/* Hero / Quick Action Bar */}
            <div className="dashboard-hero">
              <div className="hero-content">
                <h2>Welcome, {currentUser.name}! 👋</h2>
                <p>Track food expenses with friends, split bills equally, and settle balances easily.</p>
              </div>

              <div className="hero-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setGroupActionError('');
                    setShowCreateGroupModal(true);
                  }}
                >
                  + Create Group
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setGroupActionError('');
                    fetchAllGroups();
                    setShowJoinGroupModal(true);
                  }}
                >
                  🔗 Join Group
                </button>
              </div>
            </div>

            {/* My Groups Section */}
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3 className="section-title">My Groups</h3>
                  <p className="section-subtitle">Groups you are currently participating in</p>
                </div>
                <button className="btn btn-outline btn-sm" onClick={fetchUserGroups} title="Refresh groups">
                  🔄 Refresh
                </button>
              </div>

              {loadingGroups ? (
                <div className="loading-box">Loading your groups...</div>
              ) : myGroups.length === 0 ? (
                <div className="empty-state-card">
                  <div className="empty-icon">🍕</div>
                  <h4>No groups found</h4>
                  <p>You haven't created or joined any food expense groups yet.</p>
                  <div className="empty-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setShowCreateGroupModal(true)}
                    >
                      Create First Group
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        fetchAllGroups();
                        setShowJoinGroupModal(true);
                      }}
                    >
                      Join Existing Group
                    </button>
                  </div>
                </div>
              ) : (
                <div className="groups-grid">
                  {myGroups.map(grp => (
                    <div
                      key={grp.id}
                      className="group-card"
                      onClick={() => openGroup(grp.id)}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="group-card-header">
                        <span className="group-id-tag">Group #{grp.id}</span>
                        {grp.created_by === currentUser.id && (
                          <span className="creator-badge">Creator</span>
                        )}
                      </div>

                      <h4 className="group-title">{grp.name}</h4>
                      <p className="group-desc">{grp.description || 'No description provided.'}</p>

                      <div className="group-card-footer">
                        <div className="stat-pill">
                          <span>👥 {grp.member_count} member{grp.member_count !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="stat-pill highlight">
                          <span>₹{Number(grp.total_expenses || 0).toLocaleString('en-IN')} total</span>
                        </div>
                      </div>

                      <div className="group-card-action">
                        <span>Open Group & Expenses ➔</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 6: GROUP EXPENSE PAGE */}
        {/* =================================================== */}
        {currentUser && currentScreen === 'group-details' && (
          <div className="group-details-view">
            {/* Top Navigation */}
            <div className="group-nav-bar">
              <button className="btn btn-outline btn-sm" onClick={handleBackToDashboard}>
                ← Back to Dashboard
              </button>
              <div className="group-quick-code">
                <span>Share Group Code:</span>
                <strong>#{activeGroupId}</strong>
              </div>
            </div>

            {loadingGroupDetails ? (
              <div className="loading-box">Loading group expenses and balances...</div>
            ) : activeGroup ? (
              <>
                {/* Group Details Header */}
                <div className="group-header-card">
                  <div className="group-header-info">
                    <div className="group-meta-row">
                      <span className="group-id-badge">ID #{activeGroup.id}</span>
                      <span className="creator-info">Created by {activeGroup.creator_name || 'Admin'}</span>
                    </div>
                    <h2 className="active-group-title">{activeGroup.name}</h2>
                    {activeGroup.description && (
                      <p className="active-group-desc">{activeGroup.description}</p>
                    )}
                  </div>

                  <div className="group-header-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setExpenseError('');
                        setShowAddExpenseModal(true);
                      }}
                    >
                      + Add Food Expense
                    </button>
                  </div>
                </div>

                {/* Stat Cards */}
                <div className="stats-row">
                  <div className="stat-card">
                    <span className="stat-icon">💰</span>
                    <span className="stat-label">Total Expenses</span>
                    <span className="stat-value">₹{totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    <span className="stat-caption">{groupExpenses.length} expense{groupExpenses.length !== 1 ? 's' : ''} recorded</span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-icon">👥</span>
                    <span className="stat-label">Group Members</span>
                    <span className="stat-value">{memberCount}</span>
                    <span className="stat-caption">{groupMembers.map(m => m.name.split(' ')[0]).join(', ')}</span>
                  </div>

                  <div className="stat-card highlight">
                    <span className="stat-icon">⚖️</span>
                    <span className="stat-label">Each Person's Share</span>
                    <span className="stat-value">₹{fairShare.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    <span className="stat-caption">Equal split across {memberCount} member{memberCount !== 1 ? 's' : ''}</span>
                  </div>
                </div>

                {/* Two Column Layout: Balances & Expenses */}
                <div className="group-content-grid">
                  {/* Left Column: Member Balances & Equal Split */}
                  <div className="content-col balances-col">
                    <div className="card">
                      <div className="card-header">
                        <div>
                          <h4 className="card-title">Equal Split Balances</h4>
                          <p className="card-subtitle">Who paid, each share, and who owes what</p>
                        </div>
                      </div>

                      {/* Balances List */}
                      <div className="balances-list">
                        {memberBalances.map(m => {
                          const isCurrentUser = m.id === currentUser.id;
                          const net = m.netBalance;
                          const owes = net < -0.01;
                          const receives = net > 0.01;

                          return (
                            <div key={m.id} className={`balance-item ${isCurrentUser ? 'current-user-item' : ''}`}>
                              <div className="member-avatar">
                                {m.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="member-info">
                                <div className="member-name-row">
                                  <span className="member-name">{m.name}</span>
                                  {isCurrentUser && <span className="you-tag">You</span>}
                                </div>
                                <div className="member-subtext">
                                  <span>Paid: ₹{m.totalPaid.toFixed(2)}</span>
                                  <span className="bullet-sep">•</span>
                                  <span>Share: ₹{m.fairShare.toFixed(2)}</span>
                                </div>
                              </div>
                              <div className="balance-status-tag">
                                {receives ? (
                                  <span className="badge badge-success">
                                    Receives ₹{net.toFixed(2)}
                                  </span>
                                ) : owes ? (
                                  <span className="badge badge-danger">
                                    Owes ₹{Math.abs(net).toFixed(2)}
                                  </span>
                                ) : (
                                  <span className="badge badge-neutral">
                                    Settled (₹0.00)
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Summary Settlement Suggestions */}
                      {settlements.length > 0 && (
                        <div className="settlement-box">
                          <h5 className="settlement-title">💡 How to Settle:</h5>
                          <ul className="settlement-list">
                            {settlements.map((s, idx) => (
                              <li key={idx} className="settlement-item">
                                <strong>{s.from}</strong> owes <strong>{s.to}</strong> ₹{s.amount}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Expenses List */}
                  <div className="content-col expenses-col">
                    <div className="card">
                      <div className="card-header">
                        <div>
                          <h4 className="card-title">Expense History</h4>
                          <p className="card-subtitle">Food orders and shared bills</p>
                        </div>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setExpenseError('');
                            setShowAddExpenseModal(true);
                          }}
                        >
                          + Add Expense
                        </button>
                      </div>

                      {groupExpenses.length === 0 ? (
                        <div className="empty-expenses">
                          <div className="empty-food-icon">🍔</div>
                          <h5>No expenses recorded yet</h5>
                          <p>Add the first food order to start splitting with the group!</p>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setExpenseError('');
                              setShowAddExpenseModal(true);
                            }}
                          >
                            Add First Expense
                          </button>
                        </div>
                      ) : (
                        <div className="expenses-list">
                          {groupExpenses.map(exp => (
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
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="alert alert-danger">Group details could not be loaded.</div>
            )}
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 4: CREATE GROUP MODAL */}
        {/* =================================================== */}
        {showCreateGroupModal && (
          <div className="modal-backdrop" onClick={() => setShowCreateGroupModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Create New Food Group</h3>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowCreateGroupModal(false)}
                >
                  ✕
                </button>
              </div>

              {groupActionError && <div className="alert alert-danger">{groupActionError}</div>}

              <form onSubmit={handleCreateGroup} className="modal-form">
                <div className="form-group">
                  <label htmlFor="grp-name">Group Name *</label>
                  <input
                    id="grp-name"
                    type="text"
                    placeholder="e.g. Pizza & Biryani Squad, Hostel Flat 302"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="grp-desc">Description (Optional)</label>
                  <input
                    id="grp-desc"
                    type="text"
                    placeholder="e.g. Food orders, snacks, and weekend party splittings"
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                  />
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setShowCreateGroupModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Group
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 5: JOIN GROUP MODAL */}
        {/* =================================================== */}
        {showJoinGroupModal && (
          <div className="modal-backdrop" onClick={() => setShowJoinGroupModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Join a Food Group</h3>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowJoinGroupModal(false)}
                >
                  ✕
                </button>
              </div>

              {groupActionError && <div className="alert alert-danger">{groupActionError}</div>}

              {/* Join by ID Form */}
              <form onSubmit={handleJoinGroup} className="modal-form">
                <div className="form-group">
                  <label htmlFor="join-id">Enter Group ID / Code</label>
                  <div className="input-group">
                    <input
                      id="join-id"
                      type="number"
                      placeholder="e.g. 1"
                      value={joinGroupId}
                      onChange={(e) => setJoinGroupId(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-primary">
                      Join
                    </button>
                  </div>
                </div>
              </form>

              {/* Available Public Groups list */}
              <div className="available-groups-section">
                <h5 className="available-title">Available Groups to Join:</h5>
                {allGroups.length === 0 ? (
                  <p className="no-groups-hint">No other groups found.</p>
                ) : (
                  <div className="available-groups-list">
                    {allGroups.map(g => {
                      const isAlreadyMember = myGroups.some(mg => mg.id === g.id);
                      return (
                        <div key={g.id} className="available-group-item">
                          <div>
                            <strong>{g.name}</strong> <span className="text-muted">(ID: #{g.id})</span>
                            <div className="available-group-sub">
                              <span>By {g.creator_name || 'Member'}</span>
                              <span className="bullet-sep">•</span>
                              <span>{g.member_count} member{g.member_count !== 1 ? 's' : ''}</span>
                            </div>
                          </div>
                          <div>
                            {isAlreadyMember ? (
                              <span className="badge badge-neutral">Joined</span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={(e) => handleJoinGroup(e, g.id)}
                              >
                                Join Group
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowJoinGroupModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================== */}
        {/* SCREEN 7: ADD EXPENSE MODAL */}
        {/* =================================================== */}
        {showAddExpenseModal && (
          <div className="modal-backdrop" onClick={() => setShowAddExpenseModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add Food Expense</h3>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowAddExpenseModal(false)}
                >
                  ✕
                </button>
              </div>

              {expenseError && <div className="alert alert-danger">{expenseError}</div>}

              <form onSubmit={handleAddExpense} className="modal-form">
                <div className="form-group">
                  <label htmlFor="exp-desc">Food Item / Description *</label>
                  <input
                    id="exp-desc"
                    type="text"
                    placeholder="e.g. 2 Large Pizzas & Garlic Bread, Subway Lunch"
                    value={expenseDesc}
                    onChange={(e) => setExpenseDesc(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="exp-amount">Amount (₹) *</label>
                  <input
                    id="exp-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 600"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="exp-paidby">Who Paid? *</label>
                  <select
                    id="exp-paidby"
                    value={expensePaidBy}
                    onChange={(e) => setExpensePaidBy(e.target.value)}
                    required
                  >
                    {groupMembers.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.id === currentUser.id ? '(You)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="exp-date">Date *</label>
                  <input
                    id="exp-date"
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    required
                  />
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setShowAddExpenseModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add Expense
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
