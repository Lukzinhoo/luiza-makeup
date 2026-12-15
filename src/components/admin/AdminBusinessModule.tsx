 "use client";
import AppointmentPayment from "./AppointmentPayment";
import AdminManagement from "./AdminManagement";
import AdminCustomerCRM from "./AdminCustomerCRM";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus, Search, RefreshCw, X, LoaderCircle,
  TrendingUp, TrendingDown, Wallet,
} from "lucide-react";

type Row = Record<string, string | number | null>;

type Field = {
  name: string;
  label: string;
  type?: string;
  options?: string[];
};

type Module = {
  key: string;
  action?: string;
  fields: Field[];
};

const modules: Record<string, Module> = {
  Agenda: {
    key: "agenda",
    fields: [],
  },
  Clientes: {
    key: "clientes",
    action: "customer_create",
    fields: [
      { name: "name", label: "Nome" },
      { name: "phone", label: "Telefone", type: "tel" },
      { name: "email", label: "E-mail", type: "email" },
    ],
  },
  Serviços: {
    key: "servicos",
    action: "service_create",
    fields: [
      { name: "name", label: "Nome do serviço" },
      { name: "description", label: "Descrição" },
      { name: "min_price_cents", label: "Preço mínimo (R$)", type: "money" },
      { name: "max_price_cents", label: "Preço máximo (R$)", type: "money" },
      { name: "duration_minutes", label: "Duração em minutos", type: "number" },
    ],
  },
  Disponibilidade: {
    key: "disponibilidade",
    action: "date_block",
    fields: [
      { name: "date", label: "Data", type: "date" },
      { name: "reason", label: "Motivo" },
    ],
  },
  Financeiro: {
    key: "financeiro",
    action: "finance_create",
    fields: [
      { name: "type", label: "Tipo", options: ["income", "expense"] },
      { name: "description", label: "Descrição" },
      { name: "amount_cents", label: "Valor (R$)", type: "money" },
      { name: "category", label: "Categoria" },
      { name: "payment_method", label: "Pagamento", options: ["Pix", "Dinheiro", "Cartão", "Outro"] },
      { name: "entry_date", label: "Data", type: "date" },
    ],
  },
  Portfólio: {
    key: "portfolio",
    action: "portfolio_create",
    fields: [
      { name: "title", label: "Título" },
      { name: "image_url", label: "Endereço HTTPS da imagem", type: "url" },
      { name: "description", label: "Descrição" },
    ],
  },
  Avaliações: {
    key: "avaliacoes",
    action: "testimonial_create",
    fields: [
      { name: "customer_name", label: "Nome da cliente" },
      { name: "message", label: "Depoimento" },
      { name: "rating", label: "Nota", options: ["5","4","3","2","1"] },
    ],
  },
  Configurações: {
    key: "configuracoes",
    fields: [],
  },
};

const labels: Record<string, string> = {
  booking_date: "Data",
  start_minutes: "Início",
  end_minutes: "Término",
  customer_name: "Cliente",
  customer_phone: "Telefone",
  service: "Serviço",
  status: "Status",
  total_cents: "Valor final",
  paid_cents: "Valor recebido",
  name: "Nome",
  phone: "Telefone",
  email: "E-mail",
  description: "Descrição",
  min_price_cents: "Preço mínimo",
  max_price_cents: "Preço máximo",
  duration_minutes: "Duração",
  is_active: "Ativo",
  blocked_date: "Data bloqueada",
  reason: "Motivo",
  type: "Tipo",
  amount_cents: "Valor",
  category: "Categoria",
  payment_method: "Pagamento",
  entry_date: "Data",
  title: "Título",
  image_url: "Imagem",
  is_published: "Publicado",
  message: "Depoimento",
  rating: "Nota",
  opening_time: "Abertura",
  last_start_time: "Último horário",
  buffer_minutes: "Intervalo entre atendimentos",
  interval_minutes: "Intervalo da agenda",
  max_bookings_per_day: "Limite diário",
  hold_minutes: "Reserva temporária",
  timezone: "Fuso horário",
  created_at: "Cadastro",
};

const translations: Record<string, string> = {
  income: "Receita",
  expense: "Despesa",
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const money = (value: number) =>
  (value / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function display(key: string, value: Row[string]) {
  if (value === null) return "—";

  if (key.endsWith("_cents")) return money(Number(value));

  if (key === "start_minutes" || key === "end_minutes") {
    const minutes = Number(value);

    return String(Math.floor(minutes / 60)).padStart(2, "0") +
      ":" + String(minutes % 60).padStart(2, "0");
  }

  if (key === "is_active" || key === "is_published") {
    return Number(value) === 1 ? "Sim" : "Não";
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return String(value).split("-").reverse().join("/");
  }

  return translations[String(value)] ?? String(value);
}

function customerWhatsApp(phone: unknown, name: unknown) {
  const digits = String(phone ?? "").replace(/\D/g, "");

  if (!/^[1-9]\d{9,10}$/.test(digits)) {
    return null;
  }

  const firstName = String(name ?? "").trim().split(/\s+/)[0];

  const message =
    `Olá, ${firstName}! Tudo bem? Aqui é a Luiza, da Luiza Gomes Makeup Art. Gostaria de conversar com você sobre seu atendimento.`;

  return `https://wa.me/55${digits}?text=${encodeURIComponent(message)}`;
}

function OriginalAdminBusinessModule({
  name,
}: {
  name: string;
}) {
  const config = modules[name];
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [paymentAppointment, setPaymentAppointment] = useState<Row | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch(
          `/api/admin/business?module=${config.key}`,
          { cache: "no-store", signal: controller.signal }
        );

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        if (!controller.signal.aborted) {
          setRows(data.rows);
          setSummary(data.summary);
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
  }, [config.key, version]);

  async function mutate(payload: Record<string, unknown>) {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/admin/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setFormOpen(false);
      setLoading(true);
      setVersion(v => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {
      action: config.action,
    };

    for (const field of config.fields) {
      const value = String(form.get(field.name) ?? "");

      payload[field.name] = field.type === "money"
        ? Math.round(Number(value) * 100)
        : value;
    }

    await mutate(payload);
  }

  const filtered = rows.filter(row =>
    Object.entries(row)
      .filter(([key]) => key !== "id")
      .some(([key, value]) =>
        display(key, value)
          .toLowerCase()
          .includes(search.toLowerCase())
      )
  );

  const columns = Object.keys(rows[0] ?? {})
    .filter(key => key !== "id");

  const inputClass =
    "w-full rounded-xl border border-[#E9DFD5] bg-white px-4 py-3 text-sm outline-none focus:border-[#B29460]";

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      {paymentAppointment && (
        <AppointmentPayment
          appointment={paymentAppointment}
          onClose={() => setPaymentAppointment(null)}
          onSuccess={() => {
            setPaymentAppointment(null);
            setLoading(true);
            setVersion(v => v + 1);
          }}
        />
      )}


      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#94723D]">
            GERENCIAMENTO
          </p>
          <h1 className="mt-2 font-serif text-4xl">{name}</h1>
        </div>

        {config.action && (
          <button
            onClick={() => setFormOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-[#94723D] px-5 py-3 text-sm font-semibold text-white"
          >
            <Plus size={18} />
            Novo registro
          </button>
        )}
      </section>

      {summary && name === "Financeiro" && (
        <section className="grid gap-4 md:grid-cols-3">
          {[
            { title: "Receitas acumuladas", value: Number(summary.income), icon: TrendingUp },
            { title: "Despesas acumuladas", value: Number(summary.expense), icon: TrendingDown },
            { title: "Saldo acumulado", value: Number(summary.income) - Number(summary.expense), icon: Wallet },
          ].map(item => (
            <article key={item.title} className="rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-6">
              <item.icon className="text-[#94723D]" />
              <p className="mt-4 text-sm text-[#796B60]">{item.title}</p>
              <p className="mt-2 font-serif text-3xl">{money(item.value)}</p>
            </article>
          ))}
        </section>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {formOpen && (
        <section className="rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Novo registro</h2>
            <button aria-label="Fechar formulário" onClick={() => setFormOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            {config.fields.map(field => (
              <label key={field.name} className="space-y-2">
                <span className="text-sm font-medium">{field.label}</span>

                {field.options ? (
                  <select name={field.name} className={inputClass} required>
                    {field.options.map(option => (
                      <option key={option} value={option}>
                        {translations[option] ?? option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    name={field.name}
                    type={field.type === "money" ? "number" : field.type ?? "text"}
                    step={field.type === "money" ? "0.01" : undefined}
                    required={!["email","description","reason"].includes(field.name) || name === "Financeiro"}
                    className={inputClass}
                  />
                )}
              </label>
            ))}

            <button
              disabled={saving}
              className="rounded-xl bg-[#94723D] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar registro"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-5">

        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search size={18} className="absolute left-4 top-3.5 text-[#94723D]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar registros..."
              className={inputClass + " pl-11"}
            />
          </div>

          <button
            aria-label="Atualizar registros"
            disabled={loading || saving}
            onClick={() => {
              setError("");
              setLoading(true);
              setVersion(v => v + 1);
            }}
            className="rounded-xl border border-[#E9DFD5] p-3"
          >
            <RefreshCw size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle className="animate-spin text-[#B29460]" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#796B60]">
            Nenhum registro encontrado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5ECE1]">
                <tr>
                  {columns.map(column => (
                    <th key={column} className="whitespace-nowrap p-4 font-medium">
                      {labels[column] ?? column}
                    </th>
                  ))}
                  <th className="p-4">Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((row, index) => (
                  <tr key={String(row.id ?? index)} className="border-b border-[#E9DFD5]">
                    {columns.map(column => (
                      <td key={column} className="max-w-[300px] break-words p-4">
                        {display(column, row[column])}
                      </td>
                    ))}

                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">

                        {name === "Agenda" &&
  row.status === "completed" &&
  row.total_cents !== null &&
  Number(row.paid_cents) < Number(row.total_cents) && (
    <button
      onClick={() => setPaymentAppointment(row)}
      className="rounded-lg bg-[#94723D] px-3 py-2 text-xs font-semibold text-white"
    >
      Receber pagamento
    </button>
)}

{name === "Agenda" &&
  row.status === "completed" &&
  row.total_cents !== null && (
    <span className="rounded-lg bg-[#F5ECE1] px-3 py-2 text-xs">
      {Number(row.paid_cents) >= Number(row.total_cents)
        ? "Pago"
        : Number(row.paid_cents) > 0
          ? "Parcial"
          : "Aguardando pagamento"}
    </span>
)}
{name === "Agenda" &&
                          (row.status === "pending" || row.status === "confirmed") &&
                          [
                            ...(row.status === "pending" ? ["confirmed"] : ["completed"]),
                            "cancelled",
                          ].map(status => (
                            <button
                              key={status}
                              disabled={saving}
                              onClick={() => {
                                if (status === "completed") {
                                  setPaymentAppointment(row);
                                  return;
                                }

                                if (window.confirm("Confirma esta alteração?")) {
                                  void mutate({
                                    action: "appointment_status",
                                    id: row.id,
                                    status,
                                  });
                                }
                              }}
                              className="rounded-lg border border-[#E9DFD5] px-3 py-2 text-xs"
                            >
                              {status === "confirmed" ? "Confirmar" :
                                status === "completed" ? "Concluir" : "Cancelar"}
                            </button>
                          ))
                        }

                        {name === "Clientes" &&
  customerWhatsApp(row.phone, row.name) && (
    <a
      href={customerWhatsApp(row.phone, row.name) ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar pelo WhatsApp"
      className="inline-flex items-center gap-2 rounded-xl bg-[#168B49] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#11753D]"
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path d="M20.5 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.4-4.6a8.5 8.5 0 1 1 16.1-4.2Z" />
        <path d="M8 7.5c-2 3 3 8 6 8.5l2-2-3-1.5-1 1c-1.5-.7-2.5-1.7-3-3l1-1-1.5-2.5Z" />
      </svg>
      WhatsApp
    </a>
)}

{name === "Agenda" &&
  customerWhatsApp(row.customer_phone, row.customer_name) && (
    <a
      href={customerWhatsApp(
        row.customer_phone,
        row.customer_name
      ) ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp do agendamento"
      className="inline-flex items-center gap-2 rounded-lg bg-[#168B49] px-3 py-2 text-xs font-semibold text-white"
    >
      WhatsApp
    </a>
)}

{name === "Disponibilidade" && (
                          <button
                            disabled={saving}
                            onClick={() => {
                              if (window.confirm("Desbloquear esta data?")) {
                                void mutate({
                                  action: "date_unblock",
                                  date: row.blocked_date,
                                });
                              }
                            }}
                            className="rounded-lg border border-[#E9DFD5] px-3 py-2 text-xs"
                          >
                            Desbloquear
                          </button>
                        )}

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-5 text-xs text-[#796B60]">
          {filtered.length} registros exibidos · Limite de 200 por consulta
        </p>
      </section>
    </div>
  );
}



function PreviousAdminBusinessModule({
  name,
}: {
  name: string;
}) {
  if (name === "Clientes") {
    return <AdminCustomerCRM />;
  }

  return <OriginalAdminBusinessModule key={name} name={name} />;
}


export default function AdminBusinessModule({
  name,
}: {
  name: string;
}) {
  if (
    name === "Disponibilidade" ||
    name === "Financeiro" ||
    name === "Portfólio" ||
    name === "Avaliações" ||
    name === "Configurações"
  ) {
    return <AdminManagement key={name} name={name} />;
  }

  return (
    <PreviousAdminBusinessModule
      key={name}
      name={name}
    />
  );
}

