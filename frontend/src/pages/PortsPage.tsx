import React, { useEffect, useState } from 'react';
import { Port } from '../types';
import { portApi } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const empty: Partial<Port> = { code: '', name: '' };

function PortsPage() {
  const [items, setItems] = useState<Port[]>([]);
  const [form, setForm] = useState<Partial<Port>>(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => { load(); }, []);
  function load() { portApi.list({ page_size: 100 }).then(r => setItems(r.results)); }

  function openCreate() { setForm(empty); setEditId(null); setShowModal(true); }
  function openEdit(p: Port) { setForm(p); setEditId(p.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) await portApi.update(editId, form);
    else await portApi.create(form);
    setShowModal(false); load();
  }

  async function handleDelete(p: Port) {
    if (!window.confirm(`Delete port "${p.name}"?`)) return;
    await portApi.destroy(p.id); load();
  }

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Name' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Ports</h2>
          <p className="page-subtitle">Sea ports and dry ports used in vessel itineraries.</p>
        </div>
        <button className="btn btn-navy" onClick={openCreate}>+ Add Port</button>
      </div>

      <Table columns={columns} data={items} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No ports added yet." />

      {showModal && (
        <Modal title={editId ? 'Edit Port' : 'Add Port'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="field-grid-2">
              <FormField label="Code" name="code" value={form.code} onChange={handleChange} required />
              <FormField label="Name" name="name" value={form.name} onChange={handleChange} required />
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

export default PortsPage;
