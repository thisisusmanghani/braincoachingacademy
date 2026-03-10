import { useEffect, useState } from 'react';
import { attendanceAPI, studentsAPI, staffAPI, classesAPI } from '../api';
import toast from 'react-hot-toast';
import { Calendar, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function Attendance() {
  const [tab, setTab] = useState('students');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [classes, setClasses] = useState([]);
  const [filterClass, setFilterClass] = useState('');

  // Student attendance
  const [students, setStudents] = useState([]);
  const [studentRecords, setStudentRecords] = useState({});
  const [existingStudentAtt, setExistingStudentAtt] = useState([]);

  // Staff attendance
  const [staffList, setStaffList] = useState([]);
  const [staffRecords, setStaffRecords] = useState({});
  const [existingStaffAtt, setExistingStaffAtt] = useState([]);

  useEffect(() => {
    classesAPI.getAll().then(r => setClasses(r.data));
    staffAPI.getAll({ status: 'active' }).then(r => setStaffList(r.data));
  }, []);

  // Load students when class filter changes
  useEffect(() => {
    if (tab === 'students') {
      studentsAPI.getAll({ class_name: filterClass, status: 'active' })
        .then(r => setStudents(r.data));
    }
  }, [filterClass, tab]);

  // Load existing attendance for date
  useEffect(() => {
    if (tab === 'students') {
      attendanceAPI.getStudents({ date, class_name: filterClass })
        .then(r => {
          setExistingStudentAtt(r.data);
          const map = {};
          r.data.forEach(a => { map[a.student_id] = a.status; });
          setStudentRecords(map);
        });
    } else {
      attendanceAPI.getStaff({ date })
        .then(r => {
          setExistingStaffAtt(r.data);
          const map = {};
          r.data.forEach(a => { map[a.staff_id] = a.status; });
          setStaffRecords(map);
        });
    }
  }, [date, tab, filterClass]);

  const toggleStudent = (id, status) => {
    setStudentRecords(prev => ({ ...prev, [id]: status }));
  };

  const toggleStaff = (id, status) => {
    setStaffRecords(prev => ({ ...prev, [id]: status }));
  };

  const saveStudentAttendance = async () => {
    const records = students.map(s => ({
      student_id: s.student_id,
      status: studentRecords[s.student_id] || 'present'
    }));
    try {
      await attendanceAPI.markStudents({ records, date });
      toast.success(`Attendance saved for ${records.length} students`);
    } catch {
      toast.error('Error saving attendance');
    }
  };

  const saveStaffAttendance = async () => {
    const records = staffList.map(s => ({
      staff_id: s.staff_id,
      status: staffRecords[s.staff_id] || 'present'
    }));
    try {
      await attendanceAPI.markStaff({ records, date });
      toast.success(`Attendance saved for ${records.length} staff`);
    } catch {
      toast.error('Error saving attendance');
    }
  };

  const markAllStudents = (status) => {
    const map = {};
    students.forEach(s => { map[s.student_id] = status; });
    setStudentRecords(map);
  };

  const statusColors = {
    present: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    absent: 'bg-rose-100 text-rose-700 border-rose-300',
    leave: 'bg-amber-100 text-amber-700 border-amber-300',
  };

  const presentCount = tab === 'students'
    ? students.filter(s => (studentRecords[s.student_id] || 'present') === 'present').length
    : staffList.filter(s => (staffRecords[s.staff_id] || 'present') === 'present').length;
  const totalCount = tab === 'students' ? students.length : staffList.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
          <p className="text-sm text-gray-500">Mark daily attendance for students &amp; staff</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {['students', 'staff'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {t === 'students' ? 'Student Attendance' : 'Staff Attendance'}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="card py-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="label">Date</label>
          <input type="date" className="input w-full sm:w-44" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        {tab === 'students' && (
          <div>
            <label className="label">Class</label>
            <select className="input w-full sm:w-40" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="badge-green text-xs">{presentCount} Present</span>
          <span className="badge-red text-xs">{totalCount - presentCount} Absent/Leave</span>
        </div>
        {tab === 'students' && students.length > 0 && (
          <div className="flex gap-2 ml-auto">
            <button className="btn-success text-xs px-3 py-1.5" onClick={() => markAllStudents('present')}>All Present</button>
            <button className="btn-danger text-xs px-3 py-1.5" onClick={() => markAllStudents('absent')}>All Absent</button>
          </div>
        )}
      </div>

      {/* Student Attendance */}
      {tab === 'students' && (
        <>
          <div className="card p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['#', 'Student ID', 'Name', 'Class', 'Present', 'Absent', 'Leave'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => {
                  const cur = studentRecords[s.student_id] || 'present';
                  return (
                    <tr key={s.student_id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2 font-mono text-xs text-emerald-700">{s.student_id}</td>
                      <td className="px-4 py-2 font-medium">{s.name}</td>
                      <td className="px-4 py-2">{s.class_name}</td>
                      {['present', 'absent', 'leave'].map(status => (
                        <td key={status} className="px-4 py-2">
                          <button
                            onClick={() => toggleStudent(s.student_id, status)}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${cur === status ? statusColors[status] : 'bg-gray-50 text-gray-300 border-gray-200'}`}
                          >
                            {status === 'present' && <CheckCircle size={16} />}
                            {status === 'absent' && <XCircle size={16} />}
                            {status === 'leave' && <Clock size={16} />}
                          </button>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {students.length === 0 && <p className="text-center py-10 text-gray-400">No students found. Select a class.</p>}
          </div>
          {students.length > 0 && (
            <div className="flex justify-end">
              <button className="btn-primary" onClick={saveStudentAttendance}>Save Attendance</button>
            </div>
          )}
        </>
      )}

      {/* Staff Attendance */}
      {tab === 'staff' && (
        <>
          <div className="card p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['#', 'Staff ID', 'Name', 'Role', 'Present', 'Absent', 'Leave'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staffList.map((s, i) => {
                  const cur = staffRecords[s.staff_id] || 'present';
                  return (
                    <tr key={s.staff_id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400">{i + 1}</td>
                      <td className="px-4 py-2 font-mono text-xs text-emerald-700">{s.staff_id}</td>
                      <td className="px-4 py-2 font-medium">{s.name}</td>
                      <td className="px-4 py-2"><span className="badge-blue">{s.role}</span></td>
                      {['present', 'absent', 'leave'].map(status => (
                        <td key={status} className="px-4 py-2">
                          <button
                            onClick={() => toggleStaff(s.staff_id, status)}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${cur === status ? statusColors[status] : 'bg-gray-50 text-gray-300 border-gray-200'}`}
                          >
                            {status === 'present' && <CheckCircle size={16} />}
                            {status === 'absent' && <XCircle size={16} />}
                            {status === 'leave' && <Clock size={16} />}
                          </button>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {staffList.length === 0 && <p className="text-center py-10 text-gray-400">No staff found.</p>}
          </div>
          {staffList.length > 0 && (
            <div className="flex justify-end">
              <button className="btn-primary" onClick={saveStaffAttendance}>Save Attendance</button>
            </div>
          )}
        </>
      )}

      {/* Info box about biometric */}
      <div className="card bg-emerald-50 border-emerald-100">
        <div className="flex gap-3 items-start">
          <Calendar size={20} className="text-emerald-600 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-emerald-800">Biometric Device Integration</p>
            <p className="text-xs text-emerald-700 mt-1">
              This system supports biometric attendance sync. Connect your ZKTeco or similar device via the
              <code className="bg-emerald-100 px-1 rounded ml-1">POST /api/attendance/biometric</code> endpoint.
              Staff check-in/check-out times will be automatically recorded.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
