export interface BookingSlot {
  time: string;
  available: boolean;
}

export interface Availability {
  date: string;
  remaining: number;
  blocked: boolean;
  duration: number;
  slots: BookingSlot[];
}

export interface BookingHold {
  success: boolean;
  id: string;
  token: string;
  expiresAt: number;
  date: string;
  time: string;
}

export async function getAvailability(
  date: string,
  signal?: AbortSignal
): Promise<Availability> {
  const response = await fetch(
    "/api/booking/availability?date=" +
      encodeURIComponent(date),
    {
      cache: "no-store",
      signal,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Não foi possível consultar a agenda."
    );
  }

  return data;
}

export async function holdBooking(
  date: string,
  time: string
): Promise<BookingHold> {
  const response = await fetch(
    "/api/booking/hold",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ date, time }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Horário indisponível."
    );
  }

  return data;
}
