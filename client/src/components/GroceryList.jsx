import { useEffect, useMemo, useState } from 'react';
import { API_URL, api, getErrorMessage } from '../api/client.js';

const FALLBACK_CATEGORIES = ['Vegetables', 'Dairy', 'Snacks', 'Fruits', 'Bakery', 'Household', 'Other'];

export default function GroceryList({ listId, token, onNotify }) {
  const [listData, setListData] = useState(null);
  const [form, setForm] = useState({ name: '', quantity: '1', category: 'Vegetables' });
  const [editingId, setEditingId] = useState(null);
  const [editing, setEditing] = useState({ name: '', quantity: '1', category: 'Other' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [connectionState, setConnectionState] = useState('connecting');

  async function loadList() {
    if (!listId) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await api.get(`/lists/${listId}`);
      setListData(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadList();
  }, [listId]);

  useEffect(() => {
    if (!listId || !token) {
      return undefined;
    }

    setConnectionState('connecting');
    const source = new EventSource(`${API_URL}/api/lists/${listId}/events?token=${encodeURIComponent(token)}`);

    source.addEventListener('connected', () => {
      setConnectionState('connected');
    });

    source.addEventListener('list-updated', async (event) => {
      const payload = JSON.parse(event.data);
      await loadList();
      onNotify?.({
        title: realtimeTitle(payload.action),
        message: realtimeMessage(payload),
        type: 'info',
        icon: 'LIVE'
      });
    });

    source.onerror = () => {
      setConnectionState('reconnecting');
      setError('Realtime connection interrupted. The app will reconnect automatically.');
    };

    return () => source.close();
  }, [listId, token]);

  const categories = listData?.categories || FALLBACK_CATEGORIES;
  const groupedItems = useMemo(() => {
    const groups = Object.fromEntries(categories.map((category) => [category, []]));

    for (const item of listData?.items || []) {
      const category = groups[item.category] ? item.category : 'Other';
      groups[category].push(item);
    }

    return groups;
  }, [categories, listData]);

  async function addItem(event) {
    event.preventDefault();
    setError('');

    try {
      await api.post(`/lists/${listId}/items`, form);
      onNotify?.({
        title: 'Item added',
        message: `${form.name} was added under ${form.category}.`,
        type: 'success',
        icon: 'ADD'
      });
      setForm({ name: '', quantity: '1', category: form.category });
      await loadList();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function togglePurchased(item) {
    try {
      await api.put(`/lists/${listId}/items/${item.id}`, { isPurchased: !item.isPurchased });
      onNotify?.({
        title: item.isPurchased ? 'Marked as needed' : 'Marked purchased',
        message: `${item.name} was ${item.isPurchased ? 'returned to the shopping list' : 'crossed off the list'}.`,
        type: 'success',
        icon: 'OK'
      });
      await loadList();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setEditing({ name: item.name, quantity: item.quantity, category: item.category });
  }

  async function saveEdit(event) {
    event.preventDefault();

    try {
      await api.put(`/lists/${listId}/items/${editingId}`, editing);
      onNotify?.({
        title: 'Item updated',
        message: `${editing.name} was edited successfully.`,
        type: 'success',
        icon: 'EDIT'
      });
      setEditingId(null);
      await loadList();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function deleteItem(itemId) {
    try {
      const item = listData?.items.find((candidate) => candidate.id === itemId);
      await api.delete(`/lists/${listId}/items/${itemId}`);
      onNotify?.({
        title: 'Item deleted',
        message: `${item?.name || 'Item'} was removed from the list.`,
        type: 'warning',
        icon: 'DEL'
      });
      await loadList();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (!listId) {
    return (
      <main className="list-panel empty-panel">
        <h2>Choose a grocery list</h2>
        <p>Select or create a list to begin coordinating the shopping run.</p>
      </main>
    );
  }

  return (
    <main className="list-panel">
      <header className="list-header">
        <div>
          <p className="eyebrow">Realtime shared list</p>
          <h1>{listData?.list.title || 'Loading list...'}</h1>
        </div>
        <span className={`live-pill live-${connectionState}`}>{connectionState === 'connected' ? 'Live SSE' : 'Reconnecting'}</span>
      </header>

      <section className="list-summary">
        <article>
          <strong>{listData?.items.length || 0}</strong>
          <span>Total items</span>
        </article>
        <article>
          <strong>{listData?.items.filter((item) => item.isPurchased).length || 0}</strong>
          <span>Purchased</span>
        </article>
        <article>
          <strong>{listData?.items.filter((item) => !item.isPurchased).length || 0}</strong>
          <span>Still needed</span>
        </article>
      </section>

      <form className="item-form" onSubmit={addItem}>
        <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Add item, e.g. milk" required />
        <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder="Qty" />
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {categories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <button type="submit">Add item</button>
      </form>

      {loading && <p className="soft-message">Loading the latest groceries...</p>}
      {error && <p className="error-message">{error}</p>}

      {!loading && listData?.items.length === 0 && (
        <section className="empty-state roomy">
          <h2>No items yet</h2>
          <p>Add milk, bread, fruit, or whatever the kitchen goblin whispers about today.</p>
        </section>
      )}

      <section className="categories-grid">
        {categories.map((category) => {
          const items = groupedItems[category] || [];

          if (items.length === 0) {
            return null;
          }

          return (
            <article key={category} className="category-card">
              <h2>{category}</h2>
              <div className="item-stack">
                {items.map((item) => (
                  <div key={item.id} className={`grocery-item ${item.isPurchased ? 'purchased' : ''}`}>
                    {editingId === item.id ? (
                      <form className="edit-form" onSubmit={saveEdit}>
                        <input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required />
                        <input value={editing.quantity} onChange={(event) => setEditing({ ...editing, quantity: event.target.value })} />
                        <select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })}>
                          {categories.map((option) => (
                            <option key={option}>{option}</option>
                          ))}
                        </select>
                        <button type="submit">Save</button>
                        <button type="button" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <label className="item-check">
                          <input type="checkbox" checked={item.isPurchased} onChange={() => togglePurchased(item)} />
                          <span>
                            <strong>{item.name}</strong>
                            <small>{item.quantity}</small>
                          </span>
                        </label>
                        <div className="item-actions">
                          <button type="button" onClick={() => startEditing(item)}>
                            Edit
                          </button>
                          <button type="button" onClick={() => deleteItem(item.id)}>
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function realtimeTitle(action) {
  const titles = {
    'item-created': 'Realtime item added',
    'item-updated': 'Realtime item changed',
    'item-deleted': 'Realtime item deleted'
  };

  return titles[action] || 'Realtime list update';
}

function realtimeMessage(payload) {
  const messages = {
    'item-created': 'Another connected device added an item to this list.',
    'item-updated': 'Another connected device changed an item or purchase status.',
    'item-deleted': 'Another connected device removed an item from this list.'
  };

  return messages[payload.action] || 'This list was refreshed from a live update.';
}
