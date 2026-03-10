import { useEffect, useState, useRef } from 'react';
import { feesAPI, studentsAPI, classesAPI } from '../api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { Printer, DollarSign, RefreshCw, Search, CheckCircle } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const now = new Date();

export default function Fees() {
  const [tab, setTab] = useState('vouchers'); // vouchers | collect | summary
  const [vouchers, setVouchers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [showCollect, setShowCollect] = useState(false);
  const [genForm, setGenForm] = useState({ student_id: '', month: now.getMonth()+1, year: now.getFullYear() });
  const [bulkForm, setBulkForm] = useState({ class_name: '', month: now.getMonth()+1, year: now.getFullYear() });
  const [collectForm, setCollectForm] = useState({ voucher_no: '', amount_paid: '', received_by: '', remarks: '' });
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const printRef = useRef();

  const loadVouchers = () => {
    feesAPI.getVouchers({ month: filterMonth, year: filterYear, class_name: filterClass, status: filterStatus })
      .then(r => setVouchers(r.data)).catch(console.error);
  };

  const loadSummary = () => {
    feesAPI.getSummary({ month: filterMonth, year: filterYear })
      .then(r => setSummary(r.data)).catch(console.error);
  };

  useEffect(() => { classesAPI.getAll().then(r => setClasses(r.data)); }, []);
  useEffect(() => { loadVouchers(); loadSummary(); }, [filterMonth, filterYear, filterClass, filterStatus]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      const r = await feesAPI.generateVoucher(genForm);
      toast.success(`Voucher generated: ${r.data.voucher_no}`);
      setShowGenerate(false);
      loadVouchers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const handleBulk = async (e) => {
    e.preventDefault();
    try {
      const r = await feesAPI.generateBulk(bulkForm);
      toast.success(`Created: ${r.data.created}, Skipped: ${r.data.skipped}`);
      setShowBulk(false);
      loadVouchers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const openCollect = (v) => {
    setSelectedVoucher(v);
    setCollectForm({ voucher_no: v.voucher_no, amount_paid: v.amount, received_by: '', remarks: '' });
    setShowCollect(true);
  };

  const handleCollect = async (e) => {
    e.preventDefault();
    try {
      await feesAPI.collectFee(collectForm);
      toast.success('Fee collected!');
      setShowCollect(false);
      loadVouchers();
      loadSummary();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const printVoucher = (v) => {
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>Fee Voucher</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; max-width: 500px; margin: auto; }
        h2 { color: #1e293b; text-align: center; }
        .row { display: flex; justify-content: space-between; margin: 8px 0; border-bottom: 1px dotted #ccc; padding-bottom: 4px; }
        .label { color: #555; font-size: 13px; }
        .val { font-weight: bold; font-size: 13px; }
        .total { font-size: 18px; color: #059669; margin-top: 16px; text-align: center; }
        .footer { text-align: center; margin-top: 24px; font-size: 11px; color: #888; }
      </style></head><body>
      <h2>Brain Coaching Academy</h2>
      <p style="text-align:center;color:#555;margin-top:-10px">Main Kiyani Road Barakahu, Islamabad</p>
      <p style="text-align:center;color:#555;font-size:11px">Email: braincoachingacademy@gmail.com</p>
      <hr style="margin:12px 0;border-color:#eee">
      <p style="text-align:center;color:#059669;font-weight:bold;margin-bottom:12px">Fee Voucher</p>
      <div class="row"><span class="label">Voucher No</span><span class="val">${v.voucher_no}</span></div>
      <div class="row"><span class="label">Student ID</span><span class="val">${v.student_id}</span></div>
      <div class="row"><span class="label">Student Name</span><span class="val">${v.student_name}</span></div>
      <div class="row"><span class="label">Class</span><span class="val">${v.class_name || '—'}</span></div>
      <div class="row"><span class="label">Month / Year</span><span class="val">${MONTHS[v.month-1]} ${v.year}</span></div>
      <div class="row"><span class="label">Due Date</span><span class="val">${v.due_date}</span></div>
      <div class="row"><span class="label">Status</span><span class="val" style="color:${v.status==='paid'?'green':'red'}">${v.status.toUpperCase()}</span></div>
      <div class="total">Amount Due: Rs. ${v.amount?.toLocaleString()}</div>
      <div class="footer">Please pay by due date &mdash; Thank you!</div>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fee Management</h1>
          <p className="text-sm text-gray-500">Vouchers, collections &amp; monthly summary</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary flex items-center gap-2 text-sm" onClick={() => setShowBulk(true)}>
            <RefreshCw size={15}/> Bulk Generate
          </button>
          <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setShowGenerate(true)}>
            <DollarSign size={15}/> Generate Voucher
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Billed', val: summary.total,     color: 'bg-slate-50 text-slate-700 border-slate-200' },
            { label: 'Collected',    val: summary.collected, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
            { label: 'Pending',      val: summary.fee_pending || summary.pending, color: 'bg-amber-50 text-amber-700 border-amber-100' },
            { label: 'Vouchers',     val: summary.voucher_count, color: 'bg-violet-50 text-violet-700 border-violet-100', noRs: true },
          ].map(s => (
            <div key={s.label} className={`card border ${s.color} text-center`}>
              <p className="text-xs opacity-70 mb-1">{s.label}</p>
              <p className="text-xl font-bold">{s.noRs ? s.val : `Rs. ${(s.val||0).toLocaleString()}`}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card py-4 flex flex-wrap gap-3">
        <select className="input w-full sm:w-36" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
          {MONTHS.map((m, i) => <option key={m} value={i+1}>{m}</option>)}
        </select>
        <input type="number" className="input w-full sm:w-24" value={filterYear} onChange={e => setFilterYear(e.target.value)} />
        <select className="input w-full sm:w-40" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-full sm:w-32" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>

      {/* Vouchers Table */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Voucher No','Student ID','Name','Class','Month','Amount','Due Date','Status','Actions'].map(h => (
                <th key={h} className="px-3 py-3 text-left font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vouchers.map(v => (
              <tr key={v.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs text-slate-600">{v.voucher_no}</td>
                <td className="px-3 py-2 text-emerald-700 font-mono text-xs">{v.student_id}</td>
                <td className="px-3 py-2 font-medium">{v.student_name}</td>
                <td className="px-3 py-2">{v.class_name}</td>
                <td className="px-3 py-2">{MONTHS[v.month-1]} {v.year}</td>
                <td className="px-3 py-2 font-semibold">Rs. {v.amount?.toLocaleString()}</td>
                <td className="px-3 py-2">{v.due_date}</td>
                <td className="px-3 py-2">
                  <span className={v.status === 'paid' ? 'badge-green' : 'badge-red'}>{v.status}</span>
                </td>
                <td className="px-3 py-2 flex gap-2">
                  <button onClick={() => printVoucher(v)} className="text-slate-600 hover:text-slate-800" title="Print"><Printer size={15}/></button>
                  {v.status === 'unpaid' && (
                    <button onClick={() => openCollect(v)} className="text-green-600 hover:text-green-800" title="Collect"><CheckCircle size={15}/></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vouchers.length === 0 && <p className="text-center py-10 text-gray-400">No vouchers found.</p>}
      </div>

      {/* Generate Single Voucher */}
      {showGenerate && (
        <Modal title="Generate Fee Voucher" onClose={() => setShowGenerate(false)}>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="label">Student ID *</label>
              <input className="input" value={genForm.student_id} onChange={e => setGenForm({...genForm, student_id: e.target.value})} required placeholder="e.g. BCA-26-0001" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Month</label>
                <select className="input" value={genForm.month} onChange={e => setGenForm({...genForm, month: parseInt(e.target.value)})}>
                  {MONTHS.map((m, i) => <option key={m} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Year</label>
                <input type="number" className="input" value={genForm.year} onChange={e => setGenForm({...genForm, year: parseInt(e.target.value)})} />
              </div>
            </div>
            <div>
              <label className="label">Amount (leave blank to use student's fee)</label>
              <input type="number" className="input" value={genForm.amount||''} onChange={e => setGenForm({...genForm, amount: e.target.value})} />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-secondary" onClick={() => setShowGenerate(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Generate</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Bulk Generate */}
      {showBulk && (
        <Modal title="Bulk Generate Vouchers" onClose={() => setShowBulk(false)}>
          <form onSubmit={handleBulk} className="space-y-4">
            <div>
              <label className="label">Class (leave blank for all)</label>
              <select className="input" value={bulkForm.class_name} onChange={e => setBulkForm({...bulkForm, class_name: e.target.value})}>
                <option value="">All Active Students</option>
                {classes.map(c => <option key={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Month</label>
                <select className="input" value={bulkForm.month} onChange={e => setBulkForm({...bulkForm, month: parseInt(e.target.value)})}>
                  {MONTHS.map((m, i) => <option key={m} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Year</label>
                <input type="number" className="input" value={bulkForm.year} onChange={e => setBulkForm({...bulkForm, year: parseInt(e.target.value)})} />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-secondary" onClick={() => setShowBulk(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Generate All</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Collect Fee */}
      {showCollect && selectedVoucher && (
        <Modal title="Collect Fee" onClose={() => setShowCollect(false)}>
          <form onSubmit={handleCollect} className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Student</span><strong>{selectedVoucher.student_name}</strong></div>
              <div className="flex justify-between mt-1"><span className="text-gray-500">Voucher</span><strong>{selectedVoucher.voucher_no}</strong></div>
              <div className="flex justify-between mt-1"><span className="text-gray-500">Month</span><strong>{MONTHS[selectedVoucher.month-1]} {selectedVoucher.year}</strong></div>
              <div className="flex justify-between mt-1"><span className="text-gray-500">Amount Due</span><strong className="text-emerald-700">Rs. {selectedVoucher.amount?.toLocaleString()}</strong></div>
            </div>
            <div>
              <label className="label">Amount Paid *</label>
              <input type="number" className="input" value={collectForm.amount_paid} onChange={e => setCollectForm({...collectForm, amount_paid: e.target.value})} required />
            </div>
            <div>
              <label className="label">Received By</label>
              <input className="input" value={collectForm.received_by} onChange={e => setCollectForm({...collectForm, received_by: e.target.value})} />
            </div>
            <div>
              <label className="label">Remarks</label>
              <input className="input" value={collectForm.remarks} onChange={e => setCollectForm({...collectForm, remarks: e.target.value})} />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-secondary" onClick={() => setShowCollect(false)}>Cancel</button>
              <button type="submit" className="btn-success">Confirm Payment</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
