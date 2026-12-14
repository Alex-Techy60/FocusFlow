import React, { useState } from 'react';
import { Mail, Pencil, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { validateProfile } from '../utils/validation';
import {
  Button,
  Input,
  Textarea,
  Select,
  Card,
  Badge,
  PageHeader,
  Alert,
} from '../components/ui';
import './Profile.css';

const PROFESSIONS = [
  'Student',
  'Software Engineer',
  'Designer',
  'Product Manager',
  'Data Scientist',
  'Teacher',
  'Entrepreneur',
  'Freelancer',
  'Doctor',
  'Lawyer',
  'Writer',
  'Other',
];

function Profile() {
  const { profile, updateProfile, masterTasks, getProgressData, notify } = useApp();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...profile });
  const [errors, setErrors] = useState({});

  const data = getProgressData();
  const totalDays = data.length;
  const avgPct = totalDays
    ? Math.round(data.reduce((s, d) => s + d.pct, 0) / totalDays)
    : 0;
  const totalCompleted = data.reduce((s, d) => s + d.completed, 0);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = validateProfile(form);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    try {
      await updateProfile({
        name: form.name.trim(),
        age: String(form.age || '').trim(),
        profession: form.profession,
        email: form.email.trim(),
        bio: form.bio.trim(),
      });
      setEditing(false);
      setErrors({});
      notify('Profile updated.', 'success');
    } catch {
      // Error toast handled in AppContext
    }
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const initials = profile.name
    ? profile.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'FF';

  return (
    <div className="page-container">
      <PageHeader
        title="Profile"
        subtitle="Manage your personal information and view lifetime productivity metrics"
      />

      <div className="profile-layout">
        <Card className="profile-card">
          <div className="profile-avatar">
            <div className="avatar-initials">{initials}</div>
          </div>

          <div className="profile-name-area">
            <h2 className="profile-display-name">{profile.name || 'Your Name'}</h2>
            {profile.profession && (
              <div>
                <Badge variant="brand">{profile.profession}</Badge>
              </div>
            )}
            {profile.email && (
              <span className="profile-email">
                <Mail size={13} aria-hidden="true" />
                <span>{profile.email}</span>
              </span>
            )}
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          </div>

          <div className="profile-stats">
            <div className="profile-stat">
              <span className="profile-stat-value">{masterTasks.length}</span>
              <span className="profile-stat-label">Total Tasks</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">{totalCompleted}</span>
              <span className="profile-stat-label">Completed</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">{totalDays}</span>
              <span className="profile-stat-label">Days Active</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">{avgPct}%</span>
              <span className="profile-stat-label">Avg Rate</span>
            </div>
          </div>

          {!editing && (
            <Button
              variant="primary"
              className="profile-edit-btn"
              onClick={() => {
                setForm({ ...profile });
                setErrors({});
                setEditing(true);
              }}
            >
              <Pencil size={15} />
              <span>Edit Profile</span>
            </Button>
          )}
        </Card>

        <Card className="profile-form-panel">
          {!editing ? (
            <div className="profile-info-view">
              <h3 className="form-section-title">Personal Information</h3>
              <div className="info-grid">
                <InfoRow label="Full Name" value={profile.name} />
                <InfoRow label="Age" value={profile.age} />
                <InfoRow label="Profession" value={profile.profession} />
                <InfoRow label="Email" value={profile.email} />
                <InfoRow label="Bio" value={profile.bio} fullWidth />
              </div>

              {!profile.name && (
                <Alert variant="info" icon={<UserCheck size={18} />} className="profile-setup-alert">
                  <div className="profile-setup-inner">
                    <div>
                      <strong>Complete your profile</strong>
                      <p>Add your name, profession, and email to personalize your workspace.</p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setForm({ ...profile });
                        setEditing(true);
                      }}
                    >
                      Get Started
                    </Button>
                  </div>
                </Alert>
              )}
            </div>
          ) : (
            <form onSubmit={handleSave} className="profile-form" noValidate>
              <h3 className="form-section-title">Edit Profile</h3>

              <div className="profile-form-grid">
                <Input
                  label="Full Name"
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  error={errors.name}
                  placeholder="Alex Johnson"
                  autoFocus
                />

                <Input
                  label="Age"
                  type="number"
                  min="1"
                  max="120"
                  value={form.age}
                  onChange={(e) => handleChange('age', e.target.value)}
                  error={errors.age}
                  placeholder="25"
                />

                <Input
                  label="Email Address"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  error={errors.email}
                  placeholder="alex@example.com"
                />

                <Select
                  label="Profession"
                  value={form.profession}
                  onChange={(e) => handleChange('profession', e.target.value)}
                >
                  <option value="">Select profession...</option>
                  {PROFESSIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>

                <div className="form-group-full">
                  <Textarea
                    label="Bio"
                    value={form.bio}
                    onChange={(e) => handleChange('bio', e.target.value)}
                    error={errors.bio}
                    placeholder="A short note about your goals or workflow..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="form-actions">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditing(false);
                    setErrors({});
                    setForm({ ...profile });
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">Save Profile</Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

function InfoRow({ label, value, fullWidth }) {
  return (
    <div className={`info-row ${fullWidth ? 'info-row-full' : ''}`}>
      <span className="info-label">{label}</span>
      <span className="info-value">{value || <span className="info-empty">Not set</span>}</span>
    </div>
  );
}

export default Profile;
