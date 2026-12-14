export const bookingConfig = {
  openingTime: "08:00",
  lastStartTime: "20:00",
  durationMinutes: 90,
  bufferMinutes: 30,
  intervalMinutes: 30,
  maxBookingsPerDay: 2,
  timezone: "America/Recife",
};

export interface Booking {
  date: string;
  time: string;
}

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number) {
  return (
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0")
  );
}

export function generateTimes() {
  const start = timeToMinutes(bookingConfig.openingTime);
  const end = timeToMinutes(bookingConfig.lastStartTime);

  const times: string[] = [];

  for (
    let time = start;
    time <= end;
    time += bookingConfig.intervalMinutes
  ) {
    times.push(minutesToTime(time));
  }

  return times;
}

export function isTimeAvailable(
  date: string,
  time: string,
  bookings: Booking[]
) {
  if (!generateTimes().includes(time)) {
    return false;
  }

  const dailyBookings = bookings.filter(
    (booking) => booking.date === date
  );

  if (
    dailyBookings.length >= bookingConfig.maxBookingsPerDay
  ) {
    return false;
  }

  const block =
    bookingConfig.durationMinutes +
    bookingConfig.bufferMinutes;

  const start = timeToMinutes(time);
  const end = start + block;

  return !dailyBookings.some((booking) => {
    const bookedStart = timeToMinutes(booking.time);
    const bookedEnd = bookedStart + block;

    return start < bookedEnd && end > bookedStart;
  });
}

