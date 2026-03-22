import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface Invite {
  inviteCode: string;
  expiresAt: string;
  used: boolean;
  createdAt: string;
  createdBy?: number;
  createdByUsername?: string;
  usedBy?: number | null;
  usedByUsername?: string;
  registeredAt?: string;
}

type FilterType = 'all' | 'active' | 'used';

interface AdminPanelProps {
  onClose: () => void;
}

export default function AdminPanel({ onClose }: AdminPanelProps) {
  const { user } = useAuth();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [expiresIn, setExpiresIn] = useState(24);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedInvite, setSelectedInvite] = useState<Invite | null>(null);

  useEffect(() => {
    fetchInvites();
  }, []);

  const fetchInvites = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/invites', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setInvites(data.invites);
      }
    } catch {
      setError('Failed to load invites');
    }
  };

  const createInvite = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const res = await fetch('http://localhost:3001/api/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ expiresInHours: expiresIn }),
      });
      
      if (res.ok) {
        const data = await res.json();
        setSuccess(`Invite created: ${data.inviteCode}`);
        fetchInvites();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create invite');
      }
    } catch {
      setError('Failed to create invite');
    } finally {
      setLoading(false);
    }
  };

  const deleteInvite = async (code: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/invites/${code}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setInvites(invites.filter(i => i.inviteCode !== code));
        setSelectedInvite(null);
      }
    } catch {
      setError('Failed to delete invite');
    }
  };

  const copyToClipboard = (code: string) => {
    const url = `${window.location.origin}/invite/${code}`;
    navigator.clipboard.writeText(url);
    setSuccess('Copied to clipboard!');
  };

  const filteredInvites = invites.filter(invite => {
    if (filter === 'active') return !invite.used;
    if (filter === 'used') return invite.used;
    return true;
  });

  const getStatus = (invite: Invite) => {
    if (invite.used) return 'used';
    if (new Date() > new Date(invite.expiresAt)) return 'expired';
    return 'active';
  };

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <button className="back-btn" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12,19 5,12 12,5"/>
          </svg>
          Back
        </button>
        <h1>Admin Panel</h1>
        <p>Welcome, {user?.username}</p>
      </div>

      <div className="admin-section">
        <h2>Create Invite</h2>
        <div className="invite-form">
          <div className="form-row">
            <label>Expires in (hours)</label>
            <input
              type="number"
              value={expiresIn}
              onChange={(e) => setExpiresIn(Number(e.target.value))}
              min={1}
              max={720}
            />
          </div>
          <button 
            className="btn btn-primary"
            onClick={createInvite}
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Generate Invite'}
          </button>
        </div>
        {error && <div className="admin-error">{error}</div>}
        {success && <div className="admin-success">{success}</div>}
      </div>

      <div className="admin-section">
        <div className="section-header">
          <h2>Invites</h2>
          <div className="filter-tabs">
            <button
              className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({invites.length})
            </button>
            <button
              className={`filter-tab ${filter === 'active' ? 'active' : ''}`}
              onClick={() => setFilter('active')}
            >
              Active ({invites.filter(i => !i.used).length})
            </button>
            <button
              className={`filter-tab ${filter === 'used' ? 'active' : ''}`}
              onClick={() => setFilter('used')}
            >
              Used ({invites.filter(i => i.used).length})
            </button>
          </div>
        </div>
        
        {filteredInvites.length === 0 ? (
          <p className="empty-text">No invites</p>
        ) : (
          <div className="invite-list">
            {filteredInvites.map((invite) => (
              <div 
                key={invite.inviteCode} 
                className="invite-item clickable"
                onClick={() => setSelectedInvite(invite)}
              >
                <code>{invite.inviteCode}</code>
                <span className={`invite-status ${getStatus(invite)}`}>
                  {getStatus(invite).charAt(0).toUpperCase() + getStatus(invite).slice(1)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedInvite && (
        <div className="modal-overlay" onClick={() => setSelectedInvite(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invite Details</h3>
              <button className="modal-close" onClick={() => setSelectedInvite(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <span className="detail-label">Code</span>
                <code className="detail-value">{selectedInvite.inviteCode}</code>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className={`invite-status ${getStatus(selectedInvite)}`}>
                  {getStatus(selectedInvite).charAt(0).toUpperCase() + getStatus(selectedInvite).slice(1)}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Created By</span>
                <span className="detail-value">{selectedInvite.createdByUsername || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Created At</span>
                <span className="detail-value">{new Date(selectedInvite.createdAt).toLocaleString()}</span>
              </div>
              {!selectedInvite.used && (
                <div className="detail-row">
                  <span className="detail-label">Expires At</span>
                  <span className="detail-value">{new Date(selectedInvite.expiresAt).toLocaleString()}</span>
                </div>
              )}
              {selectedInvite.used && (
                <>
                  <div className="detail-row">
                    <span className="detail-label">Used By</span>
                    <span className="detail-value">{selectedInvite.usedByUsername || 'Unknown'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Registered At</span>
                    <span className="detail-value">
                      {selectedInvite.registeredAt ? new Date(selectedInvite.registeredAt).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => copyToClipboard(selectedInvite.inviteCode)}
              >
                Copy Link
              </button>
              {!selectedInvite.used && (
                <button 
                  className="btn btn-danger"
                  onClick={() => deleteInvite(selectedInvite.inviteCode)}
                >
                  Revoke
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
