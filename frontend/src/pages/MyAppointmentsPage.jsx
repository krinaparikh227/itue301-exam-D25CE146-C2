import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CalendarCheck,
  CalendarPlus,
  CalendarX2,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Stethoscope,
  X,
} from 'lucide-react';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { cancelAppointment, fetchMyAppointments } from '../services/api';
import { APPOINTMENT_STATUSES } from '../utils/clinicHelpers';

const STATUS_FILTER_OPTIONS = ['All', ...APPOINTMENT_STATUSES];

const VISIT_TYPE_FILTER_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const [pendingCancelTarget, setPendingCancelTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const list = await fetchMyAppointments(token);
        if (!ignore) {
          setAppointments(list);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate, reloadTick]);

  const handleCancelRequest = (appointmentNo) => {
    if (cancellingId) return;
    const match = appointments.find(
      (item) => item.appointmentNo === appointmentNo,
    );
    if (!match) return;
    setActionFeedback(null);
    setPendingCancelTarget(match);
  };

  const handleConfirmCancel = async () => {
    if (!pendingCancelTarget || cancellingId) return;

    const targetId = pendingCancelTarget._id || pendingCancelTarget.id;
    const targetNo = pendingCancelTarget.appointmentNo;
    if (!targetId) {
      setPendingCancelTarget(null);
      setActionFeedback({
        type: 'error',
        message: 'Unable to cancel appointment: missing appointment identifier.',
      });
      return;
    }

    setCancellingId(targetId);
    setActionFeedback(null);

    try {
      const updatedAppointment = await cancelAppointment(targetId, token);

      setAppointments((prev) =>
        prev.map((item) => {
          const itemId = item._id || item.id;
          if (itemId !== targetId && item.appointmentNo !== targetNo) {
            return item;
          }
          return {
            ...item,
            ...updatedAppointment,
            doctorId:
              typeof updatedAppointment?.doctorId === 'object' &&
              updatedAppointment.doctorId !== null
                ? updatedAppointment.doctorId
                : item.doctorId,
          };
        }),
      );

      setActionFeedback({
        type: 'success',
        message: `Appointment ${targetNo} has been cancelled.`,
      });
      setPendingCancelTarget(null);
    } catch (err) {
      if (err.status === 401) {
        setPendingCancelTarget(null);
        logout();
        navigate('/', { replace: true });
        return;
      }

      const message =
        err.status === 403
          ? err.message || 'You are not authorized to cancel this appointment.'
          : err.status === 400
            ? err.message || 'Only booked appointments can be cancelled.'
            : err.message || 'Failed to cancel appointment. Please try again.';

      setActionFeedback({ type: 'error', message });
      setPendingCancelTarget(null);
    } finally {
      setCancellingId(null);
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter),
  );

  const hasActiveFilters =
    statusFilter !== 'All' || visitTypeFilter !== 'All';

  const summaryStats = [
    {
      label: 'Total Visits',
      value: appointments.length,
      icon: CalendarCheck,
      accent: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'Upcoming Booked',
      value: appointments.filter((a) => a.status === 'booked').length,
      icon: Clock,
      accent: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Active / In Visit',
      value: appointments.filter(
        (a) => a.status === 'checked-in' || a.status === 'in-consultation',
      ).length,
      icon: Stethoscope,
      accent: 'text-teal-600 bg-teal-50',
    },
    {
      label: 'Completed',
      value: appointments.filter((a) => a.status === 'completed').length,
      icon: CheckCircle2,
      accent: 'text-emerald-600 bg-emerald-50',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track upcoming consultations, live visit statuses, and booking
            history.
          </p>
        </div>

        <Link
          to="/book"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-700"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Book Appointment</span>
        </Link>
      </div>

      <section
        aria-label="Appointment summary"
        className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
      >
        {summaryStats.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accent}`}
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

      <section
        aria-label="Filter appointments"
        className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Filter className="h-4 w-4 text-sky-600" />
          <span>Filter Appointments</span>
          {!loading && !error && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {filteredAppointments.length} of {appointments.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-status"
              className="text-xs font-medium text-slate-600"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 capitalize focus:border-sky-500 focus:ring-2 focus:ring-sky-100 focus:outline-none"
            >
              {STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-visit-type"
              className="text-xs font-medium text-slate-600"
            >
              Visit Type
            </label>
            <select
              id="filter-visit-type"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 capitalize focus:border-sky-500 focus:ring-2 focus:ring-sky-100 focus:outline-none"
            >
              {VISIT_TYPE_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {actionFeedback && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            actionFeedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-teal-200 bg-teal-50 text-teal-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionFeedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            )}
            <span>{actionFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="cursor-pointer font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <section aria-label="Appointments list" className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
            <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Loading your appointments...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Fetching your latest consultation schedule from MediSlot.
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
          >
            <AlertTriangle className="h-7 w-7 text-red-600" />
            <p className="mt-3 text-sm font-semibold text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setReloadTick((tick) => tick + 1)}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : appointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <CalendarX2 className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No appointments scheduled yet
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Once you book an in-person or video consultation, your appointment
              details and visit status will appear here.
            </p>
            <Link
              to="/book"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Book Your First Visit</span>
            </Link>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Filter className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching appointments found
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              No appointments match the selected status and visit type filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredAppointments.map((apt) => (
              <AppointmentCard
                key={apt._id || apt.appointmentNo}
                appointmentNo={apt.appointmentNo}
                doctorName={apt.doctorId?.name || apt.doctorName || 'Doctor'}
                date={apt.date}
                timeSlot={apt.timeSlot}
                visitType={apt.visitType}
                status={apt.status}
                fee={apt.fee}
                onCancel={handleCancelRequest}
              />
            ))}
          </div>
        )}
      </section>

      {pendingCancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-2xs"
        >
          <div className="animate-fade-up w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="cancel-dialog-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Cancel Appointment?
                  </h2>
                  <p className="text-xs text-slate-500">
                    Appointment #{pendingCancelTarget.appointmentNo}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={() => setPendingCancelTarget(null)}
                aria-label="Close confirmation dialog"
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              Are you sure you want to cancel your{' '}
              <span className="font-semibold text-slate-800">
                {pendingCancelTarget.timeSlot}
              </span>{' '}
              consultation with{' '}
              <span className="font-semibold text-slate-800">
                {pendingCancelTarget.doctorId?.name ||
                  pendingCancelTarget.doctorName ||
                  'your doctor'}
              </span>
              ? This slot will be released for other patients.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={() => setPendingCancelTarget(null)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={Boolean(cancellingId)}
                onClick={handleConfirmCancel}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400"
              >
                {cancellingId ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancel</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
