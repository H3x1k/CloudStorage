import { useState, useEffect } from 'react';

interface UserProfile {
  _id: string;
  username: string;
  role: 'user' | 'admin';
  storageLimit: number | null;
  usedStorage: number;
  createdAt: string;
}

interface ProfilePanelProps {
  onClose: () => void;
}

export default function ProfilePanel({ onClose }: ProfilePanelProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/user/me', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      }
    } catch {
      console.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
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
          <h1>Profile</h1>
        </div>
        <div className="admin-section">
          <p className="empty-text">Loading...</p>
        </div>
      </div>
    );
  }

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
        <h1>Profile</h1>
        <p>Manage your account settings</p>
      </div>

      {profile && (
        <>
          <div className="admin-section">
            <h2>Account Information</h2>
            <div className="profile-info">
              <div className="profile-avatar">
                {profile.username.charAt(0).toUpperCase()}
              </div>
              <div className="profile-details">
                <div className="detail-row">
                  <span className="detail-label">Username</span>
                  <span className="detail-value">{profile.username}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Role</span>
                  <span className="detail-value role-badge">{profile.role}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Member Since</span>
                  <span className="detail-value">{new Date(profile.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-section">
            <h2>Storage</h2>
            <div className="storage-section">
              <div className="storage-stats">
                <div className="storage-stat">
                  <span className="stat-value">{formatBytes(profile.usedStorage)}</span>
                  <span className="stat-label">Used</span>
                </div>
                <div className="storage-stat">
                  <span className="stat-value">{profile.storageLimit ? formatBytes(profile.storageLimit) : 'Unlimited'}</span>
                  <span className="stat-label">Limit</span>
                </div>
                {profile.storageLimit && (
                  <div className="storage-stat">
                    <span className="stat-value">{formatBytes(profile.storageLimit - profile.usedStorage)}</span>
                    <span className="stat-label">Available</span>
                  </div>
                )}
              </div>
              {profile.storageLimit && (
                <div className="storage-bar-container">
                  <div 
                    className="storage-bar-fill"
                    style={{ width: `${Math.min((profile.usedStorage / profile.storageLimit) * 100, 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
