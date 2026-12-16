import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGroups } from '../hooks/useGroups';
import { useAuth } from '../hooks/useAuth';

export default function GroupsListPage() {
  const { myGroups, allGroups, loading, fetchUserGroups, joinGroup } = useGroups();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('my-groups');
  const [searchTerm, setSearchTerm] = useState('');
  const [joiningId, setJoiningId] = useState(null);

  const filteredMyGroups = myGroups.filter(g =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (g.description && g.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredAllGroups = allGroups.filter(g =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (g.description && g.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleQuickJoin = async (groupId) => {
    setJoiningId(groupId);
    try {
      await joinGroup(groupId);
      setActiveTab('my-groups');
      navigate(`/groups/${groupId}`);
    } catch {
      // Error handled in GroupContext
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="groups-page">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">Food Expense Groups</h2>
          <p className="page-subtitle">Collaborate with friends to split food orders equally</p>
        </div>
        <div className="page-header-actions">
          <Link to="/groups/create" className="btn btn-primary">
            + Create Group
          </Link>
          <Link to="/groups/join" className="btn btn-secondary">
            🔗 Join Group
          </Link>
        </div>
      </div>

      {/* Tabs & Search Filter */}
      <div className="groups-filter-bar">
        <div className="tabs-pill-group">
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === 'my-groups' ? 'tab-pill-active' : ''}`}
            onClick={() => setActiveTab('my-groups')}
          >
            My Groups ({myGroups.length})
          </button>
          <button
            type="button"
            className={`tab-pill-btn ${activeTab === 'all-groups' ? 'tab-pill-active' : ''}`}
            onClick={() => setActiveTab('all-groups')}
          >
            Explore Public Groups ({allGroups.length})
          </button>
        </div>

        <div className="search-input-wrapper">
          <input
            type="text"
            placeholder="🔍 Search groups by name or topic..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input search-input"
          />
        </div>
      </div>

      {/* Group Cards Grid */}
      {loading ? (
        <div className="loading-box">
          <span className="spinner-border spinner-border-sm"></span> Loading groups...
        </div>
      ) : activeTab === 'my-groups' ? (
        filteredMyGroups.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon">👥</div>
            <h4>{searchTerm ? 'No matching groups found' : 'No groups joined yet'}</h4>
            <p>
              {searchTerm
                ? 'Try searching with different keywords.'
                : 'Create your first food group or explore available public groups.'}
            </p>
            <div className="empty-actions">
              <Link to="/groups/create" className="btn btn-primary btn-sm">
                Create First Group
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActiveTab('all-groups')}
              >
                Browse Public Groups
              </button>
            </div>
          </div>
        ) : (
          <div className="groups-grid">
            {filteredMyGroups.map((grp) => (
              <div
                key={grp.id}
                className="group-card"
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
                {(grp.restaurant_name || grp.meetup_date) && (
                  <div className="group-card-meetup-mini">
                    {grp.restaurant_name && <span>🍽️ {grp.restaurant_name} ({grp.cuisine_type || 'Food'})</span>}
                    {grp.meetup_date && <span>📅 {grp.meetup_date} {grp.meetup_time}</span>}
                  </div>
                )}
                <div className="group-card-footer">
                  <span className="stat-pill">👥 {grp.member_count}/{grp.max_members || 4}</span>
                  <span className="stat-pill highlight">₹{Number(grp.total_expenses || 0).toLocaleString('en-IN')} total</span>
                </div>
                <div className="group-card-action">
                  <span>Open Group & Expenses ➔</span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Explore All Groups Tab */
        filteredAllGroups.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon">🔍</div>
            <h4>No public groups found</h4>
            <p>Be the pioneer! Create a new campus food group for your hostel or branch.</p>
            <Link to="/groups/create" className="btn btn-primary btn-sm">
              Create Group
            </Link>
          </div>
        ) : (
          <div className="groups-grid">
            {filteredAllGroups.map((grp) => {
              const isAlreadyMember = myGroups.some((mg) => mg.id === grp.id);

              return (
                <div key={grp.id} className="group-card explore-group-card">
                  <div className="group-card-header">
                    <span className="group-id-tag">Code: #{grp.id}</span>
                    <span className="creator-info">By {grp.creator_name || 'Member'}</span>
                  </div>
                  <h4 className="group-title">{grp.name}</h4>
                  <p className="group-desc">{grp.description || 'No description provided.'}</p>
                  {(grp.restaurant_name || grp.restaurant_location || grp.meetup_date) && (
                    <div className="group-card-meetup-mini">
                      {grp.restaurant_name && <span>🍽️ {grp.restaurant_name} ({grp.cuisine_type || 'Food'})</span>}
                      {grp.restaurant_location && <span>📍 {grp.restaurant_location}</span>}
                      {(grp.meetup_date || grp.meetup_time) && <span>📅 {grp.meetup_date} {grp.meetup_time}</span>}
                      {Number(grp.estimated_cost) > 0 && <span>💵 Est. ₹{Number(grp.estimated_cost).toFixed(0)}/person</span>}
                    </div>
                  )}
                  <div className="group-card-footer">
                    <span className="stat-pill">👥 {grp.member_count}/{grp.max_members || 4}</span>
                    {isAlreadyMember ? (
                      <span className="badge badge-neutral">Already a Member</span>
                    ) : (
                      <div className="group-explore-actions">
                        <Link to={`/groups/${grp.id}`} className="btn btn-outline btn-xs">
                          View
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={joiningId === grp.id}
                          onClick={() => handleQuickJoin(grp.id)}
                        >
                          {joiningId === grp.id ? 'Joining...' : 'Join Group'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
