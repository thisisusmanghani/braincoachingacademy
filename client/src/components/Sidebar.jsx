import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCheck, DollarSign,
  ClipboardList, Calendar, BookOpen, Settings, GraduationCap, Menu, X
} from 'lucide-react';

const navItems = [
  { path: '/',            icon: LayoutDashboard, label: 'Dashboard'  },
  { path: '/students',    icon: Users,            label: 'Students'   },
  { path: '/staff',       icon: UserCheck,        label: 'Staff'      },
  { path: '/fees',        icon: DollarSign,       label: 'Fees'       },
  { path: '/results',     icon: ClipboardList,    label: 'Results'    },
  { path: '/attendance',  icon: Calendar,         label: 'Attendance' },
  { path: '/accounts',    icon: BookOpen,         label: 'Accounts'   },
  { path: '/classes',     icon: Settings,         label: 'Classes'    },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-slate-900 text-white flex items-center justify-between px-4 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <img src="/logo.jpg" alt="BCA" className="w-8 h-8 rounded-full object-cover" />
          <span className="font-bold text-sm">Brain Coaching Academy</span>
        </div>
        <button onClick={() => setOpen(!open)} className="p-1">
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay */}
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)} />}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 min-h-screen bg-slate-900 text-white flex flex-col shadow-xl
        transform transition-transform duration-200 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt="Brain Coaching Academy" className="w-10 h-10 rounded-full object-cover" />
            <div>
              <p className="font-bold text-base leading-tight">Brain Coaching</p>
              <p className="text-xs text-emerald-400">Academy</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map(({ path, icon: Icon, label }) => {
            const active = pathname === path || (path !== '/' && pathname.startsWith(path));
            return (
              <Link key={path} to={path}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 text-xs text-slate-400 border-t border-slate-700 space-y-1">
          <p>Main Kiyani Road Barakahu</p>
          <p>Islamabad, Pakistan</p>
          <p className="truncate">braincoachingacademy@gmail.com</p>
          <p className="mt-2 opacity-60">&copy; Brain Coaching Academy</p>
        </div>
      </aside>
    </>
  );
}
