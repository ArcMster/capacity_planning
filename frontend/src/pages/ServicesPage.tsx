import React, { useEffect, useState } from 'react';
import { Service } from '../types';
import { serviceApi } from '../api';
import Table from '../components/Table';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import '../styles.css';

const empty: Partial<Service> = { code: '', name: '', description: null };

function ServicesPage() {
  const [items, setItems] = useState<Service[]>([]);
  const [form, setForm] = useState<Partial<Service>>(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => { load(); }, []);
  function load() { serviceApi.list({ page_size: 100 }).then(r => setItems(r.results)); }

  function openCreate() { setForm(empty); setEditId(null); setShowModal(true); }
  function openEdit(s: Service) { setForm(s); setEditId(s.id); setShowModal(true); }
  function handleChange(name: string, value: any) { setForm(f => ({ ...f, [name]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) await serviceApi.update(editId, form);
    else await serviceApi.create(form);
    setShowModal(false); load();
  }

  async function handleDelete(s: Service) {
    if (!window.confirm(`Delete service "${s.name}"?`)) return;
    await serviceApi.destroy(s.id); load();
  }

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Services</h2>
          <p className="page-subtitle">Define shipping services as per DCSA information model.</p>
        </div>
        <button className="btn btn-navy" onClick={openCreate}>+ Add Service</button>
      </div>

      <Table columns={columns} data={items} onEdit={openEdit} onDelete={handleDelete}
        emptyMessage="No services defined yet." />

      {showModal && (
        <Modal title={editId ? 'Edit Service' : 'Add Service'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit}>
            <div className="field-grid-2">
              <FormField label="Code" name="code" value={form.code} onChange={handleChange} required />
              <FormField label="Name" name="name" value={form.name} onChange={handleChange} required />
            </div>
            <FormField label="Description" name="description" type="textarea" value={form.description} onChange={handleChange} />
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

export default ServicesPage;
