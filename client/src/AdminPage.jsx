import { useEffect, useState } from 'react';
import { Activity, AlertCircle, Check, FlaskConical, ShieldCheck, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from './authState.js';
import api, { getErrorMessage } from './api.js';

const dateLabel = (date) => date ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(date)) : '—';

function AdminStat({ icon: Icon, label, value, tone }) {
  return <article className="stat-card"><span className={`stat-icon stat-${tone}`}><Icon size={18} /></span><div><p>{label}</p><strong>{value}</strong><small>Platform wide</small></div></article>;
}

function AdminStatus({ status }) {
  return <span className={`status-badge status-${status?.toLowerCase()}`}>{status}</span>;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/users', { params: { limit: 100 } }),
      api.get('/experiments'),
    ]).then(([statsResponse, usersResponse, experimentsResponse]) => {
      if (!active) return;
      setStats(statsResponse.data.data.stats);
      setUsers(usersResponse.data.data.users);
      setExperiments(experimentsResponse.data.data.experiments);
    }).catch((requestError) => {
      if (active) setError(getErrorMessage(requestError, 'Unable to load administrator data.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const removeExperiment = async (experiment) => {
    if (!window.confirm(`Delete “${experiment.title}”? This cannot be undone.`)) return;
    setDeletingId(experiment._id);
    setError('');
    try {
      await api.delete(`/experiments/${experiment._id}`);
      setRefresh((current) => current + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeletingId('');
    }
  };

  const ownerId = (experiment) => typeof experiment.userId === 'object' ? experiment.userId?._id : experiment.userId;

  return <>
    <div className="page-heading"><div><p className="eyebrow">PLATFORM ADMINISTRATION</p><h1>Admin dashboard</h1><p className="page-description">Review registered users and platform-wide experiment activity.</p></div><span className="admin-role-pill"><ShieldCheck size={15} /> Administrator</span></div>
    {error && <div className="notice notice-error" role="alert"><AlertCircle size={17} /> <span>{error}</span></div>}
    {loading ? <div className="loading-block">Loading platform data…</div> : <>
      <section className="stat-grid admin-stat-grid" aria-label="Platform statistics">
        <AdminStat icon={Users} label="Registered users" value={stats?.totalUsers ?? 0} tone="blue" />
        <AdminStat icon={FlaskConical} label="Total experiments" value={stats?.totalExperiments ?? 0} tone="purple" />
        <AdminStat icon={Check} label="Completed" value={stats?.completed ?? 0} tone="green" />
        <AdminStat icon={Activity} label="Running" value={stats?.running ?? 0} tone="amber" />
        <AdminStat icon={AlertCircle} label="Failed" value={stats?.failed ?? 0} tone="red" />
      </section>
      {stats?.bestAccuracy && <section className="panel best-result"><div><p className="eyebrow">TOP RECORDED ACCURACY</p><h2>{stats.bestAccuracy.accuracy}% <span>· {stats.bestAccuracy.title}</span></h2><p>{stats.bestAccuracy.algorithm} on {stats.bestAccuracy.dataset}{stats.bestAccuracy.userId?.name ? ` · by ${stats.bestAccuracy.userId.name}` : ''}</p></div></section>}

      <section className="panel admin-users-panel"><div className="panel-heading"><div><h2>Registered users</h2><p>Showing up to 100 accounts, newest first</p></div></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Experiments</th><th>Joined</th></tr></thead><tbody>{users.map((account) => <tr key={account.id}><td className="admin-user-name">{account.name}</td><td>{account.email}</td><td><span className={`role-chip role-${account.role}`}>{account.role}</span></td><td>{account.experimentCount}</td><td>{dateLabel(account.createdAt)}</td></tr>)}</tbody></table>{!users.length && <p className="admin-empty">No users have registered yet.</p>}</div></section>

      <section className="panel admin-experiments-panel"><div className="panel-heading"><div><h2>All experiments</h2><p>Admins may delete any experiment and edit their own.</p></div></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Experiment</th><th>Owner</th><th>Algorithm</th><th>Accuracy</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead><tbody>{experiments.map((experiment) => {
        const isOwner = ownerId(experiment) === user.id;
        return <tr key={experiment._id}><td><Link to={`/experiments/${experiment._id}`} className="table-primary-link">{experiment.title}</Link></td><td>{experiment.userId?.name || '—'}</td><td>{experiment.algorithm}</td><td>{experiment.accuracy === null || experiment.accuracy === undefined ? 'Not recorded' : `${experiment.accuracy}%`}</td><td><AdminStatus status={experiment.status} /></td><td>{dateLabel(experiment.createdAt)}</td><td><div className="row-actions">{isOwner && <Link className="admin-edit-link" to={`/experiments?edit=${experiment._id}`}>Edit</Link>}<button className="icon-button danger-icon" type="button" onClick={() => removeExperiment(experiment)} disabled={deletingId === experiment._id} aria-label={`Delete ${experiment.title}`}><Trash2 size={16} /></button></div></td></tr>;
      })}</tbody></table>{!experiments.length && <p className="admin-empty">No experiments have been recorded yet.</p>}</div></section>
    </>}
  </>;
}
