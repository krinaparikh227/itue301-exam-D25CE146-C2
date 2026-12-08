import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Hash,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchDoctorAppointments,
  updateAppointmentStatus,
  updateDoctorAvailability,
} from '../services/api';
import { formatDateDDMMYYYY } from '../utils/clinicHelpers';

const STATUS_BADGE_MAP = {
  booked: 'border-blue-200 bg-blue-50 text-blue-700',
  'checked-in': 'border-teal-200 bg-teal-50 text-teal-700',
  'in-consultation': 'border-orange-200 bg-orange-50 text-orange-700',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  cancelled: 'border-slate-200 bg-slate-100 text-slate-600',
};

const NEXT_ACTION_MAP = {
  booked: { nextStatus: 'checked-in', label: 'Check In Patient' },
  'checked-in': {
    nextStatus: 'in-consultation',
    label: 'Start Consultation',
  },
  'in-consultation': { nextStatus: 'completed', label: 'Mark Completed' },
};

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadQueue() {
      setLoading(true);
      setError('');
      try {
        const result = await fetchDoctorAppointments(token);
        if (!ignore) {
          setDoctorProfile(result.doctor);
          setAppointments(result.appointments);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError(err.message || 'Unable to load doctor queue.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadQueue();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate, reloadTick]);

  const handleToggleAvailability = async () => {
    if (!doctorProfile || togglingAvailability) return;
    setTogglingAvailability(true);
    setFeedback(null);

    try {
      const updated = await updateDoctorAvailability(
        doctorProfile._id,
        !doctorProfile.isAvailable,
        token,
      );
      setDoctorProfile(updated);
      setFeedback({
        type: 'success',
        message: `Availability set to ${updated.isAvailable ? 'Available' : 'Unavailable'} (public doctor cache invalidated).`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update availability.',
      });
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleAdvanceStatus = async (appointmentId, nextStatus) => {
    if (updatingId) return;
    setUpdatingId(appointmentId);
    setFeedback(null);

    try {
      const updated = await updateAppointmentStatus(
        appointmentId,
        nextStatus,
        token,
      );
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === appointmentId
            ? { ...item, status: updated.status }
            : item,
        ),
      );
      setFeedback({
        type: 'success',
        message: `Appointment ${updated.appointmentNo} moved to '${updated.status}'.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update appointment status.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = [
    {
      label: 'Assigned Visits',
      value: appointments.length,
      icon: ClipboardCheck,
      style: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Waiting (Booked)',
      value: appointments.filter((a) => a.status === 'booked').length,
      icon: Clock,
      style: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Active In Clinic',
      value: appointments.filter(
        (a) => a.status === 'checked-in' || a.status === 'in-consultation',
      ).length,
      icon: Activity,
      style: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Completed',
      value: appointments.filter((a) => a.status === 'completed').length,
      icon: CheckCircle2,
      style: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Doctor Access Verified</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Doctor Panel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, {doctorProfile?.name || user?.name || 'Doctor'}
            {doctorProfile?.specialization
              ? ` · ${doctorProfile.specialization} (₹${doctorProfile.consultationFee})`
              : ''}
          </p>
        </div>

        {doctorProfile && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
            <div className="text-xs">
              <span className="block font-medium text-slate-500">
                OPD Status
              </span>
              <span
                className={`font-bold ${
                  doctorProfile.isAvailable ? 'text-teal-700' : 'text-slate-600'
                }`}
              >
                {doctorProfile.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </div>
            <button
              type="button"
              disabled={togglingAvailability}
              onClick={handleToggleAvailability}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                doctorProfile.isAvailable
                  ? 'bg-slate-700 hover:bg-slate-800'
                  : 'bg-teal-600 hover:bg-teal-700'
              }`}
            >
              {togglingAvailability ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Stethoscope className="h-3.5 w-3.5" />
              )}
              <span>
                {doctorProfile.isAvailable
                  ? 'Set Unavailable'
                  : 'Set Available'}
              </span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-teal-200 bg-teal-50 text-teal-900'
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

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {stats.map(({ label, value, icon: Icon, style }) => (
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Patient Consultation Queue
            </h2>
            <p className="text-xs text-slate-500">
              Advance visits sequentially: booked → checked-in →
              in-consultation → completed.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Queue</span>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            <span>Loading patient queue...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : appointments.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            <Stethoscope className="mx-auto h-7 w-7 text-teal-600" />
            <h3 className="mt-2 text-sm font-semibold text-slate-900">
              No appointments assigned yet
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Patient bookings with your profile will appear here for sequential
              check-in and consultation tracking.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {appointments.map((apt) => {
              const nextAction = NEXT_ACTION_MAP[apt.status];
              const isBusy = updatingId === apt._id;
              return (
                <div
                  key={apt._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:border-teal-200 hover:bg-white"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        <Hash className="h-3 w-3 text-slate-400" />
                        {apt.appointmentNo}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGE_MAP[apt.status] ||
                          'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {apt.status}
                      </span>
                      {apt.visitType === 'video' && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700">
                          <Video className="h-3 w-3" />
                          VIDEO
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                        <UserRound className="h-3.5 w-3.5 text-sky-600" />
                        {apt.patientId?.name || 'Patient'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDateDDMMYYYY(apt.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {apt.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1 capitalize">
                        {apt.visitType === 'video' ? (
                          <Video className="h-3.5 w-3.5 text-teal-600" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 text-sky-600" />
                        )}
                        {apt.visitType}
                      </span>
                      <span className="font-bold text-slate-900">
                        ₹{apt.fee}
                      </span>
                    </div>
                  </div>

                  <div>
                    {nextAction ? (
                      <button
                        type="button"
                        disabled={Boolean(updatingId)}
                        onClick={() =>
                          handleAdvanceStatus(apt._id, nextAction.nextStatus)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-teal-400"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5" />
                        )}
                        <span>{nextAction.label}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        Finalized
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
