import React, { useEffect, useState } from 'react';
import { Vessel } from '../types';
import { vesselApi } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const empty: Partial<Vessel> = { name: '', code: '', imo: '', current_latitude: null, current_longitude: null };

function VesselsPage() {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [form, setForm] = useState<Partial<Vessel>>(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => { load(); }, []);
  function load() { vesselApi.list({ page_size: 100 }).then(r => setVessels(r.results)); }

  function openCreate() { setForm(empty); setEditId(null); setShowModal(true); }
  function openEdit(v: Vessel) { setForm(v); setEditId(v.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) await vesselApi.update(editId, form);
    else await vesselApi.create(form);
    setShowModal(false);
    load();
  }

  async function handleDelete(v: Vessel) {
    if (!window.confirm(`Delete vessel "${v.name}"?`)) return;
    await vesselApi.destroy(v.id);
    load();
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'code', label: 'Code' },
    { key: 'imo',  label: 'IMO Number' },
    { key: 'current_latitude',  label: 'Latitude' },
    { key: 'current_longitude', label: 'Longitude' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Vessels</h2>
          <p className="page-subtitle">Manage the fleet of vessels used in your services.</p>
        </div>
        <button className="btn btn-navy" onClick={openCreate}>+ Add Vessel</button>
      </div>

      <Table columns={columns} data={vessels} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No vessels added yet. Click '+ Add Vessel' to get started." />

      {showModal && (
        <Modal title={editId ? 'Edit Vessel' : 'Add Vessel'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="field-grid-2">
              <FormField label="Name"  name="name" value={form.name} onChange={handleChange} required />
              <FormField label="Code"  name="code" value={form.code} onChange={handleChange} required />
            </div>
            <FormField label="IMO Number" name="imo" value={form.imo} onChange={handleChange} />
            <div className="field-grid-2">
              <FormField label="Current Latitude"  name="current_latitude"  type="number" value={form.current_latitude}  onChange={handleChange} />
              <FormField label="Current Longitude" name="current_longitude" type="number" value={form.current_longitude} onChange={handleChange} />
            </div>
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

export default VesselsPage;
