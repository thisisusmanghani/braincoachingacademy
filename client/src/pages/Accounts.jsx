import { useEffect, useState } from 'react';
import { accountsAPI } from '../api';
import Modal from '../components/Modal';
import StatCard from '../components/StatCard';
import toast from 'react-hot-toast';
import { PlusCircle, Pencil, Trash2, TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react';

const INCOME_CATEGORIES = ['Fee Collection','Admission Fee','Transport','Uniform','Books','Donation','Other'];
const EXPENSE_CATEGORIES = ['Salary','Rent','Electricity','Internet','Stationery','Maintenance','Transport','Utilities','Other'];

export default function Accounts() {
  const [tab, setTab] = useState('income');
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', category: '', amount: '', date: new Date().toISOString().split('T')[0], description: '' });

  const loadIncome = () => accountsAPI.getIncome().then(r => setIncome(r.data));
  const loadExpenses = () => accountsAPI.getExpenses().then(r => setExpenses(r.data));
  const loadSummary = () => accountsAPI.getSummary().then(r => setSummary(r.data));
  const loadTrend = () => accountsAPI.getTrend().then(r => setTrend(r.data));

  useEffect(() => { loadIncome(); loadExpenses(); loadSummary(); loadTrend(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ title: '', category: '', amount: '', date: new Date().toISOString().split('T')[0], description: '' });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditing(item.id);
    setForm({ ...item });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (tab === 'income') {
        if (editing) await accountsAPI.updateIncome(editing, form);
        else await accountsAPI.addIncome(form);
      } else {
        if (editing) await accountsAPI.updateExpense(editing, form);
        else await accountsAPI.addExpense(form);
      }
      toast.success(editing ? 'Updated' : 'Added');
      setShowForm(false);
      loadIncome(); loadExpenses(); loadSummary(); loadTrend();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    if (tab === 'income') await accountsAPI.deleteIncome(id);
    else await accountsAPI.deleteExpense(id);
    toast.success('Deleted');
    loadIncome(); loadExpenses(); loadSummary(); loadTrend();
  };

  const data = tab === 'income' ? income : expenses;
  const categories = tab === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const maxTrendVal = Math.max(...trend.map(t => Math.max(t.income, t.expenses, t.fee_collected)), 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Accounts</h1>
          <p className="text-sm text-gray-500">Income, expenses &amp; financial overview</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}>
          <PlusCircle size={16} /> Add {tab === 'income' ? 'Income' : 'Expense'}
        </button>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Income (This Month)" value={`Rs. ${summary.income?.toLocaleString()}`} icon={TrendingUp} color="green" />
          <StatCard title="Expenses (This Month)" value={`Rs. ${summary.expenses?.toLocaleString()}`} icon={TrendingDown} color="red" />
          <StatCard title="Fee Collected" value={`Rs. ${summary.fee_collected?.toLocaleString()}`} icon={DollarSign} color="blue" />
          <StatCard title="Fee Pending" value={`Rs. ${summary.fee_pending?.toLocaleString()}`} icon={DollarSign} color="yellow" />
          <StatCard title="Net Balance" value={`Rs. ${summary.net_balance?.toLocaleString()}`} icon={BarChart3} color={summary.net_balance >= 0 ? 'green' : 'red'} />
        </div>
      )}

      {/* Simple Trend Chart */}
      {trend.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">6-Month Trend</h3>
          <div className="flex items-end gap-2 h-36">
            {trend.map(t => (
              <div key={t.month} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex gap-0.5 items-end justify-center" style={{ height: '120px' }}>
                  <div className="w-3 bg-emerald-500 rounded-t" style={{ height: `${(t.income / maxTrendVal) * 100}%` }} title={`Income: ${t.income}`}></div>
                  <div className="w-3 bg-rose-400 rounded-t" style={{ height: `${(t.expenses / maxTrendVal) * 100}%` }} title={`Expense: ${t.expenses}`}></div>
                  <div className="w-3 bg-violet-400 rounded-t" style={{ height: `${(t.fee_collected / maxTrendVal) * 100}%` }} title={`Fee: ${t.fee_collected}`}></div>
                </div>
                <span className="text-xs text-gray-400">{t.month.slice(5)}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-emerald-500 rounded inline-block"></span> Income</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-rose-400 rounded inline-block"></span> Expenses</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-violet-400 rounded inline-block"></span> Fee Collected</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {['income', 'expenses'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {t === 'income' ? 'Income' : 'Expenses'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['#', 'Date', 'Title', 'Category', 'Amount', 'Description', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item, i) => (
              <tr key={item.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-gray-400">{i + 1}</td>
                <td className="px-4 py-2">{item.date}</td>
                <td className="px-4 py-2 font-medium">{item.title}</td>
                <td className="px-4 py-2"><span className="badge-blue">{item.category}</span></td>
                <td className="px-4 py-2 font-semibold">Rs. {item.amount?.toLocaleString()}</td>
                <td className="px-4 py-2 text-gray-500 max-w-[200px] truncate">{item.description || '—'}</td>
                <td className="px-4 py-2 flex gap-2">
                  <button onClick={() => openEdit(item)} className="text-yellow-600 hover:text-yellow-800"><Pencil size={15} /></button>
                  <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-800"><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-center py-10 text-gray-400">No {tab} records found.</p>}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <Modal title={editing ? `Edit ${tab}` : `Add ${tab}`} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Title *</label>
              <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="">Select</option>
                  {categories.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Amount *</label>
                <input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
              </div>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={2} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">{editing ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
