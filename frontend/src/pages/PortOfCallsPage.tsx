import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PortOfCall, Port, Terminal, VesselSchedule } from '../types';
import { portOfCallApi, portApi, terminalApi, vesselScheduleApi } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const STATUS_OPTS      = ['ARRIVED', 'NOT ARRIVED', 'SAILED', 'NOT SAILED', 'OMITTED'].map(s => ({ value: s, label: s }));
const PORT_STATUS_OPTS = ['PHASE IN', 'PHASE OUT', 'CUT AND RUN', 'ACTIVE', 'OMITTED'].map(s => ({ value: s, label: s }));

const statusBadge: Record<string, string> = {
  ARRIVED: 'badge-green', SAILED: 'badge-blue',
  OMITTED: 'badge-red', 'NOT ARRIVED': 'badge-amber', 'NOT SAILED': 'badge-slate',
};
const portStatusBadge: Record<string, string> = {
  ACTIVE: 'badge-green', 'PHASE IN': 'badge-teal', 'PHASE OUT': 'badge-amber',
  'CUT AND RUN': 'badge-red', OMITTED: 'badge-slate',
};

function PortOfCallsPage() {
  const { scheduleId } = useParams<{ scheduleId: string }>();
  const navigate = useNavigate();
  const [items, setItems] = useState<PortOfCall[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [schedule, setSchedule] = useState<VesselSchedule | null>(null);
  const [form, setForm] = useState<Partial<PortOfCall>>({});
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    portOfCallApi.list({ vessel_schedule: scheduleId, page_size: 100 }).then(r => setItems(r.results));
    portApi.list({ page_size: 500 }).then(r => setPorts(r.results));
    terminalApi.list({ page_size: 500 }).then(r => setTerminals(r.results));
    if (scheduleId) vesselScheduleApi.retrieve(Number(scheduleId)).then(setSchedule);
  }, [scheduleId]);

  function load() { portOfCallApi.list({ vessel_schedule: scheduleId, page_size: 100 }).then(r => setItems(r.results)); }

  function openCreate() {
    setForm({ vessel_schedule: Number(scheduleId), port_order: items.length + 1, status: 'NOT SAILED', port_status: 'ACTIVE' });
    setEditId(null); setShowModal(true);
  }
  function openEdit(p: PortOfCall) { setForm(p); setEditId(p.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) await portOfCallApi.update(editId, form);
    else await portOfCallApi.create(form);
    setShowModal(false); load();
  }

  async function handleDelete(p: PortOfCall) {
    if (!window.confirm(`Remove "${p.port_name}" from this schedule?`)) return;
    await portOfCallApi.destroy(p.id); load();
  }

  const portOpts     = ports.map(p => ({ value: p.id, label: `${p.name} (${p.code})` }));
  const terminalOpts = terminals.map(t => ({ value: t.id, label: `${t.name} · ${t.port_name}` }));

  const columns = [
    { key: 'port_order', label: '#', render: (r: PortOfCall) => (
      <span style={{ background: '#e0f2fe', color: '#0369a1', borderRadius: 4, padding: '2px 8px', fontWeight: 700, fontSize: 12 }}>
        {r.port_order}
      </span>
    )},
    { key: 'port_name',     label: 'Port' },
    { key: 'terminal_name', label: 'Terminal', render: (r: PortOfCall) => r.terminal_name ?? '—' },
    { key: 'eta', label: 'ETA', render: (r: PortOfCall) => r.eta ? new Date(r.eta).toLocaleString() : '—' },
    { key: 'etd', label: 'ETD', render: (r: PortOfCall) => r.etd ? new Date(r.etd).toLocaleString() : '—' },
    { key: 'ata', label: 'ATA', render: (r: PortOfCall) => r.ata ? new Date(r.ata).toLocaleString() : '—' },
    { key: 'atd', label: 'ATD', render: (r: PortOfCall) => r.atd ? new Date(r.atd).toLocaleString() : '—' },
    { key: 'status', label: 'Status', render: (r: PortOfCall) => (
      <span className={`badge ${statusBadge[r.status] ?? 'badge-slate'}`}>{r.status}</span>
    )},
    { key: 'port_status', label: 'Port Status', render: (r: PortOfCall) => (
      <span className={`badge ${portStatusBadge[r.port_status] ?? 'badge-slate'}`}>{r.port_status}</span>
    )},
    { key: 'call_no', label: 'Call No.', render: (r: PortOfCall) => r.call_no ?? '—' },
  ];

  return (
    <div>
      <button className="back-link" onClick={() => navigate('/schedules')}>← Back to Schedules</button>
      <div className="page-header">
        <div>
          <h2 className="page-title">Port of Calls</h2>
          {schedule && (
            <p className="page-subtitle">
              🚢 <strong>{schedule.vessel_name}</strong> &nbsp;·&nbsp; Voyage <strong>{schedule.voyage}</strong>
              &nbsp;
              <span className={`badge ${schedule.status === 'CMPL' ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: 10, verticalAlign: 'middle' }}>
                {schedule.status === 'CMPL' ? 'Completed' : 'Uncompleted'}
              </span>
            </p>
          )}
        </div>
        <button className="btn btn-navy" onClick={openCreate}>+ Add Port</button>
      </div>

      <Table columns={columns} data={items} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No ports of call added yet for this schedule." />

      {showModal && (
        <Modal title={editId ? 'Edit Port of Call' : 'Add Port of Call'} onClose={() => setShowModal(false)} size="lg">
          <form onSubmit={handleSubmit}>
            <div className="field-grid-2">
              <FormField label="Port"             name="port"     type="select" value={form.port}     onChange={handleChange} options={portOpts} required />
              <FormField label="To Port (next)"   name="to_port"  type="select" value={form.to_port}  onChange={handleChange} options={portOpts} />
            </div>
            <div className="field-grid-2">
              <FormField label="Terminal"    name="terminal"    type="select" value={form.terminal}    onChange={handleChange} options={terminalOpts} />
              <FormField label="Port Order"  name="port_order"  type="number" value={form.port_order}  onChange={handleChange} />
            </div>
            <div className="section-divider">Estimated Times</div>
            <div className="field-grid-2">
              <FormField label="ETA" name="eta" type="datetime-local" value={form.eta?.slice(0, 16)} onChange={handleChange} />
              <FormField label="ETD" name="etd" type="datetime-local" value={form.etd?.slice(0, 16)} onChange={handleChange} />
            </div>
            <div className="section-divider">Actual Times</div>
            <div className="field-grid-2">
              <FormField label="ATA" name="ata" type="datetime-local" value={form.ata?.slice(0, 16)} onChange={handleChange} />
              <FormField label="ATD" name="atd" type="datetime-local" value={form.atd?.slice(0, 16)} onChange={handleChange} />
            </div>
            <div className="section-divider">Status</div>
            <div className="field-grid-2">
              <FormField label="Status"      name="status"      type="select" value={form.status}      onChange={handleChange} options={STATUS_OPTS} />
              <FormField label="Port Status" name="port_status" type="select" value={form.port_status} onChange={handleChange} options={PORT_STATUS_OPTS} />
            </div>
            <div className="field-grid-2">
              <FormField label="Call No." name="call_no" value={form.call_no} onChange={handleChange} />
              <FormField label="Via No."  name="via_no"  value={form.via_no}  onChange={handleChange} />
            </div>
            <FormField label="Via Date" name="via_date" type="datetime-local" value={form.via_date?.slice(0, 16)} onChange={handleChange} />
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

export default PortOfCallsPage;
