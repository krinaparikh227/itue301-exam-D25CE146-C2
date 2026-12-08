import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createAppointment, fetchDoctors } from '../services/api';
import {
  ALLOWED_TIME_SLOTS,
  VISIT_TYPES,
  calculatePayableFee,
  formatDateDDMMYYYY,
  getTodayISODate,
} from '../utils/clinicHelpers';

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [reloadDoctorsTick, setReloadDoctorsTick] = useState(0);

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISODate);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');

      try {
        const list = await fetchDoctors();
        if (!ignore) {
          setDoctors(list);
          setDoctorId((prev) => {
            if (prev && list.some((doc) => doc._id === prev && doc.isAvailable)) {
              return prev;
            }
            const firstAvailable = list.find((doc) => doc.isAvailable);
            return firstAvailable ? firstAvailable._id : '';
          });
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(
            err.message || 'Unable to load clinic doctors. Please try again.',
          );
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, [reloadDoctorsTick]);

  // Derived strictly during render — never stored in a separate useState
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? calculatePayableFee(selectedDoctor.consultationFee, visitType)
    : null;

  const todayISO = getTodayISODate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFormError('');
    setBookingConfirmation(null);

    if (!selectedDoctor) {
      setFormError('Please select an available doctor.');
      return;
    }

    if (!selectedDoctor.isAvailable) {
      setFormError(
        `${selectedDoctor.name} is currently unavailable. Please choose another doctor.`,
      );
      return;
    }

    if (!date) {
      setFormError('Please choose an appointment date.');
      return;
    }

    if (date < todayISO) {
      setFormError('Appointment date cannot be in the past.');
      return;
    }

    if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
      setFormError('Please select a valid morning consultation time slot.');
      return;
    }

    if (visitType !== 'in-person' && visitType !== 'video') {
      setFormError('Please choose either In-person or Video visit type.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAppointment(
        {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
        token,
      );

      setBookingConfirmation({
        appointmentNo: created?.appointmentNo || 'Confirmed',
        doctorName: created?.doctorId?.name || selectedDoctor.name,
        specialization:
          created?.doctorId?.specialization || selectedDoctor.specialization,
        date: created?.date || date,
        timeSlot: created?.timeSlot || timeSlot,
        visitType: created?.visitType || visitType,
        fee: created?.fee ?? payableFee,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      setFormError(
        err.message ||
          'Unable to complete booking right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Book an Appointment
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select a specialist, consultation date, morning slot, and visit
            mode.
          </p>
        </div>

        <Link
          to="/my-appointments"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
        >
          <CalendarCheck2 className="h-4 w-4 text-sky-600" />
          <span>View My Appointments</span>
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
              Clinic Specialists
            </h2>
            {!loadingDoctors && !doctorsError && (
              <span className="text-xs font-medium text-slate-500">
                {doctors.filter((d) => d.isAvailable).length} available
              </span>
            )}
          </div>

          {loadingDoctors ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
              <span>Loading available doctors...</span>
            </div>
          ) : doctorsError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold">{doctorsError}</p>
                  <button
                    type="button"
                    onClick={() => setReloadDoctorsTick((tick) => tick + 1)}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            </div>
          ) : doctors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-600">
              No doctors are listed at this time.
            </div>
          ) : (
            <div className="space-y-3">
              {doctors.map((doc) => {
                const isSelected = doc._id === doctorId;
                return (
                  <button
                    key={doc._id}
                    type="button"
                    disabled={!doc.isAvailable || submitting}
                    onClick={() => {
                      setDoctorId(doc._id);
                      setFormError('');
                      setBookingConfirmation(null);
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition-all duration-150 ${
                      !doc.isAvailable
                        ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-65'
                        : isSelected
                          ? 'cursor-pointer border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                          : 'cursor-pointer border-slate-200 bg-white hover:border-sky-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            isSelected
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Stethoscope className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {doc.name}
                          </p>
                          <p className="text-xs text-slate-600">
                            {doc.specialization}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          doc.isAvailable
                            ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="text-slate-500">Consultation Fee</span>
                      <span className="font-bold text-slate-900">
                        ₹{doc.consultationFee}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Consultation Details
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Video consultations automatically receive a 20% fee discount rounded
            to the nearest rupee.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {bookingConfirmation && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-700" />
                <div className="flex-1 text-xs text-emerald-950">
                  <p className="font-bold">
                    Appointment Confirmed — Reference #
                    <span className="font-mono">
                      {bookingConfirmation.appointmentNo}
                    </span>
                  </p>
                  <p className="mt-1 text-emerald-800">
                    {bookingConfirmation.doctorName} (
                    {bookingConfirmation.specialization}) &middot;{' '}
                    {formatDateDDMMYYYY(bookingConfirmation.date)} at{' '}
                    {bookingConfirmation.timeSlot} &middot;{' '}
                    <span className="capitalize">
                      {bookingConfirmation.visitType}
                    </span>{' '}
                    &middot; Fee: ₹{bookingConfirmation.fee}
                  </p>
                  <Link
                    to="/my-appointments"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    <span>Go to My Appointments</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="booking-doctor"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Doctor
              </label>
              <select
                id="booking-doctor"
                name="doctorId"
                disabled={loadingDoctors || submitting}
                value={doctorId}
                onChange={(e) => {
                  const chosen = doctors.find(
                    (doc) => doc._id === e.target.value,
                  );
                  if (chosen && !chosen.isAvailable) {
                    setFormError(
                      `${chosen.name} is currently unavailable. Please choose an available doctor.`,
                    );
                    return;
                  }
                  setDoctorId(e.target.value);
                  setFormError('');
                  setBookingConfirmation(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 focus:outline-none disabled:bg-slate-50"
              >
                <option value="" disabled>
                  {loadingDoctors
                    ? 'Loading doctors...'
                    : 'Select an available doctor'}
                </option>
                {doctors.map((doc) => (
                  <option
                    key={doc._id}
                    value={doc._id}
                    disabled={!doc.isAvailable}
                  >
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {doc.isAvailable ? '' : ' [Unavailable]'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="booking-date"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Appointment Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="booking-date"
                  name="date"
                  type="date"
                  min={todayISO}
                  disabled={submitting}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setFormError('');
                    setBookingConfirmation(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 focus:outline-none disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Time Slot
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ALLOWED_TIME_SLOTS.map((slot) => {
                  const active = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setTimeSlot(slot);
                        setFormError('');
                        setBookingConfirmation(null);
                      }}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-700 ring-1 ring-sky-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-200 hover:bg-slate-50'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{slot}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Visit Type
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                {VISIT_TYPES.map((option) => {
                  const active = visitType === option.value;
                  const Icon = option.value === 'video' ? Video : MapPin;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setVisitType(option.value);
                        setFormError('');
                        setBookingConfirmation(null);
                      }}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-all disabled:cursor-not-allowed ${
                        active
                          ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="block text-sm font-semibold text-slate-900">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-slate-600">
                          {option.feeNote}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50 to-teal-50 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-slate-600">
                  {selectedDoctor
                    ? `${selectedDoctor.name} · ${visitType === 'video' ? 'Video (80%)' : 'In-person (100%)'}`
                    : 'Select a doctor to compute fee'}
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  Payable fee: ₹{payableFee !== null ? payableFee : '___'}
                </p>
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  loadingDoctors ||
                  !selectedDoctor ||
                  !selectedDoctor.isAvailable
                }
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Booking...</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck2 className="h-4 w-4" />
                    <span>Book Appointment</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
