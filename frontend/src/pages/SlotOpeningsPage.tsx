import React, { useEffect, useState } from 'react';
import { SlotOpening, SlotWeightStatus, Vessel, VesselSchedule, Port, PortOfCall } from '../types';
import { slotOpeningApi, slotWeightStatusApi, vesselApi, vesselScheduleApi, portApi, portOfCallApi } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const CRITERIA_OPTS = [
  { value: 'DEAD',    label: 'Dead Freight contract' },
  { value: 'SEGM',    label: 'Segment Contract' },
  { value: 'SEGMDIR', label: 'Segment Direct' },
  { value: 'SEGMTHR', label: 'Segment Through Slot' },
];
const WS_STATUS_OPTS = [
  { value: 'LADN', label: 'Laden' },
  { value: 'TRST', label: 'Transshipment' },
  { value: 'EMTY', label: 'Empty' },
];
const wsBadge: Record<string, string> = { LADN: 'badge-blue', TRST: 'badge-teal', EMTY: 'badge-slate' };
const criteriaBadge: Record<string, string> = { DEAD: 'badge-amber', SEGM: 'badge-purple', SEGMDIR: 'badge-blue', SEGMTHR: 'badge-teal' };

const emptyWS: Partial<SlotWeightStatus> = {
  status: 'LADN', total_slots: 0, used_slots: 0, provisioned_slots: 0,
  total_weight: '0', used_weight: '0', provisioned_weight: '0',
};

function SlotOpeningsPage() {
  const [items, setItems] = useState<SlotOpening[]>([]);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [schedules, setSchedules] = useState<VesselSchedule[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [portCalls, setPortCalls] = useState<PortOfCall[]>([]);
  const [form, setForm] = useState<Partial<SlotOpening>>({ opening_criteria: 'SEGMDIR' });
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showWSModal, setShowWSModal] = useState(false);
  const [wsForm, setWsForm] = useState<Partial<SlotWeightStatus>>(emptyWS);
  const [wsEditId, setWsEditId] = useState<number | null>(null);
  const [activeSlot, setActiveSlot] = useState<SlotOpening | null>(null);

  useEffect(() => {
    load();
    vesselApi.list({ page_size: 200 }).then(r => setVessels(r.results));
    vesselScheduleApi.list({ page_size: 200 }).then(r => setSchedules(r.results));
    portApi.list({ page_size: 500 }).then(r => setPorts(r.results));
    portOfCallApi.list({ page_size: 1000 }).then(r => setPortCalls(r.results));
  }, []);

  function load() { slotOpeningApi.list({ page_size: 100 }).then(r => setItems(r.results)); }

  function openCreate() { setForm({ opening_criteria: 'SEGMDIR' }); setEditId(null); setShowModal(true); }
  function openEdit(s: SlotOpening) { setForm(s); setEditId(s.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) await slotOpeningApi.update(editId, form);
    else await slotOpeningApi.create(form);
    setShowModal(false); load();
  }

  async function handleDelete(s: SlotOpening) {
    if (!window.confirm('Delete this slot opening?')) return;
    await slotOpeningApi.destroy(s.id); load();
  }

  function openWSManager(slot: SlotOpening) {
    setActiveSlot(slot); setWsForm({ ...emptyWS, slot_opening: slot.id });
    setWsEditId(null); setShowWSModal(true);
  }
  function openWSEdit(ws: SlotWeightStatus) { setWsForm(ws); setWsEditId(ws.id); }
  function handleWSChange(name: string, value: any) { setWsForm(f => ({ ...f, [name]: value })); }

  async function handleWSSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (wsEditId) await slotWeightStatusApi.update(wsEditId, wsForm);
    else await slotWeightStatusApi.create(wsForm);
    setWsForm({ ...emptyWS, slot_opening: activeSlot!.id }); setWsEditId(null);
    const refreshed = await slotOpeningApi.list({ page_size: 100 });
    setItems(refreshed.results);
    setActiveSlot(refreshed.results.find(i => i.id === activeSlot?.id) ?? null);
  }

  async function handleWSDelete(ws: SlotWeightStatus) {
    if (!window.confirm('Delete this weight status?')) return;
    await slotWeightStatusApi.destroy(ws.id);
    const refreshed = await slotOpeningApi.list({ page_size: 100 });
    setItems(refreshed.results);
    setActiveSlot(refreshed.results.find(i => i.id === activeSlot?.id) ?? null);
  }

  const vesselOpts   = vessels.map(v => ({ value: v.id, label: `${v.name} (${v.code})` }));
  const scheduleOpts = schedules.map(s => ({ value: s.id, label: `${s.voyage} — ${s.vessel_name}` }));
  const portOpts     = ports.map(p => ({ value: p.id, label: `${p.name} (${p.code})` }));
  const filteredPOCOpts = portCalls
    .filter(pc => !form.vessel_schedule || pc.vessel_schedule === Number(form.vessel_schedule))
    .map(pc => ({ value: pc.id, label: `${pc.port_name} (order ${pc.port_order})` }));

  const columns = [
    { key: 'vessel_name', label: 'Vessel' },
    { key: 'opening_criteria', label: 'Criteria', render: (r: SlotOpening) => (
      <span className={`badge ${criteriaBadge[r.opening_criteria] ?? 'badge-slate'}`}>
        {CRITERIA_OPTS.find(o => o.value === r.opening_criteria)?.label ?? r.opening_criteria}
      </span>
    )},
    { key: 'port_name',    label: 'From Port', render: (r: SlotOpening) => r.port_name ?? '—' },
    { key: 'to_port_name', label: 'To Port',   render: (r: SlotOpening) => r.to_port_name ?? '—' },
    { key: 'operator_name', label: 'Operator', render: (r: SlotOpening) => r.operator_name ?? '—' },
    { key: 'weight_statuses', label: 'Weight Statuses', render: (r: SlotOpening) => (
      <button className="btn btn-purple btn-sm" onClick={() => openWSManager(r)}>
        📊 {r.weight_statuses.length} status{r.weight_statuses.length !== 1 ? 'es' : ''}
      </button>
    )},
  ];

  const wsTableColumns = [
    { key: 'status', label: 'Type', render: (r: SlotWeightStatus) => (
      <span className={`badge ${wsBadge[r.status] ?? 'badge-slate'}`}>
        {WS_STATUS_OPTS.find(o => o.value === r.status)?.label ?? r.status}
      </span>
    )},
    { key: 'total_slots',       label: 'Total Slots' },
    { key: 'used_slots',        label: 'Used' },
    { key: 'provisioned_slots', label: 'Provisioned' },
    { key: 'total_weight',      label: 'Total (t)' },
    { key: 'used_weight',       label: 'Used (t)' },
    { key: 'provisioned_weight', label: 'Prov. (t)' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Slot Openings</h2>
          <p className="page-subtitle">Define slot allocations per voyage leg, with laden/transshipment/empty breakdowns.</p>
        </div>
        <button className="btn btn-navy" onClick={openCreate}>+ Add Slot Opening</button>
      </div>

      <Table columns={columns} data={items} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No slot openings defined yet." />

      {/* Slot Opening form modal */}
      {showModal && (
        <Modal title={editId ? 'Edit Slot Opening' : 'New Slot Opening'} onClose={() => setShowModal(false)} size="lg">
          <form onSubmit={handleSubmit}>
            <div className="field-grid-2">
              <FormField label="Vessel"           name="vessel"           type="select" value={form.vessel}           onChange={handleChange} options={vesselOpts}   required />
              <FormField label="Vessel Schedule"  name="vessel_schedule"  type="select" value={form.vessel_schedule}  onChange={handleChange} options={scheduleOpts} required />
            </div>
            <FormField label="Opening Criteria" name="opening_criteria" type="select" value={form.opening_criteria} onChange={handleChange} options={CRITERIA_OPTS} />
            <div className="section-divider">Origin Leg</div>
            <div className="field-grid-2">
              <FormField label="From Port"         name="port"       type="select" value={form.port}       onChange={handleChange} options={portOpts} />
              <FormField label="From Port of Call" name="call_port"  type="select" value={form.call_port}  onChange={handleChange} options={filteredPOCOpts} />
            </div>
            <div className="section-divider">Destination Leg</div>
            <div className="field-grid-2">
              <FormField label="To Port"             name="to_port"           type="select" value={form.to_port}           onChange={handleChange} options={portOpts} />
              <FormField label="To Vessel Schedule"  name="to_vessel_schedule" type="select" value={form.to_vessel_schedule} onChange={handleChange} options={scheduleOpts} />
            </div>
            <FormField label="To Port of Call" name="to_call_port" type="select" value={form.to_call_port} onChange={handleChange} options={filteredPOCOpts} />
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Weight status manager modal */}
      {showWSModal && activeSlot && (
        <Modal
          title={`Weight Statuses — ${activeSlot.vessel_name} · ${activeSlot.port_name ?? '?'} → ${activeSlot.to_port_name ?? '?'}`}
          onClose={() => { setShowWSModal(false); setWsForm(emptyWS); setWsEditId(null); }}
          size="lg"
        >
          <Table columns={wsTableColumns} data={activeSlot.weight_statuses} onEdit={openWSEdit} onDelete={handleWSDelete}
            emptyMessage="No weight statuses yet. Add one below." />

          <div className="section-divider" style={{ marginTop: 24 }}>{wsEditId ? 'Edit' : 'Add'} Weight Status</div>
          <form onSubmit={handleWSSubmit}>
            <FormField label="Type" name="status" type="select" value={wsForm.status} onChange={handleWSChange} options={WS_STATUS_OPTS} />
            <div className="field-grid-3">
              <FormField label="Total Slots"       name="total_slots"       type="number" value={wsForm.total_slots}       onChange={handleWSChange} />
              <FormField label="Used Slots"        name="used_slots"        type="number" value={wsForm.used_slots}        onChange={handleWSChange} />
              <FormField label="Provisioned Slots" name="provisioned_slots" type="number" value={wsForm.provisioned_slots} onChange={handleWSChange} />
              <FormField label="Total Weight (t)"       name="total_weight"       type="number" value={wsForm.total_weight}       onChange={handleWSChange} />
              <FormField label="Used Weight (t)"        name="used_weight"        type="number" value={wsForm.used_weight}        onChange={handleWSChange} />
              <FormField label="Provisioned Weight (t)" name="provisioned_weight" type="number" value={wsForm.provisioned_weight} onChange={handleWSChange} />
            </div>
            <div className="form-actions">
              {wsEditId && (
                <button type="button" className="btn btn-ghost" onClick={() => { setWsForm({ ...emptyWS, slot_opening: activeSlot.id }); setWsEditId(null); }}>
                  Cancel Edit
                </button>
              )}
              <button type="submit" className="btn btn-primary">{wsEditId ? 'Update' : '+ Add'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default SlotOpeningsPage;
