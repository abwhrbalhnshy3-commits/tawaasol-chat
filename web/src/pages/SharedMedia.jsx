import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { fullDate, formatBytes, isImage } from '../lib/format.js';

const FILTERS = [
  { value: 'all', label: 'All files' },
  { value: 'image', label: 'Images' },
  { value: 'document', label: 'Documents' }
];

export default function SharedMedia() {
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(`/api/media?type=${filter}`)
      .then((rows) => { if (active) setItems(rows); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filter]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Shared media</h1>
          <p className="sub">Every image, document and file shared across your chats.</p>
        </div>
      </div>

      <div className="chips" style={{ marginBottom: 16 }}>
        {FILTERS.map((option) => (
          <button
            key={option.value}
            className={`chip ${filter === option.value ? 'active' : ''}`}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="card">
        {loading ? (
          <div className="center-note" style={{ minHeight: 140 }}>Loading shared files…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon="image"
            title="Nothing shared yet"
            text="Files you send or receive in a chat are collected here."
          />
        ) : (
          <div className="media-grid">
            {items.map((item) => (
              <a className="media-card" key={item.id} href={item.url} target="_blank" rel="noreferrer">
                <div className="media-thumb">
                  {isImage(item.mime)
                    ? <img src={item.url} alt={item.name} />
                    : <Icon name="file" size={26} />}
                </div>
                <div className="media-info">
                  <strong>{item.name}</strong>
                  <span>{item.counterpartName} · {formatBytes(item.size)}</span>
                  <span style={{ display: 'block' }}>{fullDate(item.createdAt)}</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
