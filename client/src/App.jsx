import { useEffect, useMemo, useState } from 'react';
import { api, getErrorMessage, setAuthToken } from './api/client.js';
import AuthCard from './components/AuthCard.jsx';
import Dashboard from './components/Dashboard.jsx';
import GroceryList from './components/GroceryList.jsx';
import NotificationCenter from './components/NotificationCenter.jsx';
import ToastStack from './components/ToastStack.jsx';

const storedToken = localStorage.getItem('grocery-token');
const storedUser = localStorage.getItem('grocery-user');

if (storedToken) {
  setAuthToken(storedToken);
}

export default function App() {
  const [token, setToken] = useState(storedToken || '');
  const [user, setUser] = useState(storedUser ? JSON.parse(storedUser) : null);
  const [groups, setGroups] = useState([]);
  const [activeListId, setActiveListId] = useState('');
  const [error, setError] = useState('');
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const firstListId = useMemo(() => groups.flatMap((group) => group.lists)[0]?.id || '', [groups]);

  async function loadGroups() {
    if (!token) {
      return;
    }

    setLoadingGroups(true);
    setError('');

    try {
      const { data } = await api.get('/groups');
      setGroups(data.groups);

      if (!activeListId) {
        setActiveListId(data.groups.flatMap((group) => group.lists)[0]?.id || '');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingGroups(false);
    }
  }

  function dismissToast(id) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  function notify({ title, message, type = 'info', icon = '*' }) {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const time = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date());

    setNotifications((current) => [{ id, title, message, type, icon, time }, ...current].slice(0, 20));
    setToasts((current) => [{ id, title, message, type }, ...current].slice(0, 4));
    window.setTimeout(() => dismissToast(id), 4200);
  }

  useEffect(() => {
    loadGroups();
  }, [token]);

  useEffect(() => {
    if (!activeListId && firstListId) {
      setActiveListId(firstListId);
    }
  }, [activeListId, firstListId]);

  function handleAuth(data) {
    localStorage.setItem('grocery-token', data.token);
    localStorage.setItem('grocery-user', JSON.stringify(data.user));
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    notify({
      title: 'Account ready',
      message: `Welcome ${data.user.name}. Your shared grocery workspace is live.`,
      type: 'success',
      icon: 'OK'
    });
  }

  function logout() {
    localStorage.removeItem('grocery-token');
    localStorage.removeItem('grocery-user');
    setAuthToken('');
    setToken('');
    setUser(null);
    setGroups([]);
    setActiveListId('');
    setNotifications([]);
    setToasts([]);
  }

  if (!token || !user) {
    return (
      <div className="landing-shell min-h-screen">
        <div className="market-orb orb-one" />
        <div className="market-orb orb-two" />
        <AuthCard onAuth={handleAuth} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen dashboard-shell">
      <Dashboard
        groups={groups}
        activeListId={activeListId}
        user={user}
        onSelectList={setActiveListId}
        onRefresh={loadGroups}
        onNotify={notify}
        onLogout={logout}
      />

      <div className="workspace">
        <main className="main-column">
          {error && <p className="error-message page-error">{error}</p>}
          {loadingGroups && <p className="soft-message">Preparing your shared lists...</p>}

          <GroceryList listId={activeListId} token={token} onNotify={notify} />
        </main>
        <NotificationCenter notifications={notifications} onClear={() => setNotifications([])} />
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
