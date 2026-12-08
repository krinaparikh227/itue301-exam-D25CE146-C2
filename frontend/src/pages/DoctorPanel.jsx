import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { APPOINTMENT_STATUS_FLOW } from '../utils/clinicHelpers';

export default function DoctorPanel() {
  const { user } = useAuth();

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
            Welcome back, {user?.name || 'Doctor'}. Manage patient queue
            progression and clinic availability.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
          <Stethoscope className="h-4.5 w-4.5 text-teal-600" />
          <div className="text-xs">
            <span className="block font-semibold text-slate-900">
              OPD Queue Workspace
            </span>
            <span className="text-slate-500">Task 1 Layout Placeholder</span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <span>
          Task 1 Doctor Dashboard Placeholder: Live status transitions (
          <code className="font-mono font-semibold">
            PATCH /api/v1/appointments/:id/status
          </code>
          ) and availability toggles connect once the Express API is built in
          Tasks 3–5.
        </span>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          {
            label: 'Queue Workflow',
            value: '4 Stages',
            note: 'Forward-only transition order',
            icon: Activity,
            style: 'bg-sky-50 text-sky-600',
          },
          {
            label: 'Morning OPD Slots',
            value: '09:00 – 12:30',
            note: '8 consultation windows',
            icon: Clock,
            style: 'bg-teal-50 text-teal-600',
          },
          {
            label: 'Role Protection',
            value: 'Doctor Only',
            note: 'Enforced by ProtectedRoute',
            icon: UserCheck,
            style: 'bg-emerald-50 text-emerald-600',
          },
        ].map(({ label, value, note, icon: Icon, style }) => (
          <div
            key={label}
            className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">{value}</p>
              <p className="mt-0.5 text-xs text-slate-500">{note}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="h-5 w-5 text-teal-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Appointment Management &amp; Status Updates
              </h2>
              <p className="text-xs text-slate-500">
                Placeholder for advancing patient visits through the clinic
                workflow.
              </p>
            </div>
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
            Status Actions Pending Backend
          </span>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Allowed Visit Progression
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {APPOINTMENT_STATUS_FLOW.map((stage, index) => (
              <div key={stage} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 capitalize">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                  <span>{stage}</span>
                </span>
                {index < APPOINTMENT_STATUS_FLOW.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
          <Stethoscope className="mx-auto h-7 w-7 text-teal-600" />
          <h3 className="mt-2.5 text-sm font-semibold text-slate-900">
            Patient Queue &amp; Status Controls Placeholder
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-slate-600">
            This panel will display assigned patient appointments and allow
            advancing statuses sequentially when connected to the backend
            services.
          </p>
        </div>
      </section>
    </div>
  );
}
