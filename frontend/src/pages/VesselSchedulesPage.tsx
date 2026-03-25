import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VesselSchedule, Vessel, Service } from '../types';
import { vesselScheduleApi, vesselApi, serviceApi, syncFromXpress } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const empty: Partial<VesselSchedule> = {
  voyage: '', vessel: undefined, service: undefined,
  status: 'UCMP', direction: null, is_phase_in: false,
  arrival_berthed: null, departure_time: null, previous_schedule: null,
};

const STATUS_OPTS = [{ value: 'UCMP', label: 'Uncompleted' }, { value: 'CMPL', label: 'Completed' }];
const DIR_OPTS = ['FORWARD', 'BACKWARD', 'STRAIGHT', 'EAST', 'WEST'].map(d => ({ value: d, label: d }));
const TODAY = new Date().toISOString().slice(0, 10);

function VesselSchedulesPage() {
  const [items, setItems] = useState<VesselSchedule[]>([]);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [form, setForm] = useState<Partial<VesselSchedule>>(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [syncDate, setSyncDate] = useState(TODAY);

  // — Add from Xpress state —
  const [showFetchModal, setShowFetchModal] = useState(false);
  const [fetchQuery, setFetchQuery] = useState('');
  const [fetchDate, setFetchDate] = useState(TODAY);
  const [selectedImo, setSelectedImo] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [fetchingVessel, setFetchingVessel] = useState(false);
  const [fetchResult, setFetchResult] = useState<any>(null);

  const navigate = useNavigate();

  useEffect(() => {
    load();
    vesselApi.list({ page_size: 200 }).then(r => setVessels(r.results));
    serviceApi.list({ page_size: 200 }).then(r => setServices(r.results));
  }, []);

  function load() { vesselScheduleApi.list({ page_size: 100 }).then(r => setItems(r.results)); }
  function openCreate() { setForm(empty); setEditId(null); setShowModal(true); }
  function openEdit(s: VesselSchedule) { setForm(s); setEditId(s.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (editId) await vesselScheduleApi.update(editId, form);
    else await vesselScheduleApi.create(form);
    setShowModal(false); load();
  }

  async function handleSync() {
    setSyncing(true); setSyncResult(null);
    try {
      const result = await syncFromXpress(syncDate);
      setSyncResult({ ok: true, ...result });
      load();
      vesselApi.list({ page_size: 200 }).then(r => setVessels(r.results));
    } catch (err: any) {
      const data = err?.response?.data ?? {};
      setSyncResult({
        ok: false,
        detail: data.detail ?? 'Sync failed',
        upstream_status: data.upstream_status,
        upstream_url: data.upstream_url,
        upstream_error: data.upstream_error,
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleDelete(s: VesselSchedule) {
    if (!window.confirm(`Delete schedule "${s.voyage}"?`)) return;
    await vesselScheduleApi.destroy(s.id); load();
  }

  // — Add from Xpress handlers —
  function openFetchModal() {
    setFetchQuery(''); setSelectedImo(''); setFetchDate(TODAY);
    setFetchResult(null); setShowSuggestions(false);
    setShowFetchModal(true);
  }

  function handleFetchQueryChange(val: string) {
    setFetchQuery(val);
    setSelectedImo('');          // clear confirmed IMO when user types again
    setShowSuggestions(true);
  }

  function pickSuggestion(v: Vessel) {
    setFetchQuery(`${v.name} (IMO: ${v.imo})`);
    setSelectedImo(v.imo);
    setShowSuggestions(false);
  }

  // Resolve the IMO to use: confirmed pick OR raw typed text treated as IMO
  const resolvedImo = selectedImo || fetchQuery.trim();

  const suggestions = fetchQuery.trim()
    ? vessels.filter(v =>
        v.name.toLowerCase().includes(fetchQuery.toLowerCase()) ||
        v.imo.includes(fetchQuery.trim())
      ).slice(0, 8)
    : [];

  async function handleFetchFromXpress() {
    if (!resolvedImo) return;
    setFetchingVessel(true); setFetchResult(null);
    try {
      const result = await syncFromXpress(fetchDate, [resolvedImo]);
      setFetchResult({ ok: true, ...result });
      load();
      vesselApi.list({ page_size: 200 }).then(r => setVessels(r.results));
    } catch (err: any) {
      const data = err?.response?.data ?? {};
      setFetchResult({
        ok: false,
        detail: data.detail ?? 'Fetch failed',
        upstream_status: data.upstream_status,
        upstream_error: data.upstream_error,
      });
    } finally {
      setFetchingVessel(false);
    }
  }

  const vesselOpts  = vessels.map(v => ({ value: v.id, label: `${v.name} (${v.code})` }));
  const serviceOpts = services.map(s => ({ value: s.id, label: s.name }));
  const scheduleOpts = items.map(s => ({ value: s.id, label: `${s.voyage} — ${s.vessel_name}` }));

  const dirStyle = (dir: string | null) => {
    if (dir === 'EAST') return { background: '#dbeafe', color: '#1e40af', border: '1px solid #93c5fd' };
    if (dir === 'WEST') return { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' };
    return { background: '#f3f4f6', color: '#6b7280', border: '1px solid #e5e7eb' };
  };

  const columns = [
    {
      key: 'voyage', label: 'Voyage',
      render: (r: VesselSchedule) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: 13 }}>{r.voyage}</span>
            {r.direction && (
              <span style={{
                ...dirStyle(r.direction),
                fontSize: 11, padding: '1px 6px', borderRadius: 4, fontWeight: 600,
              }}>
                {r.direction === 'EAST' ? '→ E' : r.direction === 'WEST' ? '← W' : r.direction}
              </span>
            )}
          </div>
          {r.previous_voyage && (
            <span style={{ fontSize: 11, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 3 }}>
              <span style={{ color: '#9ca3af' }}>continues from</span>
              <span style={{
                background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd',
                padding: '1px 5px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 600,
              }}>
                ← {r.previous_voyage}
              </span>
            </span>
          )}
        </div>
      ),
    },
    { key: 'vessel_name', label: 'Vessel' },
    { key: 'service_name', label: 'Service' },
    {
      key: 'status', label: 'Status',
      render: (r: VesselSchedule) => (
        <span className={`badge ${r.status === 'CMPL' ? 'badge-green' : 'badge-amber'}`}>
          {r.status === 'CMPL' ? 'Completed' : 'Uncompleted'}
        </span>
      ),
    },
    {
      key: 'arrival_berthed', label: 'Arrival',
      render: (r: VesselSchedule) => r.arrival_berthed ? new Date(r.arrival_berthed).toLocaleString() : '—',
    },
    {
      key: 'departure_time', label: 'Departure',
      render: (r: VesselSchedule) => r.departure_time ? new Date(r.departure_time).toLocaleString() : '—',
    },
    {
      key: 'id', label: 'Port Calls',
      render: (r: VesselSchedule) => (
        <button className="btn btn-teal btn-sm" onClick={() => navigate(`/schedules/${r.id}/ports`)}>
          View Ports →
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Vessel Schedules</h2>
          <p className="page-subtitle">Manage voyage schedules, track status and port rotations.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label htmlFor="sync-date" style={{ fontSize: 13, color: '#6b7280', whiteSpace: 'nowrap' }}>
              Start Date
            </label>
            <input
              id="sync-date"
              type="date"
              value={syncDate}
              onChange={e => setSyncDate(e.target.value)}
              disabled={syncing}
              style={{
                padding: '6px 10px', borderRadius: 6, border: '1px solid #d1d5db',
                fontSize: 13, color: '#374151', background: '#fff', cursor: 'pointer',
              }}
            />
          </div>
          <button className="btn btn-teal" onClick={handleSync} disabled={syncing}
            title="Fetch latest vessel schedules from Xpress DCSA API">
            {syncing ? '⏳ Syncing…' : '🔄 Sync from Xpress'}
          </button>
          <button className="btn btn-primary" onClick={openFetchModal}
            title="Fetch schedule for a specific vessel from Xpress">
            ➕ Add from Xpress
          </button>
          <button className="btn btn-navy" onClick={openCreate}>+ Add Schedule</button>
        </div>
      </div>

      {syncResult && (
        <div style={{
          marginBottom: 16, padding: '12px 18px', borderRadius: 8,
          background: syncResult.ok ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${syncResult.ok ? '#bbf7d0' : '#fecaca'}`,
          color: syncResult.ok ? '#166534' : '#991b1b',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span>
            {syncResult.ok ? (
              <>
                ✅ Sync complete — {syncResult.vessels} vessel(s), {syncResult.schedules} schedule(s), {syncResult.port_of_calls} port call(s) imported.
                {syncResult.errors?.length > 0 && (
                  <span style={{ marginLeft: 10, color: '#d97706' }}>⚠️ {syncResult.errors.length} partial warning(s)</span>
                )}
              </>
            ) : (
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <strong>❌ {syncResult.detail}{syncResult.upstream_status ? ` (HTTP ${syncResult.upstream_status})` : ''}</strong>
                {syncResult.upstream_url && (
                  <span style={{ fontSize: 12, color: '#7f1d1d', wordBreak: 'break-all' }}>URL: {syncResult.upstream_url}</span>
                )}
                {syncResult.upstream_error && (
                  <code style={{ fontSize: 12, background: '#fecaca', padding: '4px 8px', borderRadius: 4, display: 'block', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {typeof syncResult.upstream_error === 'string'
                      ? syncResult.upstream_error
                      : JSON.stringify(syncResult.upstream_error, null, 2)}
                  </code>
                )}
              </span>
            )}
          </span>
          <button onClick={() => setSyncResult(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
        </div>
      )}

      <Table columns={columns} data={items} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No schedules created yet. Click '+ Add Schedule' to begin." />

      {showFetchModal && (
        <Modal title="Add Schedule from Xpress" onClose={() => setShowFetchModal(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Vessel search */}
            <div style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                Vessel Name or IMO <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Type vessel name or paste IMO…"
                value={fetchQuery}
                onChange={e => handleFetchQueryChange(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                style={{
                  width: '100%', padding: '8px 12px', borderRadius: 6,
                  border: '1px solid #d1d5db', fontSize: 14, boxSizing: 'border-box',
                }}
                autoFocus
              />
              {showSuggestions && suggestions.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                  background: '#fff', border: '1px solid #d1d5db', borderRadius: 6,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.12)', maxHeight: 220, overflowY: 'auto',
                }}>
                  {suggestions.map(v => (
                    <div
                      key={v.id}
                      onMouseDown={() => pickSuggestion(v)}
                      style={{
                        padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #f3f4f6',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f0f9ff')}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}
                    >
                      <span style={{ fontWeight: 500, fontSize: 14 }}>{v.name}</span>
                      <span style={{
                        fontSize: 12, fontFamily: 'monospace', color: '#0369a1',
                        background: '#e0f2fe', padding: '2px 6px', borderRadius: 4,
                      }}>
                        IMO {v.imo}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {resolvedImo && (
                <div style={{ marginTop: 6, fontSize: 12, color: '#6b7280' }}>
                  Will query Xpress for IMO:{' '}
                  <span style={{
                    fontFamily: 'monospace', fontWeight: 700, color: '#0369a1',
                    background: '#e0f2fe', padding: '1px 6px', borderRadius: 4,
                  }}>
                    {resolvedImo}
                  </span>
                </div>
              )}
            </div>

            {/* Start date */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                Start Date
              </label>
              <input
                type="date"
                value={fetchDate}
                onChange={e => setFetchDate(e.target.value)}
                style={{
                  padding: '8px 12px', borderRadius: 6, border: '1px solid #d1d5db',
                  fontSize: 14, width: '100%', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Result banner */}
            {fetchResult && (
              <div style={{
                padding: '10px 14px', borderRadius: 6,
                background: fetchResult.ok ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${fetchResult.ok ? '#bbf7d0' : '#fecaca'}`,
                color: fetchResult.ok ? '#166534' : '#991b1b',
                fontSize: 13,
              }}>
                {fetchResult.ok ? (
                  <>
                    ✅ {fetchResult.vessels} vessel(s), {fetchResult.schedules} schedule(s),{' '}
                    {fetchResult.port_of_calls} port call(s) imported.
                    {fetchResult.errors?.length > 0 && (
                      <div style={{ marginTop: 4, color: '#d97706' }}>
                        ⚠️ {fetchResult.errors.length} warning(s): {fetchResult.errors[0]}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <strong>❌ {fetchResult.detail}
                      {fetchResult.upstream_status ? ` (HTTP ${fetchResult.upstream_status})` : ''}
                    </strong>
                    {fetchResult.upstream_error && (
                      <code style={{
                        display: 'block', marginTop: 4, fontSize: 11,
                        background: '#fecaca', padding: '4px 8px', borderRadius: 4,
                        whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                      }}>
                        {typeof fetchResult.upstream_error === 'string'
                          ? fetchResult.upstream_error
                          : JSON.stringify(fetchResult.upstream_error, null, 2)}
                      </code>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowFetchModal(false)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleFetchFromXpress}
                disabled={fetchingVessel || !resolvedImo}
              >
                {fetchingVessel ? '⏳ Fetching…' : '🔄 Fetch from Xpress'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showModal && (
        <Modal title={editId ? 'Edit Schedule' : 'New Vessel Schedule'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <FormField label="Voyage" name="voyage" value={form.voyage} onChange={handleChange} required />
            <div className="field-grid-2">
              <FormField label="Vessel"  name="vessel"  type="select" value={form.vessel}  onChange={handleChange} options={vesselOpts}  required />
              <FormField label="Service" name="service" type="select" value={form.service} onChange={handleChange} options={serviceOpts} required />
            </div>
            <div className="field-grid-2">
              <FormField label="Status"    name="status"    type="select" value={form.status}    onChange={handleChange} options={STATUS_OPTS} />
              <FormField label="Direction" name="direction" type="select" value={form.direction} onChange={handleChange} options={DIR_OPTS} />
            </div>
            <div className="field-grid-2">
              <FormField label="Arrival / Berthed" name="arrival_berthed"  type="datetime-local" value={form.arrival_berthed?.slice(0, 16)}  onChange={handleChange} />
              <FormField label="Departure Time"    name="departure_time"   type="datetime-local" value={form.departure_time?.slice(0, 16)}   onChange={handleChange} />
            </div>
            <FormField label="Previous Schedule" name="previous_schedule" type="select" value={form.previous_schedule} onChange={handleChange} options={scheduleOpts} />
            <FormField label="Phase In" name="is_phase_in" type="checkbox" value={form.is_phase_in} onChange={handleChange} />
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default VesselSchedulesPage;
