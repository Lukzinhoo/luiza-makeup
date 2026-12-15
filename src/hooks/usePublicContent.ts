"use client";

import { useEffect, useState } from "react";

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  min_price_cents: number;
  max_price_cents: number;
  duration_minutes: number;
}

export interface PublicPortfolio {
  id: string;
  title: string;
  image_url: string;
  description: string | null;
}

export interface PublicTestimonial {
  id: string;
  customer_name: string;
  message: string;
  rating: number;
}

interface PublicContent {
  services: PublicService[];
  portfolio: PublicPortfolio[];
  testimonials: PublicTestimonial[];
  settings: {
    opening_time: string;
    last_start_time: string;
    duration_minutes: number;
    max_bookings_per_day: number;
    timezone: string;
  } | null;
}

export function usePublicContent() {
  const [data, setData] = useState<PublicContent | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let running = false;

    async function refresh() {
      if (running) return;
      running = true;

      try {
        const response = await fetch("/api/public/content", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Falha ao carregar conteúdo.");
        }

        const result = await response.json();

        if (!controller.signal.aborted) {
          setData(result);
          setError("");
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Não foi possível atualizar o conteúdo.");
        }
      } finally {
        running = false;
      }
    }

    void refresh();

    const interval = window.setInterval(refresh, 15000);

    window.addEventListener("focus", refresh);

    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return {
    data,
    error,
    loading: !data && !error,
  };
}
