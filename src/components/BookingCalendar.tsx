"use client";

import { useEffect, useState, useRef } from "react";
import { useAvailability } from "../hooks/useAvailability";
import { holdBooking, type BookingHold } from "../lib/booking-api";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  Check,
  ShieldCheck,
} from "lucide-react";

import {
  bookingConfig,
  timeToMinutes,
  minutesToTime,
} from "../lib/booking-config";

import { usePublicContent } from "../hooks/usePublicContent";



function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (!digits) return "";

  if (digits.length <= 2) {
    return "(" + digits;
  }

  if (digits.length <= 7) {
    return "(" + digits.slice(0, 2) + ") " +
      digits.slice(2);
  }

  return "(" + digits.slice(0, 2) + ") " +
    digits.slice(2, 7) + "-" + digits.slice(7);
}

export default function BookingCalendar({ initialService = "" }: { initialService?: string }) {
  const { data: publicContent, error: contentError } =
    usePublicContent();

  const services =
    publicContent?.services.map(item => item.name) ?? [];
  const [today] = useState(() =>
    new Intl.DateTimeFormat("sv-SE", {
      timeZone: bookingConfig.timezone,
    }).format(new Date())
  );

  const [month, setMonth] = useState(
    () => new Date(today + "T12:00:00")
  );

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [service, setService] = useState(initialService);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [review, setReview] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [protocol, setProtocol] = useState("");
  const confirmationLock = useRef(false);

  async function confirmAppointment() {
    if (!hold || confirmationLock.current || confirmed) return;

    confirmationLock.current = true;
    setConfirming(true);
    setBookingError("");

    try {
      const response = await fetch("/api/booking/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: hold.id,
          token: hold.token,
          service,
          name,
          phone,
          address,
          notes,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Não foi possível finalizar."
        );
      }

      setProtocol(result.id);
      setConfirmed(true);
      setHold(null);
      setReview(false);
      setBookingError("");

    } catch (error) {
      setBookingError(
        error instanceof Error
          ? error.message
          : "Erro ao finalizar o agendamento."
      );
    } finally {
      confirmationLock.current = false;
      setConfirming(false);
    }
  }

  const [hold, setHold] = useState<BookingHold | null>(null);
  const [reserving, setReserving] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const requestLock = useRef(false);

  const { availability, error } =
    useAvailability(selectedDate);

  const activeHold =
    hold !== null && secondsLeft > 0;

  useEffect(() => {
    if (!hold) return;

    const timer = window.setInterval(() => {
      const remaining = Math.max(
        0,
        hold.expiresAt - Math.floor(Date.now() / 1000)
      );

      setSecondsLeft(remaining);

      if (remaining === 0 && !confirmationLock.current) {
        setHold(null);
        setSelectedTime("");
        setReview(false);
        setBookingError(
          "Sua reserva temporária expirou. Escolha outro horário."
        );
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hold]);

  async function selectTime(time: string) {
    if (requestLock.current || activeHold || !selectedDate) {
      return;
    }

    requestLock.current = true;
    setReserving(true);
    setBookingError("");
    setReview(false);

    try {
      const reservation = await holdBooking(
        selectedDate,
        time
      );

      setHold(reservation);
      setSelectedTime(time);

      const currentTime = Math.floor(new Date().getTime() / 1000);
      const remainingSeconds = Math.max(
        0,
        reservation.expiresAt - currentTime
      );

      setSecondsLeft(remainingSeconds);
    } catch (error) {
      setBookingError(
        error instanceof Error
          ? error.message
          : "Não foi possível reservar este horário."
      );
    } finally {
      requestLock.current = false;
      setReserving(false);
    }
  }

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(
    year,
    monthIndex,
    1
  ).getDay();

  const totalDays = new Date(
    year,
    monthIndex + 1,
    0
  ).getDate();

  const monthLabel = month.toLocaleDateString(
    "pt-BR",
    {
      month: "long",
      year: "numeric",
    }
  );

  const remaining = availability?.remaining ?? 0;

  function changeMonth(direction: number) {
    if (activeHold || requestLock.current) return;
    setBookingError("");
    setMonth(
      new Date(year, monthIndex + direction, 1)
    );

    setSelectedDate("");
    setSelectedTime("");
    setReview(false);
  }

  function getDayStatus(date: string) {
    if (date <= today) return "past";

    if (availability?.date !== date) {
      return "unchecked";
    }

    if (
      availability.blocked ||
      availability.remaining === 0 ||
      !availability.slots.some((slot) => slot.available)
    ) {
      return "full";
    }

    if (availability.remaining === 1) {
      return "partial";
    }

    return "available";
  }

  if (confirmed) {
    return (
      <div className="booking-success">
        <div className="booking-success-icon">
          <Check size={35} />
        </div>

        <span className="booking-success-eyebrow">
          LUIZA GOMES MAKEUP ART
        </span>

        <h2>Agendamento solicitado!</h2>

        <p>
          Seu horário foi reservado com sucesso.
          Aguarde a confirmação da Luiza.
        </p>

        <span className="booking-pending">
          Aguardando confirmação
        </span>

        <div className="booking-receipt">
          <div>
            <span>Cliente</span>
            <strong>{name}</strong>
          </div>

          <div>
            <span>Serviço</span>
            <strong>{service}</strong>
          </div>

          <div>
            <span>Data</span>
            <strong>
              {selectedDate.split("-").reverse().join("/")}
            </strong>
          </div>

          <div>
            <span>Horário</span>
            <strong>{selectedTime}</strong>
          </div>

          <div>
            <span>WhatsApp</span>
            <strong>{phone}</strong>
          </div>

          <div>
            <span>Local do atendimento</span>
            <strong>{address}</strong>
          </div>
        </div>

        <div className="booking-protocol">
          <span>Protocolo do agendamento</span>
          <strong>{protocol}</strong>

<button
  type="button"
  className="public-secondary"
  onClick={async () => {
    try {
      await navigator.clipboard.writeText(protocol);
      window.alert("Protocolo copiado!");
    } catch {
      window.alert("Selecione e copie o protocolo manualmente.");
    }
  }}
>
  Copiar protocolo
</button>
        </div>

        <p className="booking-success-footer">
          Obrigada por escolher Luiza Gomes Makeup Art.
        </p>
      </div>
    );
  }

  return (
    <div className="booking booking-premium">
      <p className="booking-intro">
        Escolha a data e o horário de sua preferência.
      </p>

      <div className="booking-details">
        <div>
          <Clock size={21} />
          <strong>{publicContent?.settings?.duration_minutes ?? 90} min</strong>
          <span>Duração da make</span>
        </div>

        <div>
          <CalendarDays size={21} />
          <strong>{publicContent?.settings?.max_bookings_per_day ?? 2}</strong>
          <span>Atendimentos por dia</span>
        </div>
      </div>

      <section className="booking-calendar">
        <div className="booking-month">
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={
              activeHold || reserving || dateKey(month).slice(0, 7) <=
              today.slice(0, 7)
            }
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft size={20} />
          </button>

          <strong>{monthLabel}</strong>

          <button
            type="button"
            aria-label="Próximo mês"
            disabled={activeHold || reserving}
            onClick={() => changeMonth(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="booking-days">
          {[
            "Dom", "Seg", "Ter", "Qua",
            "Qui", "Sex", "Sáb",
          ].map((day) => (
            <span key={day}>{day}</span>
          ))}

          {Array.from(
            { length: firstDay },
            (_, index) => (
              <span key={"empty-" + index} />
            )
          )}

          {Array.from(
            { length: totalDays },
            (_, index) => {
              const day = index + 1;

              const key = dateKey(
                new Date(year, monthIndex, day)
              );

              const status = getDayStatus(key);

              return (
                <button
                  type="button"
                  key={key}
                  aria-label={key}
                  aria-pressed={selectedDate === key}
                  disabled={
                    activeHold || reserving || status === "past" ||
                    status === "full"
                  }
                  className={
                    "booking-day " +
                    status +
                    (selectedDate === key
                      ? " active"
                      : "")
                  }
                  onClick={() => {
                    if (requestLock.current || activeHold) return;
                    setBookingError("");
                    setSelectedDate(key);
                    setSelectedTime("");
                    setReview(false);
                  }}
                >
                  {day}
                </button>
              );
            }
          )}
        </div>
      </section>

      <div className="booking-legend">
        <span>
          <i style={{ background: "#dfceb5" }} />
          A consultar
        </span>
        <span>
          <i className="legend-available" />
          Disponível
        </span>

        <span>
          <i className="legend-partial" />
          Uma vaga
        </span>

        <span>
          <i className="legend-full" />
          Lotado
        </span>

        <span>
          <i className="legend-past" />
          Indisponível
        </span>
      </div>

      {selectedDate && (
        <section className="booking-times">
          <div className="booking-section-header">
            <h3>Horários</h3>

            <span>
              {availability
                ? `${remaining} vaga(s) restante(s)`
                : "Consultando agenda..."}
            </span>
          </div>

          <p className="booking-selected-date">
            {selectedDate.split("-").reverse().join("/")}
          </p>

          {error && (
            <p className="booking-error" role="alert">
              {error}
            </p>
          )}

          {bookingError && (
            <p className="booking-error" role="alert">
              {bookingError}
            </p>
          )}

          {!availability && !error && (
            <p className="booking-loading">
              Consultando horários disponíveis...
            </p>
          )}

          {reserving && (
            <p className="booking-loading">
              Reservando seu horário...
            </p>
          )}

          {activeHold && (
            <div className="booking-hold-notice">
              <Clock size={21} />

              <div>
                <strong>
                  Horário reservado temporariamente
                </strong>

                <span>
                  Preencha seus dados antes do prazo.
                </span>
              </div>

              <b>
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}
                :
                {String(secondsLeft % 60).padStart(2, "0")}
              </b>
            </div>
          )}

          <div className="flexible-slots">
            {(availability?.slots ?? []).map((slot) => {
              const time = slot.time;
              const available = slot.available;

              return (
                <button
                  type="button"
                  key={time}
                  disabled={!available || reserving || activeHold}
                  aria-pressed={selectedTime === time}
                  className={
                    "flexible-slot" +
                    (selectedTime === time
                      ? " active"
                      : "")
                  }
                  onClick={() => void selectTime(time)}
                >
                  {time}

                  {selectedTime === time && (
                    <Check size={14} />
                  )}
                </button>
              );
            })}
          </div>

          {selectedTime && (
            <div className="booking-time-summary">
              <Clock size={18} />

              <div>
                <strong>
                  {selectedTime} até{" "}
                  {minutesToTime(
                    timeToMinutes(selectedTime) +
                    (availability?.duration ?? bookingConfig.durationMinutes)
                  )}
                </strong>

                <span>
                  Previsão de duração do atendimento
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {selectedDate && selectedTime && activeHold && (
        <form
          className="booking-form"
          onChange={() => setReview(false)}
          onSubmit={(event) => {
            event.preventDefault();

            if (
              hold &&
              hold.expiresAt > Math.floor(Date.now() / 1000)
            ) {
              setReview(true);
            }
          }}
        >
          <h3>Seus dados</h3>
{contentError && <p role="alert">{contentError}</p>}

          <label>
            Tipo de maquiagem

            <select
              required
              value={service}
              onChange={(event) =>
                setService(event.target.value)
              }
            >
              <option value="">
                Selecione o serviço
              </option>

              {services.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            Nome completo

            <input
              required
              value={name}
              autoComplete="name"
              placeholder="Digite seu nome"
              onChange={(event) =>
                setName(event.target.value)
              }
            />
          </label>

          <label>
            WhatsApp

            <input
              required
              type="tel"
              inputMode="numeric"
              maxLength={15}
              pattern="\([1-9][0-9]\) 9[0-9]{4}-[0-9]{4}"
              title="Informe um celular válido com DDD."
              autoComplete="tel"
              value={phone}
              placeholder="(81) 9XXXX-XXXX"
              onChange={(event) =>
                setPhone(formatPhone(event.target.value))
              }
            />
          </label>

          <label>
            Endereço do atendimento

            <textarea
              required
              rows={3}
              value={address}
              placeholder="Rua, número, bairro e cidade"
              onChange={(event) =>
                setAddress(event.target.value)
              }
            />
          </label>

          <label>
            Observações (opcional)

            <textarea
              rows={2}
              value={notes}
              placeholder="Informações adicionais"
              onChange={(event) =>
                setNotes(event.target.value)
              }
            />
          </label>

          <button
            type="submit"
            className="booking-confirm"
          >
            <CalendarDays size={19} />
            Revisar agendamento
          </button>

          {review && (
            <div className="booking-summary" role="status">
              <Check size={26} />

              <h3>Resumo do agendamento</h3>

              <p>{name}</p>
              <p>{service}</p>

              <p>
                {selectedDate
                  .split("-")
                  .reverse()
                  .join("/")}
                {" às "}{selectedTime}
              </p>

              <p>WhatsApp: {phone}</p>
              <p>{address}</p>

              {notes && <p>{notes}</p>}

              {bookingError && (
                <p className="booking-error" role="alert">
                  {bookingError}
                </p>
              )}

              <button
                type="button"
                className="booking-confirm-final"
                disabled={confirming || !activeHold}
                onClick={() => void confirmAppointment()}
              >
                <Check size={19} />

                {confirming
                  ? "Finalizando..."
                  : "Finalizar agendamento"}
              </button>

              <small>
                Seus dados estão prontos para revisão.
                Confira seus dados antes de enviar a solicitação.
              </small>
            </div>
          )}
        </form>
      )}

      <div className="booking-security">
        <ShieldCheck size={18} />

        <span>
          Seus dados não são exibidos publicamente.
          Atendimento no local de sua preferência.
        </span>
      </div>
    </div>
  );
}







