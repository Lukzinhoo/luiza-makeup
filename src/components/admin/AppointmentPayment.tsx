"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  Wallet, X, CreditCard, Banknote,
  QrCode, ArrowLeftRight
} from "lucide-react";

type Row = Record<string, string | number | null>;

const methods = [
  { name: "Pix", icon: QrCode },
  { name: "Dinheiro", icon: Banknote },
  { name: "Cartão de crédito", icon: CreditCard },
  { name: "Cartão de débito", icon: CreditCard },
  { name: "Transferência", icon: ArrowLeftRight },
  { name: "Outro", icon: Wallet },
];

const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function AppointmentPayment({
  appointment,
  onClose,
  onSuccess,
}: {
  appointment: Row;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const completing = appointment.status === "confirmed";

  const previousPaid = Number(appointment.paid_cents ?? 0);

  const [total, setTotal] = useState(
    appointment.total_cents == null
      ? ""
      : String(Number(appointment.total_cents) / 100)
  );

  const [received, setReceived] = useState("");
  const [method, setMethod] = useState("Pix");
  const [requestId] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const totalCents = Math.round(Number(total) * 100);
  const receivedCents = Math.round(Number(received) * 100);
  const remaining = totalCents - previousPaid - receivedCents;

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#E9DFD5] bg-white px-4 py-3 outline-none focus:border-[#B29460]";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (
      !total.trim() ||
      remaining < 0 ||
      receivedCents < 0 ||
      (!completing && receivedCents <= 0)
    ) {
      setError("Confira os valores informados.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/admin/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: completing
            ? "appointment_complete"
            : "appointment_payment",
          id: appointment.id,
          request_id: requestId,
          total_cents: totalCents,
          received_cents: receivedCents,
          payment_method: method,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar o pagamento."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Pagamento do atendimento"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFCF9] p-6 text-[#49382E] shadow-2xl"
      >
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs tracking-widest text-[#94723D]">
              CONTROLE FINANCEIRO
            </p>
            <h2 className="mt-2 font-serif text-2xl">
              {completing
                ? "Finalizar atendimento"
                : "Registrar pagamento"}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Fechar"
            disabled={saving}
            onClick={onClose}
          >
            <X />
          </button>
        </header>

        <div className="mb-5 rounded-2xl bg-[#F5ECE1] p-4">
          <p className="font-semibold">
            {appointment.customer_name}
          </p>
          <p className="mt-1 text-sm">
            {appointment.service}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <label className="block text-sm font-medium">
            Valor total do atendimento (R$)
            <input
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              required
              readOnly={!completing}
              value={total}
              onChange={e => setTotal(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-medium">
            Valor recebido agora (R$)
            <input
              type="number"
              min={completing ? "0" : "0.01"}
              max="1000000"
              step="0.01"
              required
              value={received}
              onChange={e => setReceived(e.target.value)}
              className={inputClass}
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setReceived(
                (Math.max(0, totalCents - previousPaid) / 100).toFixed(2)
              )}
              className="rounded-lg border border-[#B29460] px-3 py-2 text-xs"
            >
              Receber valor integral
            </button>

            {completing && (
              <button
                type="button"
                onClick={() => setReceived("0")}
                className="rounded-lg border border-[#E9DFD5] px-3 py-2 text-xs"
              >
                Receber depois
              </button>
            )}
          </div>

          {receivedCents > 0 && (
            <div>
              <p className="mb-3 text-sm font-medium">
                Forma de pagamento
              </p>

              <div className="grid grid-cols-2 gap-2">
                {methods.map(item => (
                  <button
                    type="button"
                    key={item.name}
                    onClick={() => setMethod(item.name)}
                    aria-pressed={method === item.name}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs ${
                      method === item.name
                        ? "border-[#B29460] bg-[#EEE2D0]"
                        : "border-[#E9DFD5] bg-white"
                    }`}
                  >
                    <item.icon size={18} />
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-[#E9DFD5] p-4 text-sm">
            <div className="flex justify-between">
              <span>Valor total</span>
              <strong>{money(totalCents)}</strong>
            </div>

            <div className="flex justify-between">
              <span>Recebido anteriormente</span>
              <strong>{money(previousPaid)}</strong>
            </div>

            <div className="flex justify-between text-green-700">
              <span>Recebendo agora</span>
              <strong>{money(receivedCents)}</strong>
            </div>

            <div className="flex justify-between border-t border-[#E9DFD5] pt-3 text-[#94723D]">
              <span>Saldo a receber</span>
              <strong>{money(remaining)}</strong>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            disabled={saving || remaining < 0}
            className="w-full rounded-xl bg-[#94723D] py-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving
              ? "Salvando..."
              : completing
                ? "Finalizar atendimento"
                : "Confirmar recebimento"}
          </button>
        </form>
      </section>
    </div>
  );
}
