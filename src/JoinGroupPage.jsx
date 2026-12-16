import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGroups } from '../hooks/useGroups';
import Input from '../components/common/Input';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

export default function JoinGroupPage() {
  const { allGroups, myGroups, joinGroup, loading } = useGroups();
  const navigate = useNavigate();

  const [groupId, setGroupId] = useState('');
  const [error, setError] = useState('');
  const [generalError, setGeneralError] = useState('');

  const validate = () => {
    if (!groupId || !groupId.trim()) {
      setError('Please enter a valid Group Code or ID.');
      return false;
    }
    const num = Number(groupId.trim());
    if (isNaN(num) || num <= 0) {
      setError('Group ID must be a positive number.');
      return false;
    }
    setError('');
    return true;
  };

  const handleJoin = async (targetId) => {
    const idToJoin = targetId || groupId;
    setGeneralError('');

    if (!targetId && !validate()) return;

    try {
      await joinGroup(Number(idToJoin));
      navigate(`/groups/${idToJoin}`);
    } catch (err) {
      setGeneralError(err.message || 'Failed to join group.');
    }
  };

  return (
    <div className="single-form-page-container">
      <div className="card form-page-card">
        <div className="form-card-header">
          <Link to="/groups" className="back-link">
            ← Back to Groups
          </Link>
          <h2 className="form-card-title">Join a Food Group</h2>
          <p className="form-card-subtitle">
            Enter the unique group code shared by your friend or roommate to join their circle.
          </p>
        </div>

        <FormError message={generalError} onDismiss={() => setGeneralError('')} />

        {/* Join by ID Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleJoin();
          }}
          noValidate
          className="join-form-row"
        >
          <div className="flex-1">
            <Input
              id="join-group-id"
              label="Group Code / ID #"
              type="number"
              placeholder="e.g. 1"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              error={error}
              required
            />
          </div>
          <div className="join-btn-container">
            <LoadingButton
              type="submit"
              variant="primary"
              loading={loading}
            >
              Join with Code
            </LoadingButton>
          </div>
        </form>

        {/* Available Groups Direct Join */}
        <div className="available-groups-container mt-6">
          <h4 className="available-subtitle">Or Select from Active Campus Groups:</h4>
          {allGroups.length === 0 ? (
            <p className="text-muted text-sm italic">No other public groups found.</p>
          ) : (
            <div className="available-list">
              {allGroups.map((grp) => {
                const isMember = myGroups.some((mg) => mg.id === grp.id);

                return (
                  <div key={grp.id} className="available-item-row">
                    <div>
                      <strong>{grp.name}</strong>
                      <span className="group-code-tag ml-2">Code: #{grp.id}</span>
                      <div className="available-meta">
                        <span>By {grp.creator_name || 'Member'}</span>
                        <span className="bullet-sep">•</span>
                        <span>👥 {grp.member_count}/{grp.max_members || 4} members</span>
                        {Number(grp.estimated_cost) > 0 && (
                          <>
                            <span className="bullet-sep">•</span>
                            <span>₹{Number(grp.estimated_cost).toFixed(0)}/person</span>
                          </>
                        )}
                      </div>
                      {(grp.restaurant_name || grp.meetup_date || grp.restaurant_location) && (
                        <div className="available-meetup-preview">
                          {grp.restaurant_name && <span>🍽️ {grp.restaurant_name} ({grp.cuisine_type || 'Food'})</span>}
                          {grp.restaurant_location && <span>📍 {grp.restaurant_location}</span>}
                          {(grp.meetup_date || grp.meetup_time) && (
                            <span>📅 {grp.meetup_date} {grp.meetup_time}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="available-item-actions">
                      <Link to={`/groups/${grp.id}`} className="btn btn-outline btn-xs">
                        View Details
                      </Link>
                      {isMember ? (
                        <span className="badge badge-neutral">Joined</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={loading}
                          onClick={() => handleJoin(grp.id)}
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
      </div>
    </div>
  );
}
