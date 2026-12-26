import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CirclePlus, Clock3, FilePenLine, Filter, FlaskConical, Search, Trash2, Trophy, X } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { getErrorMessage } from './api.js';

const STATUS_COLORS = { Planned: '#8090ab', Running: '#d3912d', Completed: '#438d6f', Failed: '#c35c66' };
const COMPARE_COLORS = ['#385fba', '#d18b35', '#398b73', '#895bb6'];
const METRICS = [
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'precision', label: 'Precision' },
  { key: 'recall', label: 'Recall' },
  { key: 'f1Score', label: 'F1 score' },
];
const STATUSES = ['Planned', 'Running', 'Completed', 'Failed'];
const EMPTY_FORM = { title: '', algorithm: '', dataset: '', accuracy: '', precision: '', recall: '', f1Score: '', hyperparameters: '', notes: '', status: 'Planned' };

const dateLabel = (date) => date ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(date)) : '—';
const metricLabel = (value) => value === null || value === undefined || value === '' ? 'Not recorded' : `${value}%`;

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="page-description">{description}</p>}</div>{action}</div>;
}

function StatCard({ icon: Icon, label, value, note, tone = 'blue' }) {
  return <article className="stat-card"><span className={`stat-icon stat-${tone}`}><Icon size={18} /></span><div><p>{label}</p><strong>{value}</strong><small>{note}</small></div></article>;
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${status?.toLowerCase()}`}>{status}</span>;
}

function ErrorNotice({ children }) {
  if (!children) return null;
  return <div className="notice notice-error" role="alert"><AlertCircle size={17} /> <span>{children}</span></div>;
}

function ExperimentForm({ initial = EMPTY_FORM, onSave, onCancel, busy, error }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...initial, ...Object.fromEntries(METRICS.map(({ key }) => [key, initial[key] ?? ''])) }));
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    const payload = { ...form };
    for (const { key } of METRICS) payload[key] = form[key] === '' ? null : Number(form[key]);
    onSave(payload);
  };

  return (
    <form className="experiment-form" onSubmit={submit}>
      <ErrorNotice>{error}</ErrorNotice>
      <div className="form-grid">
        <label className="field-label form-span"><span>Experiment title <b>*</b></span><input name="title" value={form.title} onChange={update} maxLength={160} required /></label>
        <label className="field-label"><span>Algorithm <b>*</b></span><input name="algorithm" value={form.algorithm} onChange={update} maxLength={100} placeholder="e.g. Random Forest" required /></label>
        <label className="field-label"><span>Dataset <b>*</b></span><input name="dataset" value={form.dataset} onChange={update} maxLength={160} placeholder="e.g. Iris" required /></label>
        <label className="field-label"><span>Accuracy (%)</span><input name="accuracy" type="number" inputMode="decimal" min="0" max="100" step="any" value={form.accuracy} onChange={update} placeholder="Not recorded" /></label>
        <label className="field-label"><span>Precision (%)</span><input name="precision" type="number" inputMode="decimal" min="0" max="100" step="any" value={form.precision} onChange={update} placeholder="Not recorded" /></label>
        <label className="field-label"><span>Recall (%)</span><input name="recall" type="number" inputMode="decimal" min="0" max="100" step="any" value={form.recall} onChange={update} placeholder="Not recorded" /></label>
        <label className="field-label"><span>F1 score (%)</span><input name="f1Score" type="number" inputMode="decimal" min="0" max="100" step="any" value={form.f1Score} onChange={update} placeholder="Not recorded" /></label>
        <label className="field-label"><span>Status</span><select name="status" value={form.status || 'Planned'} onChange={update}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="field-label form-span"><span>Hyperparameters</span><textarea name="hyperparameters" value={form.hyperparameters || ''} onChange={update} rows="3" maxLength={5000} placeholder="Record the parameters used" /></label>
        <label className="field-label form-span"><span>Notes</span><textarea name="notes" value={form.notes || ''} onChange={update} rows="3" maxLength={10000} placeholder="Add context or observations" /></label>
      </div>
      <div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save experiment'}</button></div>
    </form>
  );
}

function Modal({ title, onClose, children, width = 'medium' }) {
  useEffect(() => {
    const handleKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`modal-dialog modal-${width}`} role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-header"><h2 id="modal-title">{title}</h2><button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></header>{children}</section></div>;
}

function ExperimentTable({ experiments, onEdit, onDelete, readOnly = false }) {
  if (!experiments.length) return <div className="empty-state"><span className="empty-icon"><FlaskConical size={21} /></span><h3>No experiments found</h3><p>Create an experiment or adjust your search filters.</p></div>;
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>Experiment</th><th>Algorithm</th><th>Dataset</th><th>Accuracy</th><th>Status</th><th>Created</th>{!readOnly && <th><span className="sr-only">Actions</span></th>}</tr></thead><tbody>{experiments.map((experiment) => <tr key={experiment._id}><td><Link className="table-primary-link" to={`/experiments/${experiment._id}`}>{experiment.title}</Link><small className="table-subline">{experiment.userId?.name || ''}</small></td><td>{experiment.algorithm}</td><td>{experiment.dataset}</td><td>{metricLabel(experiment.accuracy)}</td><td><StatusBadge status={experiment.status} /></td><td>{dateLabel(experiment.createdAt)}</td>{!readOnly && <td><div className="row-actions"><button className="icon-button" type="button" onClick={() => onEdit(experiment)} aria-label={`Edit ${experiment.title}`}><FilePenLine size={16} /></button><button className="icon-button danger-icon" type="button" onClick={() => onDelete(experiment)} aria-label={`Delete ${experiment.title}`}><Trash2 size={16} /></button></div></td>}</tr>)}</tbody></table></div>;
}

export function DashboardPage() {
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/experiments').then(({ data }) => { if (active) setExperiments(data.data.experiments); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const completed = experiments.filter((item) => item.status === 'Completed').length;
  const running = experiments.filter((item) => item.status === 'Running').length;
  const best = experiments.filter((item) => item.accuracy !== null && item.accuracy !== undefined).sort((a, b) => b.accuracy - a.accuracy)[0];
  const distribution = STATUSES.map((status) => ({ name: status, value: experiments.filter((item) => item.status === status).length })).filter((item) => item.value > 0);

  return <>
    <PageHeading eyebrow="OVERVIEW" title="Research overview" description="A current view of your recorded machine learning experiments." action={<Link className="button button-primary" to="/experiments?new=true"><CirclePlus size={17} /> New experiment</Link>} />
    <ErrorNotice>{error}</ErrorNotice>
    {loading ? <div className="loading-block" aria-live="polite">Loading your research data…</div> : <>
      <section className="stat-grid" aria-label="Experiment statistics">
        <StatCard icon={FlaskConical} label="Total experiments" value={experiments.length} note="In your workspace" />
        <StatCard icon={Check} label="Completed" value={completed} note="Ready to review" tone="green" />
        <StatCard icon={Clock3} label="Currently running" value={running} note="In progress" tone="amber" />
        <StatCard icon={Trophy} label="Best accuracy" value={best ? `${best.accuracy}%` : '—'} note={best?.title || 'No accuracy recorded'} tone="purple" />
      </section>
      <section className="dashboard-grid">
        <article className="panel dashboard-recent"><div className="panel-heading"><div><h2>Recent experiments</h2><p>Your latest recorded runs</p></div><Link to="/experiments" className="text-link">View all <ArrowRight size={15} /></Link></div>
          {experiments.length ? <ExperimentTable experiments={experiments.slice(0, 5)} readOnly /> : <div className="empty-state compact-empty"><h3>Start with your first experiment</h3><p>Record its algorithm, dataset, and metrics to build your research history.</p><Link className="button button-primary" to="/experiments?new=true">Add experiment</Link></div>}
        </article>
        <article className="panel distribution-panel"><div className="panel-heading"><div><h2>Status distribution</h2><p>Experiments by current status</p></div></div>
          {distribution.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={79} paddingAngle={3}>{distribution.map((item) => <Cell key={item.name} fill={STATUS_COLORS[item.name]} />)}</Pie><Tooltip /><Legend verticalAlign="bottom" height={35} /></PieChart></ResponsiveContainer></div> : <div className="chart-empty">Status data appears when you add experiments.</div>}
        </article>
      </section>
    </>}
  </>;
}

export function ExperimentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({ search: '', algorithm: '', status: '', sort: 'desc' });
  const [applied, setApplied] = useState({});
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [modal, setModal] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchExperiments = async () => {
      try {
        const { data } = await api.get('/experiments', { params: applied });
        if (active) setExperiments(data.data.experiments);
      } catch (requestError) {
        if (active) setPageError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchExperiments();
    return () => { active = false; };
  }, [applied, refresh]);

  const algorithms = useMemo(() => [...new Set(experiments.map((item) => item.algorithm).filter(Boolean))].sort(), [experiments]);
  const requestedEdit = experiments.find((item) => item._id === searchParams.get('edit'));
  const activeModal = modal || (searchParams.get('new') === 'true' ? { kind: 'create' } : requestedEdit ? { kind: 'edit', experiment: requestedEdit } : null);
  const closeModal = () => {
    setModal(null);
    if (searchParams.has('new') || searchParams.has('edit')) setSearchParams({}, { replace: true });
  };
  const openCreate = () => { setModalError(''); setModal({ kind: 'create' }); };
  const openEdit = (experiment) => { setModalError(''); setModal({ kind: 'edit', experiment }); };
  const save = async (payload) => {
    setSaving(true); setModalError('');
    try {
      if (activeModal?.kind === 'edit') await api.put(`/experiments/${activeModal.experiment._id}`, payload);
      else await api.post('/experiments', payload);
      closeModal(); setLoading(true); setRefresh((value) => value + 1);
    } catch (requestError) { setModalError(getErrorMessage(requestError)); }
    finally { setSaving(false); }
  };
  const deleteSelected = async () => {
    if (!confirming) return;
    try {
      await api.delete(`/experiments/${confirming._id}`);
      setConfirming(null); setLoading(true); setRefresh((value) => value + 1);
    } catch (requestError) { setPageError(getErrorMessage(requestError)); setConfirming(null); }
  };
  const submitSearch = (event) => { event.preventDefault(); setPageError(''); setLoading(true); setApplied({ ...filters }); };

  return <>
    <PageHeading eyebrow="EXPERIMENT LIBRARY" title="Experiments" description="Create, review, and organize your recorded model runs." action={<button type="button" className="button button-primary" onClick={openCreate}><CirclePlus size={17} /> New experiment</button>} />
    <ErrorNotice>{pageError}</ErrorNotice>
    <section className="panel list-panel">
      <form className="filter-bar" onSubmit={submitSearch}>
        <label className="search-control"><Search size={17} /><input aria-label="Search by title" placeholder="Search experiment titles" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} /></label>
        <label className="filter-select"><span className="sr-only">Filter by algorithm</span><select value={filters.algorithm} onChange={(event) => setFilters((current) => ({ ...current, algorithm: event.target.value }))}><option value="">All algorithms</option>{algorithms.map((algorithm) => <option key={algorithm}>{algorithm}</option>)}</select></label>
        <label className="filter-select"><Filter size={15} /><span className="sr-only">Filter by status</span><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="filter-select"><span className="sr-only">Sort by creation date</span><select value={filters.sort} onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}><option value="desc">Newest first</option><option value="asc">Oldest first</option></select></label>
        <button type="submit" className="button button-secondary filter-submit">Apply</button>
      </form>
      <div className="results-heading"><span>{loading ? 'Loading experiments…' : `${experiments.length} ${experiments.length === 1 ? 'experiment' : 'experiments'}`}</span></div>
      {loading ? <div className="loading-block">Loading experiment records…</div> : <ExperimentTable experiments={experiments} onEdit={openEdit} onDelete={setConfirming} />}
    </section>
    {activeModal && <Modal title={activeModal.kind === 'edit' ? 'Edit experiment' : 'New experiment'} onClose={closeModal} width="large"><ExperimentForm initial={activeModal.experiment || EMPTY_FORM} onSave={save} onCancel={closeModal} busy={saving} error={modalError} /></Modal>}
    {confirming && <Modal title="Delete experiment?" onClose={() => setConfirming(null)} width="small"><div className="confirm-content"><p>Delete <strong>{confirming.title}</strong>? This action cannot be undone.</p><div className="form-actions"><button className="button button-secondary" type="button" onClick={() => setConfirming(null)}>Cancel</button><button className="button button-danger" type="button" onClick={deleteSelected}>Delete experiment</button></div></div></Modal>}
  </>;
}

export function ExperimentDetailPage() {
  const { id } = useParams();
  const [experiment, setExperiment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get(`/experiments/${id}`).then(({ data }) => { if (active) setExperiment(data.data.experiment); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  if (loading) return <div className="loading-block">Loading experiment…</div>;
  if (error) return <><Link className="back-link" to="/experiments"><ArrowLeft size={15} /> Back to experiments</Link><ErrorNotice>{error}</ErrorNotice></>;
  if (!experiment) return null;
  return <>
    <Link className="back-link" to="/experiments"><ArrowLeft size={15} /> All experiments</Link>
    <PageHeading eyebrow="EXPERIMENT DETAILS" title={experiment.title} description={`${experiment.algorithm} · ${experiment.dataset}`} action={<Link className="button button-secondary" to={`/experiments?edit=${experiment._id}`}><FilePenLine size={16} /> Edit experiment</Link>} />
    <div className="detail-meta"><StatusBadge status={experiment.status} /><span>Created {dateLabel(experiment.createdAt)}</span>{experiment.updatedAt && <span>Updated {dateLabel(experiment.updatedAt)}</span>}</div>
    <section className="metric-grid detail-metrics">{METRICS.map(({ key, label }) => <article className="metric-card" key={key}><span>{label}</span><strong>{metricLabel(experiment[key])}</strong></article>)}</section>
    <section className="detail-grid"><article className="panel detail-panel"><h2>Configuration</h2><dl className="detail-list"><div><dt>Algorithm</dt><dd>{experiment.algorithm}</dd></div><div><dt>Dataset</dt><dd>{experiment.dataset}</dd></div><div><dt>Hyperparameters</dt><dd className="preserve-whitespace">{experiment.hyperparameters || 'Not provided'}</dd></div></dl></article><article className="panel detail-panel"><h2>Research notes</h2><p className="detail-notes">{experiment.notes || 'No notes were added to this experiment.'}</p></article></section>
  </>;
}

export function ComparePage() {
  const [experiments, setExperiments] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/experiments').then(({ data }) => { if (active) setExperiments(data.data.experiments); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selected = experiments.filter((item) => selectedIds.includes(item._id));
  const datasets = new Set(selected.map((item) => item.dataset));
  const chartData = METRICS.map(({ key, label }) => ({ metric: label, ...Object.fromEntries(selected.map((experiment, index) => [`run${index}`, experiment[key]])) }));
  const toggle = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 4 ? [...current, id] : current);

  return <>
    <PageHeading eyebrow="RESULT ANALYSIS" title="Compare experiments" description="Select two to four runs to review their recorded metrics side by side." />
    <ErrorNotice>{error}</ErrorNotice>
    {loading ? <div className="loading-block">Loading experiment records…</div> : <>
      <section className="panel selection-panel"><div className="panel-heading"><div><h2>Choose experiments</h2><p>{selected.length} of 4 selected · choose at least 2 to compare</p></div><button className="button button-secondary" type="button" onClick={() => setSelectedIds([])} disabled={!selected.length}>Clear selection</button></div>
        {!experiments.length ? <div className="empty-state compact-empty"><h3>No experiments to compare</h3><p>Add experiment results before using comparison.</p><Link to="/experiments?new=true" className="button button-primary">Create experiment</Link></div> : <div className="selection-list">{experiments.map((experiment) => <label className={`selection-item ${selectedIds.includes(experiment._id) ? 'selection-selected' : ''}`} key={experiment._id}><input type="checkbox" checked={selectedIds.includes(experiment._id)} disabled={!selectedIds.includes(experiment._id) && selectedIds.length >= 4} onChange={() => toggle(experiment._id)} /><span className="selection-check"><Check size={13} /></span><span className="selection-copy"><strong>{experiment.title}</strong><small>{experiment.algorithm} · {experiment.dataset}</small></span><StatusBadge status={experiment.status} /></label>)}</div>}
      </section>
      {selected.length >= 2 && <>
        {datasets.size > 1 && <div className="notice notice-warn"><AlertCircle size={17} /><span>These experiments use different datasets. Metric comparisons may not be directly equivalent.</span></div>}
        <section className="panel comparison-panel"><div className="panel-heading"><div><h2>Metric comparison</h2><p>Missing metrics remain clearly marked as not recorded.</p></div></div>
          <div className="table-scroll"><table className="data-table compare-table"><thead><tr><th>Metric</th>{selected.map((item) => <th key={item._id}>{item.title}</th>)}</tr></thead><tbody>{METRICS.map(({ key, label }) => <tr key={key}><th scope="row">{label}</th>{selected.map((item) => <td key={item._id}>{metricLabel(item[key])}</td>)}</tr>)}<tr><th scope="row">Algorithm</th>{selected.map((item) => <td key={item._id}>{item.algorithm}</td>)}</tr><tr><th scope="row">Dataset</th>{selected.map((item) => <td key={item._id}>{item.dataset}</td>)}</tr></tbody></table></div>
          <div className="comparison-chart"><h3>Recorded metrics</h3><ResponsiveContainer width="100%" height={280}><BarChart data={chartData} margin={{ top: 12, right: 12, bottom: 4, left: -16 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9edf3" /><XAxis dataKey="metric" tick={{ fill: '#748198', fontSize: 12 }} /><YAxis domain={[0, 100]} tick={{ fill: '#748198', fontSize: 11 }} /><Tooltip formatter={(value) => value === null || value === undefined ? 'Not recorded' : `${value}%`} /><Legend />{selected.map((item, index) => <Bar key={item._id} dataKey={`run${index}`} name={item.title} fill={COMPARE_COLORS[index]} radius={[3, 3, 0, 0]} />)}</BarChart></ResponsiveContainer></div>
        </section>
      </>}
    </>}
  </>;
}
