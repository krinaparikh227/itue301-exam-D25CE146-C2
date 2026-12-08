import {
  Calendar,
  Clock,
  Hash,
  MapPin,
  Stethoscope,
  Video,
  XCircle,
} from 'lucide-react';
import { formatDateDDMMYYYY } from '../utils/clinicHelpers';

const STATUS_COLOR_MAP = {
  booked: {
    label: 'booked',
    pillClass: 'border-blue-200 bg-blue-50 text-blue-700',
    dotClass: 'bg-blue-600',
  },
  'checked-in': {
    label: 'checked-in',
    pillClass: 'border-teal-200 bg-teal-50 text-teal-700',
    dotClass: 'bg-teal-600',
  },
  'in-consultation': {
    label: 'in-consultation',
    pillClass: 'border-orange-200 bg-orange-50 text-orange-700',
    dotClass: 'bg-orange-500',
  },
  completed: {
    label: 'completed',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-600',
  },
  cancelled: {
    label: 'cancelled',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
    dotClass: 'bg-slate-400',
  },
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusConfig = STATUS_COLOR_MAP[status] ?? {
    label: status || 'unknown',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-700',
    dotClass: 'bg-slate-500',
  };

  const formattedDate = formatDateDDMMYYYY(date);
  const isVideo = visitType === 'video';
  const canCancel = status === 'booked';

  return (
    <article className="animate-fade-up flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all duration-200 hover:border-sky-200 hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              <Hash className="h-3 w-3 text-slate-400" />
              {appointmentNo}
            </span>

            {isVideo && (
              <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-bold tracking-wider text-teal-700 uppercase">
                <Video className="h-3 w-3" />
                VIDEO
              </span>
            )}
          </div>

          <h3 className="flex items-center gap-2 pt-0.5 text-base font-semibold text-slate-900">
            <Stethoscope className="h-4 w-4 shrink-0 text-sky-600" />
            <span className="truncate">{doctorName}</span>
          </h3>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusConfig.pillClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dotClass}`} />
          <span>{statusConfig.label}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-xs sm:grid-cols-4">
        <div>
          <span className="block font-medium text-slate-500">Date</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-800">
            <Calendar className="h-3.5 w-3.5 text-sky-600" />
            {formattedDate}
          </span>
        </div>

        <div>
          <span className="block font-medium text-slate-500">Time Slot</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-800">
            <Clock className="h-3.5 w-3.5 text-sky-600" />
            {timeSlot}
          </span>
        </div>

        <div>
          <span className="block font-medium text-slate-500">Visit Type</span>
          <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-800 capitalize">
            {isVideo ? (
              <Video className="h-3.5 w-3.5 text-teal-600" />
            ) : (
              <MapPin className="h-3.5 w-3.5 text-sky-600" />
            )}
            {visitType}
          </span>
        </div>

        <div>
          <span className="block font-medium text-slate-500">Fee</span>
          <span className="mt-0.5 block text-sm font-bold text-slate-900">
            ₹{fee}
          </span>
        </div>
      </div>

      {canCancel && (
        <div className="flex items-center justify-end border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => onCancel && onCancel(appointmentNo)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-600 transition-colors duration-150 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </article>
  );
}
