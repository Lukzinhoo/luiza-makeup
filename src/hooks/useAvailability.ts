"use client";

import { useEffect, useState } from "react";

import {
  getAvailability,
  type Availability,
} from "../lib/booking-api";

export function useAvailability(date: string) {
  const [data, setData] =
    useState<Availability | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    if (!date) return;

    const controller = new AbortController();

    let running = false;

    async function refresh() {
      if (running) return;

      running = true;

      try {
        const result = await getAvailability(
          date,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData(result);
          setError("");
        }
      } catch {
        if (!controller.signal.aborted) {
          setData(null);
          setError(
            "Não foi possível atualizar a agenda."
          );
        }
      } finally {
        running = false;
      }
    }

    void refresh();

    const interval = window.setInterval(
      refresh,
      5000
    );

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, [date]);

  return {
    availability:
      data?.date === date ? data : null,
    error,
  };
}
