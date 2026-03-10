import { useEffect, useState } from 'react';
import { dashboardAPI } from '../api';
import StatCard from '../components/StatCard';
import { Users, UserCheck, DollarSign, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get()
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading...</div>;
  if (!data) return <div className="text-red-500 p-6">Failed to load dashboard. Make sure the server is running.</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Brain Coaching Academy — Overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={data.total_students} subtitle="Active enrollments" icon={Users} color="blue" />
        <StatCard title="Total Staff" value={data.total_staff} subtitle="Active members" icon={UserCheck} color="purple" />
        <StatCard title="Fee Collected" value={`Rs. ${data.fee_collected_this_month?.toLocaleString()}`} subtitle="This month" icon={DollarSign} color="green" />
        <StatCard title="Fee Pending" value={`Rs. ${data.fee_pending_this_month?.toLocaleString()}`} subtitle="This month" icon={AlertCircle} color="yellow" />
        <StatCard title="Present Today" value={data.today_present} subtitle="Students" icon={CheckCircle} color="green" />
        <StatCard title="Absent Today" value={data.today_absent} subtitle="Students" icon={XCircle} color="red" />
      </div>

      {/* Students by Class */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Students by Class</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {data.students_by_class?.map(c => (
            <div key={c.class_name} className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-center">
              <p className="text-sm font-semibold text-slate-700">{c.class_name || 'Unassigned'}</p>
              <p className="text-xl font-bold text-emerald-700">{c.count}</p>
              <p className="text-xs text-slate-400">students</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
