const appointmentEvents = require('../events/appointmentEvents');

function formatTimestamp(date = new Date()) {
  return date.toTimeString().slice(0, 8);
}

function formatDisplayDate(dateValue) {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return String(dateValue);
  }
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

appointmentEvents.on('appointment-booked', (payload) => {
  try {
    if (
      !payload ||
      !payload.appointmentNo ||
      !payload.doctorName ||
      !payload.date ||
      !payload.timeSlot
    ) {
      throw new Error(
        'Invalid appointment-booked payload: missing required fields.',
      );
    }

    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(`[REMINDER] start | ${formatTimestamp()}`);

    // Simulate non-blocking 2-second SMS reminder dispatch
    setTimeout(() => {
      try {
        const displayDate = formatDisplayDate(date);
        console.log(
          `[REMINDER] done | ${formatTimestamp()} | Your MediSlot appointment ${appointmentNo} is booked with ${doctorName} on ${displayDate} at ${timeSlot}.`,
        );
      } catch (asyncErr) {
        console.error('[REMINDER] async error:', asyncErr.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] listener error:', err.message);
  }
});
