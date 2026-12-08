import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Shield,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAdminOverview, updateDoctorAvailability } from '../services/api';
import { formatDateDDMMYYYY } from '../utils/clinicHelpers';

export default function AdminPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState({
    users: [],
    doctors: [],
    appointments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingDoctorId, setTogglingDoctorId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadOverview() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchAdminOverview(token);
        if (!ignore) {
          setOverview(data);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError(err.message || 'Unable to load clinic administration data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadOverview();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate, reloadTick]);

  const handleToggleDoctor = async (doc) => {
    if (togglingDoctorId) return;
    setTogglingDoctorId(doc._id);
    setFeedback(null);

    try {
      const updated = await updateDoctorAvailability(
        doc._id,
        !doc.isAvailable,
        token,
      );
      setOverview((prev) => ({
        ...prev,
        doctors: prev.doctors.map((item) =>
          item._id === doc._id ? { ...item, ...updated } : item,
        ),
      }));
      setFeedback({
        type: 'success',
        message: `${updated.name} marked as ${updated.isAvailable ? 'Available' : 'Unavailable'}.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        message: err.message || 'Unable to update doctor availability.',
      });
    } finally {
      setTogglingDoctorId(null);
    }
  };

  const kpis = [
    {
      label: 'Registered Accounts',
      value: overview.users.length,
      icon: Users,
      style: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Clinic Specialists',
      value: overview.doctors.length,
      icon: Stethoscope,
      style: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Total Appointments',
      value: overview.appointments.length,
      icon: CalendarCheck,
      style: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Completed Visits',
      value: overview.appointments.filter((a) => a.status === 'completed')
        .length,
      icon: CheckCircle2,
      style: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
            <Shield className="h-3.5 w-3.5" />
            <span>Administrator Portal</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Admin Panel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as {user?.name || user?.email}. Manage doctor rosters,
            clinic bookings, and registered accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadTick((t) => t + 1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Overview</span>
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-indigo-200 bg-indigo-50 text-indigo-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-8 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading clinic administration data...</span>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <>
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {kpis.map(({ label, value, icon: Icon, style }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="text-xl font-bold text-slate-900">{value}</p>
                </div>
              </div>
            ))}
          </section>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-bold text-slate-900">
              Doctor Directory &amp; Availability
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {overview.doctors.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {doc.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {doc.specialization} · ₹{doc.consultationFee}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={togglingDoctorId === doc._id}
                    onClick={() => handleToggleDoctor(doc)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      doc.isAvailable
                        ? 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {togglingDoctorId === doc._id
                      ? 'Updating...'
                      : doc.isAvailable
                        ? 'Available'
                        : 'Unavailable'}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
              <h2 className="text-base font-bold text-slate-900">
                All Clinic Appointments
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Ref</th>
                      <th className="py-2 pr-3 font-semibold">Patient</th>
                      <th className="py-2 pr-3 font-semibold">Doctor</th>
                      <th className="py-2 pr-3 font-semibold">Date / Slot</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.appointments.map((apt) => (
                      <tr key={apt._id}>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-700">
                          {apt.appointmentNo}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-800">
                          {apt.patientId?.name || 'Patient'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700">
                          {apt.doctorId?.name || 'Doctor'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">
                          {formatDateDDMMYYYY(apt.date)} · {apt.timeSlot}
                        </td>
                        <td className="py-2.5 capitalize text-slate-800">
                          {apt.status}
                        </td>
                      </tr>
                    ))}
                    {overview.appointments.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-slate-500"
                        >
                          No appointments recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">
                Registered Users
              </h2>
              <div className="mt-3 space-y-2.5">
                {overview.users.map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {u.name}
                      </p>
                      <p className="truncate text-slate-500">{u.email}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
