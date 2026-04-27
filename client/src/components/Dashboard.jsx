import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '../api/client.js';

export default function Dashboard({ groups, activeListId, user, onSelectList, onRefresh, onNotify, onLogout }) {
  const [groupName, setGroupName] = useState('');
  const [listTitle, setListTitle] = useState('');
  const [inviteEmails, setInviteEmails] = useState({});
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedGroupId && groups[0]?.id) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  async function createGroup(event) {
    event.preventDefault();
    setError('');

    try {
      await api.post('/groups', { groupName });
      onNotify?.({
        title: 'Group created',
        message: `${groupName} is ready for shared grocery planning.`,
        type: 'success',
        icon: 'NEW'
      });
      setGroupName('');
      await onRefresh();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function createList(event) {
    event.preventDefault();
    setError('');

    try {
      const { data } = await api.post(`/groups/${selectedGroupId}/lists`, { title: listTitle });
      onNotify?.({
        title: 'List created',
        message: `${listTitle} was added to your kitchen dashboard.`,
        type: 'success',
        icon: 'LIST'
      });
      setListTitle('');
      await onRefresh();
      onSelectList(data.list.id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function inviteMember(event, groupId) {
    event.preventDefault();
    setError('');

    try {
      await api.post(`/groups/${groupId}/members`, { email: inviteEmails[groupId] });
      onNotify?.({
        title: 'Member added',
        message: `${inviteEmails[groupId]} can now collaborate on this group.`,
        type: 'success',
        icon: 'USER'
      });
      setInviteEmails((current) => ({ ...current, [groupId]: '' }));
      await onRefresh();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <aside className="dashboard app-sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark">G</div>
        <div>
          <strong>GroceryFlow</strong>
          <span>Realtime shopping</span>
        </div>
      </div>

      <div className="sidebar-user">
        <span>{user?.name?.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{user?.name}</strong>
          <small>{user?.email}</small>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Grocery groups and lists">
        <div className="nav-heading">
          <span>Groups and lists</span>
        </div>

        {groups.length === 0 ? (
          <p className="sidebar-empty">No groups yet. Create one below to start.</p>
        ) : (
          groups.map((group) => (
            <section key={group.id} className="nav-group">
              <div className="nav-group-title">
                <span>{group.groupName}</span>
                <small>{group.role}</small>
              </div>
              <div className="nav-list">
                {group.lists.map((list) => (
                  <button
                    key={list.id}
                    className={activeListId === list.id ? 'nav-list-item selected' : 'nav-list-item'}
                    type="button"
                    onClick={() => onSelectList(list.id)}
                  >
                    <span className="list-dot" />
                    {list.title}
                  </button>
                ))}
              </div>
              <form className="invite-form sidebar-inline-form" onSubmit={(event) => inviteMember(event, group.id)}>
                <input
                  value={inviteEmails[group.id] || ''}
                  onChange={(event) => setInviteEmails((current) => ({ ...current, [group.id]: event.target.value }))}
                  placeholder="Add member by email"
                  type="email"
                  required
                />
                <button type="submit">Invite</button>
              </form>
            </section>
          ))
        )}
      </nav>

      <div className="sidebar-actions">
        <details>
          <summary>Create group</summary>
          <form className="mini-form" onSubmit={createGroup}>
            <label>
              Group name
              <input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Weekend flatmates" required />
            </label>
            <button type="submit">Create group</button>
          </form>
        </details>

        {groups.length > 0 && (
          <details>
            <summary>Create list</summary>
            <form className="mini-form" onSubmit={createList}>
              <label>
                List title
                <input value={listTitle} onChange={(event) => setListTitle(event.target.value)} placeholder="Festival shopping" required />
              </label>
              <label>
                Group
                <select value={selectedGroupId} onChange={(event) => setSelectedGroupId(event.target.value)}>
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.groupName}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">Create list</button>
            </form>
          </details>
        )}
      </div>

      {error && <p className="error-message">{error}</p>}

      <button className="sidebar-logout" type="button" onClick={onLogout}>
        Logout
      </button>
    </aside>
  );
}
