export default function NotificationCenter({ notifications, onClear }) {
  return (
    <aside className="notification-center">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Live notifications</p>
          <h2>Activity feed</h2>
        </div>
        {notifications.length > 0 && (
          <button type="button" onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="empty-state">Realtime changes will appear here when family members update the list.</p>
      ) : (
        <div className="notification-list">
          {notifications.map((notification) => (
            <article key={notification.id} className="notification-card">
              <span>{notification.icon}</span>
              <div>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
                <small>{notification.time}</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </aside>
  );
}
