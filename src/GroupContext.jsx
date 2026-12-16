import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { groupsApi } from '../services/api';
import { getSocket } from '../services/socket';
import { AuthContext } from './AuthContext';
import { NotificationContext } from './NotificationContext';

export const GroupContext = createContext(null);

export function GroupProvider({ children }) {
  const { user } = useContext(AuthContext);
  const { showToast } = useContext(NotificationContext) || {};
  const [myGroups, setMyGroups] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchUserGroups = useCallback(async () => {
    if (!user) {
      setMyGroups([]);
      return;
    }
    setLoading(true);
    try {
      const data = await groupsApi.getUserGroups(user.id);
      setMyGroups(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchAllGroups = useCallback(async () => {
    try {
      const data = await groupsApi.getAll();
      setAllGroups(data);
    } catch (err) {
      console.error('Failed to fetch all groups:', err);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchUserGroups();
      fetchAllGroups();
    } else {
      setMyGroups([]);
      setAllGroups([]);
    }
  }, [user, fetchUserGroups, fetchAllGroups]);

  // Real-time in-app notifications for group join, new expense, and group messages
  useEffect(() => {
    if (!user || myGroups.length === 0) return;

    const socket = getSocket(user);

    const joinAllUserRooms = () => {
      myGroups.forEach((g) => {
        socket.emit('join_group', { groupId: Number(g.id), userId: user.id });
      });
    };

    if (socket.connected) {
      joinAllUserRooms();
    }
    socket.on('connect', joinAllUserRooms);

    const handleGroupNotification = (payload) => {
      if (!payload || Number(payload.actorId) === Number(user.id)) return;
      if (showToast) {
        showToast(payload.message, payload.type || 'info');
      }
    };

    const handleNewMessage = (msg) => {
      if (!msg || Number(msg.senderId) === Number(user.id)) return;
      if (showToast) {
        const preview = msg.message.length > 45 ? msg.message.slice(0, 45) + '...' : msg.message;
        showToast(`💬 ${msg.senderName}: ${preview}`, 'info');
      }
    };

    socket.on('group_notification', handleGroupNotification);
    socket.on('new_message', handleNewMessage);

    return () => {
      socket.off('connect', joinAllUserRooms);
      socket.off('group_notification', handleGroupNotification);
      socket.off('new_message', handleNewMessage);
    };
  }, [user, myGroups, showToast]);

  const createGroup = async (groupDataOrName, description) => {
    if (!user) throw new Error('You must be logged in to create a group.');
    const payload = typeof groupDataOrName === 'object'
      ? { ...groupDataOrName, created_by: user.id }
      : { name: groupDataOrName, description, created_by: user.id };
    setLoading(true);
    try {
      const res = await groupsApi.create(payload);
      if (showToast) showToast(`Group "${res.group.name}" created!`, 'success');
      await fetchUserGroups();
      await fetchAllGroups();
      return res.group;
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const joinGroup = async (groupId) => {
    if (!user) throw new Error('You must be logged in to join a group.');
    setLoading(true);
    try {
      const res = await groupsApi.join(groupId, user.id);
      if (showToast) showToast(res.message || 'Joined group successfully!', 'success');
      await fetchUserGroups();
      await fetchAllGroups();
      return res;
    } catch (err) {
      if (err.message && err.message.includes('already a member')) {
        await fetchUserGroups();
        await fetchAllGroups();
      }
      if (showToast) showToast(err.message, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <GroupContext.Provider
      value={{
        myGroups,
        allGroups,
        loading,
        error,
        fetchUserGroups,
        fetchAllGroups,
        createGroup,
        joinGroup
      }}
    >
      {children}
    </GroupContext.Provider>
  );
}
