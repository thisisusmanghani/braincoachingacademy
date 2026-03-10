import { useEffect, useState } from 'react';
import { classesAPI } from '../api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { PlusCircle, Pencil, Trash2, GraduationCap } from 'lucide-react';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', monthly_fee: '' });

  const load = () => classesAPI.getAll().then(r => setClasses(r.data));
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm({ name: '', monthly_fee: '' }); setShowForm(true); };
  const openEdit = (c) => { setEditing(c.id); setForm({ name: c.name, monthly_fee: c.monthly_fee }); setShowForm(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await classesAPI.update(editing, form);
        toast.success('Class updated');
      } else {
        await classesAPI.create(form);
        toast.success('Class added');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class?')) return;
    await classesAPI.delete(id);
    toast.success('Class deleted');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Classes</h1>
          <p className="text-sm text-gray-500">Manage classes and their default fees</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}>
          <PlusCircle size={16} /> Add Class
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {classes.map(c => (
          <div key={c.id} className="card flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center">
                <GraduationCap size={20} />
              </div>
              <div>
                <p className="font-semibold text-gray-800">{c.name}</p>
                <p className="text-sm text-gray-500">Rs. {c.monthly_fee?.toLocaleString()} / month</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => openEdit(c)} className="text-yellow-600 hover:text-yellow-800 p-1"><Pencil size={14} /></button>
              <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:text-red-800 p-1"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {classes.length === 0 && <p className="text-center py-10 text-gray-400">No classes defined.</p>}

      {showForm && (
        <Modal title={editing ? 'Edit Class' : 'Add Class'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Class Name *</label>
              <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Class 6" />
            </div>
            <div>
              <label className="label">Default Monthly Fee (Rs.)</label>
              <input type="number" className="input" value={form.monthly_fee} onChange={e => setForm({ ...form, monthly_fee: e.target.value })} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add Class'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
