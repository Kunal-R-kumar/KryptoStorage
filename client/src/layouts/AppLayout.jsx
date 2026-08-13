import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CloudUpload, FolderDown, Github, HardDrive, LogOut, Mail, Moon, Phone, Send, Settings, Shield, Sun, User, Gauge, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const nav = [
  ['Dashboard', '/app', Gauge],
  ['My uploads', '/app/uploads', HardDrive],
  ['Upload', '/app/upload', CloudUpload],
  ['Shared with me', '/app/received', FolderDown],
  ['Shared by me', '/app/sent', Send],
  ['Profile', '/app/profile', User],
  ['Settings', '/app/settings', Settings]
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  function toggleDark() {
    document.documentElement.classList.toggle('dark');
    setDark(document.documentElement.classList.contains('dark'));
  }

  async function doLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#ccfbf1,transparent_32%),linear-gradient(135deg,#f8fafc,#eef2ff_48%,#ecfeff)] text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,#134e4a,transparent_30%),linear-gradient(135deg,#020617,#111827_55%,#042f2e)] dark:text-white">
      <header className="sticky top-0 z-30 border-b border-white/30 bg-white/70 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/app" className="flex items-center gap-2 font-bold"><Shield className="h-6 w-6 text-teal-600" />Kryptostorage</Link>
          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Button size="sm" variant="ghost" onClick={() => setContactOpen((open) => !open)} title="Contact developer">
                <Mail className="h-4 w-4" />
                Contact
              </Button>
              {contactOpen && (
                <div className="absolute right-0 mt-2 grid w-72 gap-2 rounded-md border border-slate-200 bg-white p-3 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <p className="font-semibold dark:text-white">Contact developer</p>
                  <a className="flex min-w-0 items-center gap-2 text-teal-700 dark:text-teal-300" href="tel:+918708719044"><Phone className="h-4 w-4 shrink-0" />+91 8708719044</a>
                  <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="mailto:kkumar021104@gmail.com" title="kkumar021104@gmail.com"><Mail className="h-4 w-4 shrink-0" />kkumar021104@gmail.com</a>
                  <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="https://github.com/kunal-r-kumar" target="_blank" rel="noreferrer" title="https://github.com/kunal-r-kumar"><Github className="h-4 w-4 shrink-0" />github.com/kunal-r-kumar</a>
                </div>
              )}
            </div>
            <Button size="icon" variant="ghost" onClick={toggleDark} title="Toggle theme">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
            <Button size="icon" variant="ghost" onClick={doLogout} title="Logout"><LogOut className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => setMenuOpen(true)} className="lg:hidden" title="Open menu"><Menu className="h-5 w-5" /></Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[240px_1fr]">
        <aside className="glass hidden h-fit rounded-lg p-3 lg:block">
          <div className="mb-3 rounded-md bg-teal-50 p-3 text-sm dark:bg-teal-950/50">
            <div className="mb-2 flex justify-center"><Avatar src={user?.profileImage} name={user?.fullName} size="lg" /></div>
            <p className="font-semibold">{user?.fullName}</p>
            <p className="truncate text-slate-600 dark:text-slate-300">{user?.email}</p>
          </div>
          <nav className="grid gap-1">
            {nav.map(([label, to, Icon]) => (
              <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-teal-600 text-white' : 'hover:bg-white/70 dark:hover:bg-slate-800'}`}>
                <Icon className="h-4 w-4" />{label}
              </NavLink>
            ))}
            {user?.role === 'admin' && <NavLink to="/app/admin" className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-teal-600 text-white' : 'hover:bg-white/70 dark:hover:bg-slate-800'}`}><Shield className="h-4 w-4" />Admin</NavLink>}
          </nav>
        </aside>

        {menuOpen && (
          <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => setMenuOpen(false)} />
        )}

        <aside className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col gap-4 border-l border-white/20 bg-white/95 p-4 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-950/95 lg:hidden ${menuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <span className="font-bold">Menu</span>
            <Button size="icon" variant="ghost" onClick={() => setMenuOpen(false)} title="Close menu"><X className="h-5 w-5" /></Button>
          </div>
          <div className="overflow-y-auto">
            <div className="mb-3 rounded-md bg-teal-50 p-3 text-sm dark:bg-teal-950/50">
              <div className="mb-2 flex justify-center"><Avatar src={user?.profileImage} name={user?.fullName} size="lg" /></div>
              <p className="font-semibold">{user?.fullName}</p>
              <p className="truncate text-slate-600 dark:text-slate-300">{user?.email}</p>
            </div>
            <nav className="grid gap-1">
              {nav.map(([label, to, Icon]) => (
                <NavLink key={to} to={to} end={to === '/app'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-teal-600 text-white' : 'hover:bg-white/70 dark:hover:bg-slate-800'}`}>
                  <Icon className="h-4 w-4" />{label}
                </NavLink>
              ))}
              {user?.role === 'admin' && <NavLink to="/app/admin" onClick={() => setMenuOpen(false)} className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-teal-600 text-white' : 'hover:bg-white/70 dark:hover:bg-slate-800'}`}><Shield className="h-4 w-4" />Admin</NavLink>}
            </nav>
            <div className="mt-4 grid gap-2 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-700">
              <p className="font-semibold dark:text-white">Contact developer</p>
              <a className="flex min-w-0 items-center gap-2 text-teal-700 dark:text-teal-300" href="tel:+918708719044"><Phone className="h-4 w-4 shrink-0" />+91 8708719044</a>
              <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="mailto:kkumar021104@gmail.com" title="kkumar021104@gmail.com"><Mail className="h-4 w-4 shrink-0" />kkumar021104@gmail.com</a>
              <a className="flex min-w-0 items-center gap-2 truncate text-teal-700 dark:text-teal-300" href="https://github.com/kunal-r-kumar" target="_blank" rel="noreferrer" title="https://github.com/kunal-r-kumar"><Github className="h-4 w-4 shrink-0" />github.com/kunal-r-kumar</a>
            </div>
          </div>
        </aside>

        <main className="min-w-0"><Outlet /></main>
      </div>
    </div>
  );
}
