const USER_ROLES = ['patient', 'doctor', 'admin'];

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = ['in-person', 'video'];

const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Parses YYYY-MM-DD or ISO date strings into a midnight UTC Date object,
 * returning null if the calendar date is invalid.
 */
function normalizeDateUTC(dateInput) {
  if (!dateInput) return null;

  if (typeof dateInput === 'string') {
    const match = dateInput.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      if (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
      ) {
        return parsed;
      }
      return null;
    }
  }

  const fallback = new Date(dateInput);
  if (Number.isNaN(fallback.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(
      fallback.getUTCFullYear(),
      fallback.getUTCMonth(),
      fallback.getUTCDate(),
    ),
  );
}

function getTodayMidnightUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function calculateAppointmentFee(consultationFee, visitType) {
  return visitType === 'video'
    ? Math.round(consultationFee * 0.8)
    : consultationFee;
}

module.exports = {
  USER_ROLES,
  ALLOWED_TIME_SLOTS,
  VISIT_TYPES,
  APPOINTMENT_STATUSES,
  NEXT_STATUS_MAP,
  normalizeDateUTC,
  getTodayMidnightUTC,
  calculateAppointmentFee,
};
