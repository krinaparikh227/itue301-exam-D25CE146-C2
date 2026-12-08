export const USER_ROLES = ['patient', 'doctor', 'admin'];

export const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

export const VISIT_TYPES = [
  {
    value: 'in-person',
    label: 'In-person',
    description: 'Standard clinic consultation at MediSlot',
    feeNote: '100% of consultation fee',
  },
  {
    value: 'video',
    label: 'Video',
    description: 'Remote tele-consultation with your doctor',
    feeNote: '20% tele-visit discount (80% fee)',
  },
];

export const APPOINTMENT_STATUS_FLOW = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
];

/**
 * Computes payable consultation fee using MediSlot business rules:
 * in-person = 100%, video = 80% rounded to nearest rupee.
 */
export function calculatePayableFee(consultationFee, visitType) {
  if (typeof consultationFee !== 'number' || Number.isNaN(consultationFee)) {
    return null;
  }
  return visitType === 'video'
    ? Math.round(consultationFee * 0.8)
    : consultationFee;
}

/**
 * Formats ISO dates, YYYY-MM-DD strings, or Date objects as DD/MM/YYYY
 * without shifting days across local timezones.
 */
export function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '—';

  if (typeof dateInput === 'string') {
    const isoMatch = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateInput)) {
      return dateInput;
    }
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return String(dateInput);
  }

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function getTodayISODate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
