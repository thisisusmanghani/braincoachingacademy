import { useEffect, useState } from 'react';
import { staffAPI } from '../api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { UserPlus, Search, Pencil, Trash2 } from 'lucide-react';

const ROLES = ['Teacher','Admin','Principal','Receptionist','Accountant','Peon','Other'];
const EMPTY = { name:'', role:'Teacher', subject:'', phone:'', email:'', address:'', salary:'', status:'active' };

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    staffAPI.getAll({ search, role: filterRole, status: 'active' })
      .then(r => setStaff(r.data)).catch(console.error);
  };

  useEffect(() => { load(); }, [search, filterRole]);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowForm(true); };
  const openEdit = (s) => { setEditing(s.staff_id); setForm({ ...s }); setShowForm(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await staffAPI.update(editing, form);
        toast.success('Staff updated');
      } else {
        const r = await staffAPI.create(form);
        toast.success(`Staff added — ID: ${r.data.staff_id}`);
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving staff');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this staff member?')) return;
    await staffAPI.delete(id);
    toast.success('Staff deleted');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff</h1>
          <p className="text-sm text-gray-500">{staff.length} members</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}>
          <UserPlus size={16}/> Add Staff
        </button>
      </div>

      <div className="card py-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 flex-1 min-w-[200px]">
          <Search size={16} className="text-gray-400" />
          <input placeholder="Search..." className="bg-transparent text-sm py-1.5 outline-none w-full"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-full sm:w-40" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r}>{r}</option>)}
        </select>
      </div>

      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Staff ID','Name','Role','Subject','Phone','Salary','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-emerald-700">{s.staff_id}</td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3"><span className="badge-blue">{s.role}</span></td>
                <td className="px-4 py-3">{s.subject || '—'}</td>
                <td className="px-4 py-3">{s.phone}</td>
                <td className="px-4 py-3">Rs. {s.salary?.toLocaleString()}</td>
                <td className="px-4 py-3"><span className={s.status === 'active' ? 'badge-green':'badge-red'}>{s.status}</span></td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => openEdit(s)} className="text-yellow-600 hover:text-yellow-800"><Pencil size={16}/></button>
                  <button onClick={() => handleDelete(s.staff_id)} className="text-red-600 hover:text-red-800"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {staff.length === 0 && <p className="text-center py-10 text-gray-400">No staff found.</p>}
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Staff' : 'Add Staff'} onClose={() => setShowForm(false)} size="lg">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            </div>
            <div>
              <label className="label">Role *</label>
              <select className="input" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Subject</label>
              <input className="input" value={form.subject || ''} onChange={e => setForm({...form, subject: e.target.value})} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
            <div>
              <label className="label">Salary (Rs.)</label>
              <input type="number" className="input" value={form.salary || ''} onChange={e => setForm({...form, salary: e.target.value})} />
            </div>
            <div>
              <label className="label">Join Date</label>
              <input type="date" className="input" value={form.join_date || ''} onChange={e => setForm({...form, join_date: e.target.value})} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status || 'active'} onChange={e => setForm({...form, status: e.target.value})}>
                <option value="active">Active</option><option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <textarea className="input" rows={2} value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add Staff'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
