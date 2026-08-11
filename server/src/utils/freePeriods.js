const CAMPUS_OPEN = "08:00";
const CAMPUS_CLOSE = "18:00";

function toMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Compute free periods for a student's class schedule on a given day.
 * @param {Array} schedule - the class.schedule array
 * @param {string} day - "Monday" ... "Friday"
 * @returns {Array<{ startTime, endTime, durationMinutes }>}
 */
function computeFreePeriods(schedule, day) {
  const periods = (schedule || [])
    .filter((p) => p.day === day)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  const free = [];
  let cursor = toMinutes(CAMPUS_OPEN);

  for (const p of periods) {
    const start = toMinutes(p.startTime);
    const end = toMinutes(p.endTime);
    if (start > cursor) {
      free.push({ startTime: toHHMM(cursor), endTime: toHHMM(start), durationMinutes: start - cursor });
    }
    cursor = Math.max(cursor, end);
  }

  const close = toMinutes(CAMPUS_CLOSE);
  if (cursor < close) {
    free.push({ startTime: toHHMM(cursor), endTime: toHHMM(close), durationMinutes: close - cursor });
  }

  return free;
}

module.exports = { computeFreePeriods, toMinutes, toHHMM, CAMPUS_OPEN, CAMPUS_CLOSE };
