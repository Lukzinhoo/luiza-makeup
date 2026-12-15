"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Users, CalendarDays, Wallet, Search,
  MessageCircle, MapPin, X, RefreshCw,
  UserRound, Pencil, History, Plus,
} from "lucide-react";

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  address: string | null;
  total_completed: number;
  total_pending: number;
  last_appointment: string | null;
  total_paid: number;
};

type Appointment = {
  id: string;
  booking_date: string;
  start_minutes: number;
  end_minutes: number;
  service: string;
  status: string;
  customer_address: string | null;
  notes: string | null;
};

const money = (value: number) =>
  (Number(value) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const dateLabel = (date: string | null) =>
  date ? date.split("-").reverse().join("/") : "—";

const timeLabel = (minutes: number) =>
  String(Math.floor(minutes / 60)).padStart(2, "0") +
  ":" + String(minutes % 60).padStart(2, "0");

const statuses: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
};

function whatsapp(phone: string, name: string) {
  const digits = phone.replace(/\D/g, "");

  if (!/^[1-9]\d{9,10}$/.test(digits)) return null;

  const firstName = name.trim().split(/\s+/)[0];

  const text =
    `Olá, ${firstName}! Tudo bem? Aqui é a Luiza, da Luiza Gomes Makeup Art.`;

  return `https://wa.me/55${digits}?text=${encodeURIComponent(text)}`;
}

const inputClass =
  "w-full rounded-xl border border-[#E9DFD5] bg-white px-4 py-3 text-sm outline-none focus:border-[#B29460]";

const panelClass =
  "rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-5";

export default function AdminCustomerCRM() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [history, setHistory] = useState<Appointment[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/admin/customers", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        if (!controller.signal.aborted) {
          setCustomers(data.customers);
          setLoading(false);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Falha ao carregar.");
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [version]);

  const selectedId = selected?.id;

  useEffect(() => {
    if (!selectedId) return;

    const controller = new AbortController();

    async function loadHistory() {
      try {
        const res = await fetch(
          `/api/admin/customers?id=${encodeURIComponent(selectedId!)}`,
          { cache: "no-store", signal: controller.signal }
        );

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        if (!controller.signal.aborted) {
          setHistory(data.history);
          setDetailLoading(false);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Falha ao consultar.");
          setDetailLoading(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [selectedId, version]);

  function refresh() {
    setError("");
    setLoading(true);
    setVersion(v => v + 1);
  }

  function openCustomer(customer: Customer) {
    setSelected(customer);
    setHistory([]);
    setEditing(false);
    setDetailLoading(true);
    setError("");
  }

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const form = new FormData(event.currentTarget);

    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      notes: String(form.get("notes") ?? ""),
    };

    setSaving(true);
    setError("");

    try {
      const res = await fetch(
        creating ? "/api/admin/business" : "/api/admin/customers",
        {
          method: creating ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            creating
              ? {
                  action: "customer_create",
                  ...payload,
                  phone: String(form.get("phone") ?? ""),
                }
              : { id: selected?.id, ...payload }
          ),
        }
      );

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setSelected(old => old ? { ...old, ...payload } : null);
      setEditing(false);
      setCreating(false);
      refresh();

    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  const filtered = customers.filter(customer =>
    `${customer.name} ${customer.phone} ${customer.email ?? ""}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Recife",
  }).format(new Date());

  const nextAppointment = history
    .filter(item =>
      ["pending", "confirmed"].includes(item.status) &&
      item.booking_date >= today
    )
    .sort((a, b) =>
      a.booking_date.localeCompare(b.booking_date) ||
      a.start_minutes - b.start_minutes
    )[0];

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 text-[#49382E]">

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#94723D]">
            RELACIONAMENTO
          </p>
          <h1 className="mt-2 font-serif text-4xl">Minhas clientes</h1>
          <p className="mt-2 text-sm text-[#796B60]">
            Contatos, atendimentos e relacionamento.
          </p>
        </div>

        <button
          onClick={() => {
            setSelected(null);
            setCreating(true);
            setError("");
          }}
          className="flex items-center gap-2 rounded-xl bg-[#94723D] px-5 py-3 text-sm text-white"
        >
          <Plus size={18} /> Nova cliente
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "Clientes", value: customers.length, icon: Users },
          {
            title: "Atendimentos concluídos",
            value: customers.reduce((sum, c) => sum + Number(c.total_completed), 0),
            icon: CalendarDays,
          },
          {
            title: "Receitas vinculadas",
            value: money(customers.reduce((sum, c) => sum + Number(c.total_paid), 0)),
            icon: Wallet,
          },
        ].map(item => (
          <article key={item.title} className={panelClass}>
            <item.icon className="text-[#94723D]" />
            <p className="mt-4 text-sm text-[#796B60]">{item.title}</p>
            <p className="mt-2 font-serif text-3xl">{loading ? "—" : item.value}</p>
          </article>
        ))}
      </section>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="flex gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-3.5 text-[#94723D]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Pesquisar nome ou telefone..."
            className={inputClass + " pl-11"}
          />
        </div>

        <button
          aria-label="Atualizar clientes"
          onClick={refresh}
          disabled={loading}
          className="rounded-xl border border-[#E9DFD5] bg-white p-3"
        >
          <RefreshCw size={20} />
        </button>
      </section>

      {loading ? (
        <p className="py-10 text-center">Carregando clientes...</p>
      ) : filtered.length === 0 ? (
        <section className={panelClass + " py-12 text-center"}>
          <Users className="mx-auto mb-4 text-[#B29460]" size={36} />
          Nenhuma cliente encontrada.
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(customer => {
            const link = whatsapp(customer.phone, customer.name);

            return (
              <article key={customer.id} className={panelClass}>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEE0D0] font-serif text-lg text-[#94723D]">
                    {customer.name.split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{customer.name}</h2>
                    <p className="text-sm text-[#796B60]">{customer.phone}</p>
                  </div>
                </div>

                <div className="my-5 space-y-3 border-y border-[#E9DFD5] py-4 text-sm">
                  <p className="flex items-center gap-2">
                    <CalendarDays size={16} className="text-[#94723D]" />
                    {customer.total_completed} atendimentos concluídos
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin size={16} className="shrink-0 text-[#94723D]" />
                    <span className="break-words">
                      {customer.address || "Endereço não informado"}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Wallet size={16} className="text-[#94723D]" />
                    {money(customer.total_paid)} em receitas vinculadas
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => openCustomer(customer)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E9DFD5] px-3 py-3 text-sm"
                  >
                    <UserRound size={16} /> Ver perfil
                  </button>

                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#168B49] px-3 py-3 text-sm text-white"
                    >
                      <MessageCircle size={16} /> WhatsApp
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {(selected || creating) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Cadastro da cliente"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FFFCF9] p-6 shadow-xl"
          >
            <header className="mb-6 flex items-center justify-between gap-3">
              <h2 className="font-serif text-3xl">
                {creating ? "Nova cliente" : selected?.name}
              </h2>

              <button
                aria-label="Fechar perfil"
                onClick={() => {
                  setSelected(null);
                  setCreating(false);
                  setEditing(false);
                }}
              >
                <X />
              </button>
            </header>

            {error && (
              <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            {(editing || creating) ? (
              <form onSubmit={saveCustomer} className="space-y-4">
                <label className="block text-sm">
                  Nome completo
                  <input name="name" defaultValue={selected?.name}
                    required minLength={3} maxLength={120}
                    className={inputClass} />
                </label>

                {creating && (
                  <label className="block text-sm">
                    Telefone com DDD
                    <input name="phone" type="tel" required
                      className={inputClass} />
                  </label>
                )}

                <label className="block text-sm">
                  E-mail
                  <input name="email" type="email"
                    defaultValue={selected?.email ?? ""}
                    className={inputClass} />
                </label>

                {!creating && (
                  <label className="block text-sm">
                    Anotações particulares
                    <textarea name="notes" rows={5} maxLength={3000}
                      defaultValue={selected?.notes ?? ""}
                      className={inputClass} />
                  </label>
                )}

                <button disabled={saving}
                  className="rounded-xl bg-[#94723D] px-5 py-3 text-white disabled:opacity-50">
                  {saving ? "Salvando..." : "Salvar cadastro"}
                </button>
              </form>
            ) : selected && (
              <div className="space-y-6">
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className={panelClass}>
                    <p className="text-[#796B60]">Telefone</p>
                    <p className="mt-2">{selected.phone}</p>
                  </div>
                  <div className={panelClass}>
                    <p className="text-[#796B60]">E-mail</p>
                    <p className="mt-2 break-all">{selected.email || "Não informado"}</p>
                  </div>
                  <div className={panelClass}>
                    <p className="text-[#796B60]">Último atendimento</p>
                    <p className="mt-2">{dateLabel(selected.last_appointment)}</p>
                  </div>
                  <div className={panelClass}>
                    <p className="text-[#796B60]">Próximo agendamento</p>
                    <p className="mt-2">
                      {detailLoading ? "Carregando..." :
                        nextAppointment
                          ? `${dateLabel(nextAppointment.booking_date)} às ${timeLabel(nextAppointment.start_minutes)}`
                          : "Nenhum agendamento"}
                    </p>
                  </div>
                </div>

                <div className={panelClass}>
                  <h3 className="font-semibold">Anotações particulares</h3>
                  <p className="mt-3 whitespace-pre-wrap text-sm">
                    {selected.notes || "Nenhuma anotação."}
                  </p>
                </div>

                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 rounded-xl bg-[#94723D] px-4 py-3 text-sm text-white"
                >
                  <Pencil size={16} /> Editar cadastro
                </button>

                <section>
                  <h3 className="mb-4 flex items-center gap-2 font-serif text-2xl">
                    <History size={20} /> Histórico de atendimentos
                  </h3>

                  {detailLoading && <p>Carregando histórico...</p>}

                  {!detailLoading && history.length === 0 && (
                    <p className="text-sm">Nenhum atendimento registrado.</p>
                  )}

                  <div className="space-y-3">
                    {history.map(item => (
                      <article key={item.id} className={panelClass}>
                        <div className="flex flex-wrap justify-between gap-2">
                          <strong>{item.service}</strong>
                          <span className="rounded-full bg-[#EEE0D0] px-3 py-1 text-xs">
                            {statuses[item.status] ?? item.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm">
                          {dateLabel(item.booking_date)} às {timeLabel(item.start_minutes)}
                        </p>
                        <p className="mt-2 text-sm">{item.customer_address}</p>
                        {item.notes && (
                          <p className="mt-2 whitespace-pre-wrap text-sm">{item.notes}</p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
