import { useEffect, useState } from 'react';
import { resultsAPI, classesAPI } from '../api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { PlusCircle, Printer, Trash2, Search } from 'lucide-react';

const EXAM_TYPES = ['Monthly Test','Mid-Term','Final','Annual','Unit Test'];
const TERMS = ['1st Term','2nd Term','3rd Term','Annual'];

export default function Results() {
  const [results, setResults] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterClass, setFilterClass] = useState('');
  const [filterExam, setFilterExam] = useState('');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [cardStudentId, setCardStudentId] = useState('');
  const [cardData, setCardData] = useState(null);
  const [form, setForm] = useState({ student_id:'', subject:'', class_name:'', exam_type:'Monthly Test', term:'Annual', year: new Date().getFullYear(), marks_obtained:'', total_marks:100, passing_marks:40, remarks:'' });

  const load = () => {
    resultsAPI.getAll({ class_name: filterClass, exam_type: filterExam, year: filterYear })
      .then(r => setResults(r.data)).catch(console.error);
  };

  useEffect(() => { classesAPI.getAll().then(r => setClasses(r.data)); }, []);
  useEffect(() => { load(); }, [filterClass, filterExam, filterYear]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await resultsAPI.create(form);
      toast.success('Result added');
      setShowAdd(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this result?')) return;
    await resultsAPI.delete(id);
    toast.success('Deleted');
    load();
  };

  const loadCard = async () => {
    if (!cardStudentId || !filterExam) { toast.error('Enter Student ID and select Exam Type'); return; }
    try {
      const r = await resultsAPI.getCard(cardStudentId, { exam_type: filterExam, year: filterYear });
      setCardData(r.data);
      setShowCard(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Student not found');
    }
  };

  const printCard = () => {
    if (!cardData) return;
    const { student, results: subResults, totalObtained, totalMarks, percentage, overallGrade } = cardData;
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>Result Card</title>
      <style>
        body{font-family:Arial,sans-serif;padding:30px;max-width:600px;margin:auto}
        h2{color:#1e293b;text-align:center;margin:0}
        .header{text-align:center;margin-bottom:20px}
        .info{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;font-size:13px}
        .info span{color:#555}
        table{width:100%;border-collapse:collapse;font-size:13px}
        th{background:#1e293b;color:white;padding:8px;text-align:left}
        td{padding:7px 8px;border-bottom:1px solid #eee}
        .summary{margin-top:20px;display:flex;justify-content:space-around;background:#f5f5f5;padding:12px;border-radius:8px}
        .summary div{text-align:center}
        .summary .val{font-size:20px;font-weight:bold;color:#059669}
      </style></head><body>
      <div class="header">
        <h2>Brain Coaching Academy</h2>
        <p style="color:#555;margin:4px 0;font-size:12px">Main Kiyani Road Barakahu, Islamabad | braincoachingacademy@gmail.com</p>
        <p style="color:#059669;font-weight:bold;margin:8px 0">Result Card — ${filterExam} ${filterYear}</p>
      </div>
      <div class="info">
        <div><span>Name:</span> <strong>${student.name}</strong></div>
        <div><span>ID:</span> <strong>${student.student_id}</strong></div>
        <div><span>Father:</span> <strong>${student.father_name||'—'}</strong></div>
        <div><span>Class:</span> <strong>${student.class_name||'—'}</strong></div>
      </div>
      <table>
        <tr><th>Subject</th><th>Obtained</th><th>Total</th><th>Grade</th><th>Status</th></tr>
        ${subResults.map(r => `<tr><td>${r.subject}</td><td>${r.marks_obtained}</td><td>${r.total_marks}</td><td>${r.grade}</td><td style="color:${r.marks_obtained>=r.passing_marks?'green':'red'}">${r.marks_obtained>=r.passing_marks?'Pass':'Fail'}</td></tr>`).join('')}
      </table>
      <div class="summary">
        <div><div class="val">${totalObtained}/${totalMarks}</div><div>Total Marks</div></div>
        <div><div class="val">${percentage}%</div><div>Percentage</div></div>
        <div><div class="val">${overallGrade}</div><div>Grade</div></div>
      </div>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  const filtered = results.filter(r =>
    !search || r.student_name?.toLowerCase().includes(search.toLowerCase()) || r.student_id?.includes(search)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Results</h1>
          <p className="text-sm text-gray-500">Manage exam results and generate result cards</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowAdd(true)}>
          <PlusCircle size={16}/> Add Result
        </button>
      </div>

      {/* Result Card Print */}
      <div className="card flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[150px]">
          <label className="label">Student ID for Result Card</label>
          <input className="input" placeholder="e.g. BCA-26-0001" value={cardStudentId} onChange={e => setCardStudentId(e.target.value)} />
        </div>
        <button className="btn-secondary flex items-center gap-2" onClick={loadCard}>
          <Search size={15}/> Load Card
        </button>
        {cardData && (
          <button className="btn-primary flex items-center gap-2" onClick={printCard}>
            <Printer size={15}/> Print Card
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card py-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 flex-1 min-w-[180px]">
          <Search size={16} className="text-gray-400" />
          <input placeholder="Search student..." className="bg-transparent text-sm py-1.5 outline-none w-full"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-full sm:w-40" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-full sm:w-40" value={filterExam} onChange={e => setFilterExam(e.target.value)}>
          <option value="">All Exam Types</option>
          {EXAM_TYPES.map(e => <option key={e}>{e}</option>)}
        </select>
        <input type="number" className="input w-full sm:w-24" value={filterYear} onChange={e => setFilterYear(e.target.value)} />
      </div>

      {/* Table */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Student ID','Name','Class','Subject','Exam','Marks','%','Grade','Status','Delete'].map(h => (
                <th key={h} className="px-3 py-3 text-left font-semibold text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const pct = ((r.marks_obtained / r.total_marks) * 100).toFixed(1);
              const pass = r.marks_obtained >= r.passing_marks;
              return (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono text-xs text-emerald-700">{r.student_id}</td>
                  <td className="px-3 py-2 font-medium">{r.student_name}</td>
                  <td className="px-3 py-2">{r.class_name}</td>
                  <td className="px-3 py-2">{r.subject}</td>
                  <td className="px-3 py-2"><span className="badge-blue">{r.exam_type}</span></td>
                  <td className="px-3 py-2">{r.marks_obtained}/{r.total_marks}</td>
                  <td className="px-3 py-2">{pct}%</td>
                  <td className="px-3 py-2 font-bold">{r.grade}</td>
                  <td className="px-3 py-2"><span className={pass ? 'badge-green':'badge-red'}>{pass ? 'Pass':'Fail'}</span></td>
                  <td className="px-3 py-2"><button onClick={() => handleDelete(r.id)} className="text-red-500 hover:text-red-700"><Trash2 size={15}/></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center py-10 text-gray-400">No results found.</p>}
      </div>

      {/* Result Card Preview */}
      {showCard && cardData && (
        <Modal title="Result Card Preview" onClose={() => setShowCard(false)} size="lg">
          <div className="text-sm space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div><span className="text-gray-500">Name: </span><strong>{cardData.student.name}</strong></div>
              <div><span className="text-gray-500">ID: </span><strong>{cardData.student.student_id}</strong></div>
              <div><span className="text-gray-500">Father: </span><strong>{cardData.student.father_name}</strong></div>
              <div><span className="text-gray-500">Class: </span><strong>{cardData.student.class_name}</strong></div>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="px-3 py-2 text-left">Subject</th>
                  <th className="px-3 py-2">Obtained</th>
                  <th className="px-3 py-2">Total</th>
                  <th className="px-3 py-2">Grade</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {cardData.results.map(r => (
                  <tr key={r.id} className="border-b">
                    <td className="px-3 py-1.5">{r.subject}</td>
                    <td className="px-3 py-1.5 text-center">{r.marks_obtained}</td>
                    <td className="px-3 py-1.5 text-center">{r.total_marks}</td>
                    <td className="px-3 py-1.5 text-center font-bold">{r.grade}</td>
                    <td className="px-3 py-1.5 text-center">
                      <span className={r.marks_obtained >= r.passing_marks ? 'badge-green':'badge-red'}>
                        {r.marks_obtained >= r.passing_marks ? 'Pass':'Fail'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex gap-4 justify-around bg-gray-50 border rounded-lg p-3 text-center">
              <div><p className="text-xs text-gray-500">Total</p><p className="font-bold text-lg">{cardData.totalObtained}/{cardData.totalMarks}</p></div>
              <div><p className="text-xs text-gray-500">Percentage</p><p className="font-bold text-lg">{cardData.percentage}%</p></div>
              <div><p className="text-xs text-gray-500">Grade</p><p className="font-bold text-lg text-emerald-700">{cardData.overallGrade}</p></div>
            </div>
            <div className="flex justify-end">
              <button className="btn-primary flex items-center gap-2" onClick={printCard}><Printer size={15}/> Print</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Result */}
      {showAdd && (
        <Modal title="Add Result" onClose={() => setShowAdd(false)} size="lg">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Student ID *</label>
              <input className="input" value={form.student_id} onChange={e => setForm({...form, student_id: e.target.value})} required placeholder="BCA-26-0001" />
            </div>
            <div>
              <label className="label">Subject *</label>
              <input className="input" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required placeholder="e.g. Mathematics" />
            </div>
            <div>
              <label className="label">Class</label>
              <select className="input" value={form.class_name} onChange={e => setForm({...form, class_name: e.target.value})}>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Exam Type *</label>
              <select className="input" value={form.exam_type} onChange={e => setForm({...form, exam_type: e.target.value})}>
                {EXAM_TYPES.map(e => <option key={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Marks Obtained *</label>
              <input type="number" className="input" value={form.marks_obtained} onChange={e => setForm({...form, marks_obtained: e.target.value})} required />
            </div>
            <div>
              <label className="label">Total Marks</label>
              <input type="number" className="input" value={form.total_marks} onChange={e => setForm({...form, total_marks: e.target.value})} />
            </div>
            <div>
              <label className="label">Passing Marks</label>
              <input type="number" className="input" value={form.passing_marks} onChange={e => setForm({...form, passing_marks: e.target.value})} />
            </div>
            <div>
              <label className="label">Year</label>
              <input type="number" className="input" value={form.year} onChange={e => setForm({...form, year: e.target.value})} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Remarks</label>
              <input className="input" value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-3">
              <button type="button" className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Result</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
