import { useEffect, useState } from 'react';
import { studentsAPI, classesAPI } from '../api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { UserPlus, Search, Pencil, Trash2, Eye } from 'lucide-react';

const EMPTY = { name:'', father_name:'', class_name:'', section:'A', dob:'', gender:'Male', phone:'', address:'', monthly_fee:'', status:'active' };

export default function Students() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('active');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [viewing, setViewing] = useState(null);

  const load = () => {
    studentsAPI.getAll({ search, class_name: filterClass, status: filterStatus })
      .then(r => setStudents(r.data)).catch(console.error);
  };

  useEffect(() => {
    classesAPI.getAll().then(r => setClasses(r.data)).catch(console.error);
  }, []);

  useEffect(() => { load(); }, [search, filterClass, filterStatus]);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowForm(true); };
  const openEdit = (s) => { setEditing(s.student_id); setForm({ ...s }); setShowForm(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await studentsAPI.update(editing, form);
        toast.success('Student updated');
      } else {
        const r = await studentsAPI.create(form);
        toast.success(`Student added — ID: ${r.data.student_id}`);
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving student');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student?')) return;
    await studentsAPI.delete(id);
    toast.success('Student deleted');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-sm text-gray-500">{students.length} records found</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}>
          <UserPlus size={16}/> Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="card py-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 flex-1 min-w-[200px]">
          <Search size={16} className="text-gray-400" />
          <input placeholder="Search name / ID..." className="bg-transparent text-sm py-1.5 outline-none w-full"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-full sm:w-40" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-full sm:w-32" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Student ID','Name','Father','Class','Phone','Monthly Fee','Status','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map(s => (
              <tr key={s.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-emerald-700">{s.student_id}</td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 text-gray-600">{s.father_name}</td>
                <td className="px-4 py-3">{s.class_name} {s.section && `- ${s.section}`}</td>
                <td className="px-4 py-3">{s.phone}</td>
                <td className="px-4 py-3">Rs. {s.monthly_fee?.toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={s.status === 'active' ? 'badge-green' : 'badge-red'}>{s.status}</span>
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => setViewing(s)} className="text-emerald-600 hover:text-emerald-800"><Eye size={16}/></button>
                  <button onClick={() => openEdit(s)} className="text-yellow-600 hover:text-yellow-800"><Pencil size={16}/></button>
                  <button onClick={() => handleDelete(s.student_id)} className="text-red-600 hover:text-red-800"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && <p className="text-center py-10 text-gray-400">No students found.</p>}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <Modal title={editing ? 'Edit Student' : 'Add New Student'} onClose={() => setShowForm(false)} size="lg">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            </div>
            <div>
              <label className="label">Father's Name</label>
              <input className="input" value={form.father_name || ''} onChange={e => setForm({...form, father_name: e.target.value})} />
            </div>
            <div>
              <label className="label">Class</label>
              <select className="input" value={form.class_name || ''} onChange={e => setForm({...form, class_name: e.target.value})}>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Section</label>
              <select className="input" value={form.section || 'A'} onChange={e => setForm({...form, section: e.target.value})}>
                {['A','B','C','D'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input type="date" className="input" value={form.dob || ''} onChange={e => setForm({...form, dob: e.target.value})} />
            </div>
            <div>
              <label className="label">Gender</label>
              <select className="input" value={form.gender || 'Male'} onChange={e => setForm({...form, gender: e.target.value})}>
                <option>Male</option><option>Female</option>
              </select>
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
            <div>
              <label className="label">Monthly Fee (Rs.)</label>
              <input type="number" className="input" value={form.monthly_fee || ''} onChange={e => setForm({...form, monthly_fee: e.target.value})} />
            </div>
            <div>
              <label className="label">Admission Date</label>
              <input type="date" className="input" value={form.admission_date || ''} onChange={e => setForm({...form, admission_date: e.target.value})} />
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
              <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add Student'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Details Modal */}
      {viewing && (
        <Modal title="Student Details" onClose={() => setViewing(null)} size="md">
          <div className="space-y-3 text-sm">
            {[
              ['Student ID', viewing.student_id],
              ['Name', viewing.name],
              ["Father's Name", viewing.father_name],
              ['Class / Section', `${viewing.class_name} - ${viewing.section}`],
              ['Date of Birth', viewing.dob],
              ['Gender', viewing.gender],
              ['Phone', viewing.phone],
              ['Address', viewing.address],
              ['Admission Date', viewing.admission_date],
              ['Monthly Fee', `Rs. ${viewing.monthly_fee?.toLocaleString()}`],
              ['Status', viewing.status],
            ].map(([label, val]) => (
              <div key={label} className="flex gap-3 border-b pb-2">
                <span className="w-36 font-medium text-gray-500 flex-shrink-0">{label}</span>
                <span className="text-gray-800">{val || '—'}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
