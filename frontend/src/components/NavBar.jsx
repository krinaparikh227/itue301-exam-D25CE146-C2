import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  ClipboardList,
  LogIn,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_NAV_ITEMS = {
  guest: [
    { to: '/', label: 'Home / Login', icon: LogIn },
    { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
    { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
    { to: '/doctor', label: 'Doctor Panel', icon: Stethoscope },
  ],
  patient: [
    { to: '/', label: 'Home / Login', icon: LogIn },
    { to: '/book', label: 'Book Appointment', icon: CalendarPlus },
    { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
  ],
  doctor: [
    { to: '/', label: 'Home / Login', icon: LogIn },
    { to: '/doctor', label: 'Doctor Panel', icon: Stethoscope },
  ],
  admin: [
    { to: '/', label: 'Home / Login', icon: LogIn },
    { to: '/admin', label: 'Admin Panel', icon: Shield },
  ],
};

const ROLE_BADGE_CLASSES = {
  patient: 'bg-sky-100 text-sky-800',
  doctor: 'bg-teal-100 text-teal-800',
  admin: 'bg-indigo-100 text-indigo-800',
};

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const displayName = user?.name || user?.email || 'Clinic User';
  const navItems = token
    ? ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS.patient
    : ROLE_NAV_ITEMS.guest;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex shrink-0 items-center gap-2.5 focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              MediSlot
            </span>
            <span className="block text-[11px] font-medium tracking-wide text-teal-700 uppercase">
              Clinic Portal
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map(({ to, label, icon: Icon }) => {
            const isActive = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'border border-sky-200 bg-sky-50 text-sky-700 shadow-2xs'
                    : 'border border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {token ? (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                {role === 'doctor' ? (
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                ) : role === 'admin' ? (
                  <Shield className="h-4 w-4 text-indigo-600" />
                ) : (
                  <UserRound className="h-4 w-4 text-sky-600" />
                )}
                <span className="max-w-[140px] truncate text-xs font-semibold text-slate-800">
                  {displayName}
                </span>
                {role && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      ROLE_BADGE_CLASSES[role] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {role}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-700"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map(({ to, label, icon: Icon }) => {
              const isActive = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-sky-50 text-sky-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {token ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <UserRound className="h-4 w-4 shrink-0 text-sky-600" />
                  <span className="truncate text-xs font-semibold text-slate-800">
                    {displayName}
                  </span>
                  {role && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        ROLE_BADGE_CLASSES[role] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {role}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In to Portal</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
