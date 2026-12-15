"use client";
import AdminProfile from "./AdminProfile";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  CalendarDays, Wallet, Images, Star, Settings,
  Plus, Pencil, Trash2, RefreshCw, X,
  ChevronLeft, ChevronRight, Upload,
} from "lucide-react";

type Row = Record<string, string | number | null>;

const sections = {
  Disponibilidade: "disponibilidade",
  Financeiro: "financeiro",
  Portfólio: "portfolio",
  Avaliações: "avaliacoes",
  Configurações: "configuracoes",
} as const;

type Section = keyof typeof sections;

const card =
  "rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-5";

const input =
  "mt-1 w-full rounded-xl border border-[#E9DFD5] bg-white px-4 py-3 text-sm outline-none focus:border-[#B29460]";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#94723D] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";

const secondary =
  "inline-flex items-center gap-2 rounded-xl border border-[#E9DFD5] bg-white px-3 py-2 text-sm";

const money = (value: number) =>
  (value / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function localDate() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Recife",
  }).format(new Date());
}

async function compressImage(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15 * 1024 * 1024
  ) {
    throw new Error("Selecione uma imagem JPG, PNG ou WebP de até 15 MB.");
  }

  const bitmap = await createImageBitmap(file);

  try {
    const scale = Math.min(
      1,
      1000 / Math.max(bitmap.width, bitmap.height)
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("Falha ao processar imagem.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.8, 0.65, 0.5, 0.35]) {
      const result = canvas.toDataURL("image/jpeg", quality);

      if (result.length < 600000) return result;
    }

    throw new Error("A imagem continua muito grande.");
  } finally {
    bitmap.close();
  }
}

export default function AdminManagement({
  name,
}: {
  name: Section;
}) {
  const section = sections[name];

  const [rows, setRows] = useState<Row[]>([]);
  const [appointments, setAppointments] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [period, setPeriod] = useState("");
  const [month, setMonth] = useState("");
  const [image, setImage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch(
          `/api/admin/management?section=${section}`,
          { cache: "no-store", signal: controller.signal }
        );

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        if (!controller.signal.aborted) {
          setRows(data.rows);
          setAppointments(data.appointments);
          setMonth(old => old || localDate().slice(0, 7));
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
  }, [section, version]);

  function refresh() {
    setError("");
    setLoading(true);
    setVersion(v => v + 1);
  }

  function open(row: Row = {}) {
    setError("");
    setEditing(row);
    setImage(String(row.image_url ?? ""));
  }

  async function mutate(payload: object) {
    const res = await fetch("/api/admin/management", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section, ...payload }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || uploading) return;

    const form = new FormData(event.currentTarget);

    const payload: Record<string, unknown> =
      Object.fromEntries(form.entries());

    if (editing?.id) payload.id = editing.id;

    if (section === "financeiro") {
      payload.amount_cents =
        Math.round(Number(payload.amount) * 100);
    }

    if (section === "portfolio") {
      payload.image_url = image;
    }

    if (
      section === "portfolio" ||
      section === "avaliacoes"
    ) {
      payload.is_published =
        form.has("is_published") ? 1 : 0;
    }

    for (const key of [
      "rating", "duration_minutes", "buffer_minutes",
      "interval_minutes", "max_bookings_per_day",
      "hold_minutes",
    ]) {
      if (key in payload) payload[key] = Number(payload[key]);
    }

    setSaving(true);
    setError("");

    try {
      await mutate({ ...payload, action: "save" });

      setEditing(null);
      refresh();

    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Row) {
    if (saving || !window.confirm("Deseja excluir este registro?")) return;

    setSaving(true);

    try {
      await mutate({ action: "delete", id: row.id });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao excluir.");
    } finally {
      setSaving(false);
    }
  }

  function field(
    label: string,
    key: string,
    type = "text",
    fallback: string | number = "",
    required = true
  ) {
    return (
      <label className="block text-sm">
        {label}
        <input
          name={key}
          type={type}
          defaultValue={String(editing?.[key] ?? fallback)}
          required={required}
          step={type === "number" ? "1" : undefined}
          className={input}
        />
      </label>
    );
  }

  const filtered = section === "financeiro" && period
    ? rows.filter(row => String(row.entry_date).startsWith(period))
    : rows;

  const income = filtered
    .filter(row => row.type === "income")
    .reduce((sum, row) => sum + Number(row.amount_cents), 0);

  const expense = filtered
    .filter(row => row.type === "expense")
    .reduce((sum, row) => sum + Number(row.amount_cents), 0);

  const paymentTotals = Object.entries(
    filtered
      .filter(row => row.type === "income")
      .reduce<Record<string, number>>((totals, row) => {
        const method = String(
          row.payment_method || "Não informado"
        );

        totals[method] =
          (totals[method] ?? 0) + Number(row.amount_cents);

        return totals;
      }, {})
  ).sort((a, b) => b[1] - a[1]);

  const average = rows.length
    ? rows.reduce((sum, row) => sum + Number(row.rating), 0) / rows.length
    : 0;

  const [year, monthNumber] = month.split("-").map(Number);

  const days = month
    ? new Date(year, monthNumber, 0).getDate()
    : 0;

  const offset = month
    ? new Date(year, monthNumber - 1, 1).getDay()
    : 0;

  function changeMonth(delta: number) {
    const value = new Date(year, monthNumber - 1 + delta, 1);

    setMonth(
      `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`
    );
  }

  const Icon = {
    Disponibilidade: CalendarDays,
    Financeiro: Wallet,
    Portfólio: Images,
    Avaliações: Star,
    Configurações: Settings,
  }[name];

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 text-[#49382E]">

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#94723D]">
            LUIZA GOMES MAKEUP ART
          </p>

          <h1 className="mt-2 flex items-center gap-3 font-serif text-4xl">
            <Icon className="text-[#94723D]" />
            {name}
          </h1>
        </div>

        <div className="flex gap-2">
          <button onClick={refresh} className={secondary}>
            <RefreshCw size={17} /> Atualizar
          </button>

          <button
            onClick={() => open(
              section === "configuracoes" ? rows[0] ?? {} : {}
            )}
            disabled={loading}
            className={primary}
          >
            {section === "configuracoes"
              ? <Pencil size={17} />
              : <Plus size={17} />}
            {section === "configuracoes"
              ? "Editar configurações"
              : "Adicionar"}
          </button>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
          {error}
        </p>
      )}

      {loading && <p>Carregando informações...</p>}

      {!loading && section === "financeiro" && (
        <>
          <label className="block text-sm">
            Filtrar por mês
            <input type="month" value={period}
              onChange={e => setPeriod(e.target.value)}
              className={input} />
          </label>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              ["Receitas", income, "#168B49"],
              ["Despesas", expense, "#B45353"],
              ["Saldo do período", income - expense, "#94723D"],
            ].map(([label, value, color]) => (
              <article key={String(label)} className={card}>
                <p className="text-sm">{label}</p>
                <p className="mt-3 font-serif text-3xl"
                  style={{ color: String(color) }}>
                  {money(Number(value))}
                </p>
              </article>
            ))}
          </section>

          <section className={card}>
  <h2 className="mb-5 font-serif text-2xl">
    Recebimentos por forma de pagamento
  </h2>

  {paymentTotals.length === 0 && (
    <p className="text-sm text-[#796B60]">
      Nenhum recebimento no período.
    </p>
  )}

  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {paymentTotals.map(([method, value]) => (
      <article
        key={method}
        className="rounded-2xl border border-[#E9DFD5] bg-white p-4"
      >
        <Wallet size={20} className="text-[#94723D]" />

        <p className="mt-3 text-sm">{method}</p>

        <p className="mt-2 font-serif text-2xl">
          {money(value)}
        </p>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#EEE5DA]">
          <div
            className="h-full rounded-full bg-[#B29460]"
            style={{
              width: `${value / Math.max(income, 1) * 100}%`,
            }}
          />
        </div>

        <p className="mt-2 text-xs text-[#796B60]">
          {(value / Math.max(income, 1) * 100).toFixed(1)}% dos recebimentos
        </p>
      </article>
    ))}
  </div>
</section>
<section className={card}>
            <h2 className="mb-5 font-serif text-2xl">
              Receitas e despesas
            </h2>

            {[
              ["Receitas", income, "#168B49"],
              ["Despesas", expense, "#B45353"],
            ].map(([label, value, color]) => (
              <div key={String(label)} className="mb-5">
                <p className="mb-2 flex justify-between text-sm">
                  <span>{label}</span>
                  <strong>{money(Number(value))}</strong>
                </p>
                <div className="h-4 overflow-hidden rounded-full bg-[#EEE5DA]">
                  <div className="h-full rounded-full"
                    style={{
                      background: String(color),
                      width: `${Number(value) / Math.max(income, expense, 1) * 100}%`,
                    }} />
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      {!loading && section === "disponibilidade" && (
        <section className={card}>
          <div className="mb-5 flex items-center justify-between">
            <button aria-label="Mês anterior"
              onClick={() => changeMonth(-1)}>
              <ChevronLeft />
            </button>

            <h2 className="font-serif text-xl">
              {month ? `${month.slice(5)}/${month.slice(0, 4)}` : ""}
            </h2>

            <button aria-label="Próximo mês"
              onClick={() => changeMonth(1)}>
              <ChevronRight />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
              .map(day => (
                <span key={day} className="py-2 text-center text-xs">
                  {day}
                </span>
              ))}

            {Array.from({ length: offset }, (_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {Array.from({ length: days }, (_, i) => {
              const day = `${month}-${String(i + 1).padStart(2, "0")}`;

              const blocked = rows.find(row => row.blocked_date === day);

              const count = appointments.filter(row =>
                row.booking_date === day &&
                ["pending", "confirmed"].includes(String(row.status))
              ).length;

              return (
                <button
                  key={day}
                  title={`${day}: ${count} agendamentos`}
                  onClick={() => open(blocked ?? { blocked_date: day })}
                  className={`min-h-14 rounded-xl border p-2 text-sm ${
                    blocked
                      ? "border-red-200 bg-red-50 text-red-800"
                      : count
                        ? "border-[#D9C6A5] bg-[#EEE2D0]"
                        : "border-[#E9DFD5] bg-white"
                  }`}
                >
                  {i + 1}
                  {count > 0 && (
                    <span className="block text-[10px]">
                      {count} reserva(s)
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-5 text-xs text-[#796B60]">
            Vermelho: data bloqueada. Dourado: data com reservas.
            Selecione um dia para gerenciar seu bloqueio.
          </p>
        </section>
      )}

      {!loading && section === "avaliacoes" && (
        <section className={card}>
          <Star className="text-[#B29460]" fill="#B29460" />
          <p className="mt-3 font-serif text-4xl">
            {rows.length ? average.toFixed(1) : "—"} / 5
          </p>
          <p className="mt-2 text-sm">
            {rows.length} avaliações cadastradas
          </p>
        </section>
      )}

      {!loading && section === "configuracoes" && rows[0] && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Abertura", "opening_time"],
            ["Último horário", "last_start_time"],
            ["Duração em minutos", "duration_minutes"],
            ["Intervalo entre clientes", "buffer_minutes"],
            ["Intervalo dos horários", "interval_minutes"],
            ["Limite diário", "max_bookings_per_day"],
            ["Reserva temporária (min)", "hold_minutes"],
            ["Fuso horário", "timezone"],
          ].map(([label, key]) => (
            <article key={key} className={card}>
              <p className="text-sm text-[#796B60]">{label}</p>
              <p className="mt-3 font-serif text-2xl">
                {String(rows[0][key] ?? "—")}
              </p>
            </article>
          ))}
        </section>
      )}

      {!loading && section !== "configuracoes" && (
        <section className={`grid gap-4 ${
          section === "portfolio" ? "sm:grid-cols-2 xl:grid-cols-3" : ""
        }`}>
          {filtered.length === 0 && (
            <div className={card}>Nenhum registro encontrado.</div>
          )}

          {filtered.map(row => (
            <article key={String(row.id)} className={card}>

              {section === "portfolio" && (
                <img
                  src={String(row.image_url)}
                  alt={String(row.title)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mb-4 aspect-[4/5] w-full rounded-xl object-cover"
                />
              )}

              <h2 className="font-semibold">
                {String(
                  row.title ?? row.customer_name ??
                  row.description ?? row.blocked_date ?? ""
                )}
              </h2>

              {section === "financeiro" && (
                <div className="mt-3 space-y-1">
                  <p className={`font-serif text-2xl ${
                    row.type === "income" ? "text-green-700" : "text-red-700"
                  }`}>
                    {row.type === "income" ? "+" : "-"}
                    {money(Number(row.amount_cents))}
                  </p>
                  <p className="text-sm">{row.entry_date}</p>
                  <p className="text-sm">{row.payment_method}</p>
                </div>
              )}

              {section === "disponibilidade" && (
                <p className="mt-2 text-sm">{row.reason}</p>
              )}

              {section === "avaliacoes" && (
                <>
                  <p className="mt-3 text-[#B29460]">
                    {"★".repeat(Number(row.rating))}
                    {"☆".repeat(5 - Number(row.rating))}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {row.message}
                  </p>
                </>
              )}

              {["portfolio", "avaliacoes"].includes(section) && (
                <p className="mt-3 text-xs font-semibold">
                  {Number(row.is_published) === 1
                    ? "Publicado no site"
                    : "Não publicado"}
                </p>
              )}

              <div className="mt-4 flex gap-2">
                <button onClick={() => open(row)} className={secondary}>
                  <Pencil size={15} /> Editar
                </button>

                <button
                  disabled={saving}
                  onClick={() => void remove(row)}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  <Trash2 size={15} />
                  {section === "disponibilidade" ? "Desbloquear" : "Excluir"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && section === "configuracoes" && (
        <AdminProfile />
      )}

      {editing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true"
            aria-label={`Gerenciar ${name}`}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFCF9] p-6 shadow-xl">

            <header className="mb-5 flex items-center justify-between">
              <h2 className="font-serif text-2xl">{name}</h2>

              <button aria-label="Fechar"
                onClick={() => setEditing(null)}>
                <X />
              </button>
            </header>

            {error && (
              <p role="alert" className="mb-4 text-sm text-red-700">
                {error}
              </p>
            )}

            <form onSubmit={save} className="space-y-4">

              {section === "disponibilidade" && (
                <>
                  {field("Data", "blocked_date", "date")}
                  {field("Motivo", "reason", "text", "", false)}
                  <p className="text-xs text-[#796B60]">
                    O bloqueio impede novas reservas, mas não cancela
                    agendamentos existentes.
                  </p>
                </>
              )}

              {section === "financeiro" && (
                <>
                  <label className="block text-sm">
                    Tipo
                    <select name="type" className={input}
                      defaultValue={String(editing.type ?? "income")}>
                      <option value="income">Receita</option>
                      <option value="expense">Despesa</option>
                    </select>
                  </label>

                  {field("Descrição", "description")}

                  <label className="block text-sm">
                    Valor em reais
                    <input name="amount" type="number" min="0.01"
                      step="0.01" required
                      defaultValue={Number(editing.amount_cents ?? 0) / 100 || ""}
                      className={input} />
                  </label>

                  {field("Data", "entry_date", "date")}
                  {field("Categoria", "category", "text", "", false)}

                  <label className="block text-sm">
                    Forma de pagamento
                    <select name="payment_method" className={input}
                      defaultValue={String(editing.payment_method ?? "Pix")}>
                      {["Pix", "Dinheiro", "Cartão de crédito",
                        "Cartão de débito", "Transferência", "Outro"]
                        .map(method => (
                          <option key={method}>{method}</option>
                        ))}
                    </select>
                  </label>

                  <label className="block text-sm">
                    Agendamento vinculado
                    <select name="appointment_id" className={input}
                      defaultValue={String(editing.appointment_id ?? "")}>
                      <option value="">Sem vínculo</option>
                      {appointments.map(item => (
                        <option key={String(item.id)} value={String(item.id)}>
                          {item.customer_name} - {item.booking_date}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {section === "portfolio" && (
                <>
                  {field("Título", "title")}
                  {field("Descrição", "description", "text", "", false)}

                  {image && (
                    <img src={image} alt="Prévia da imagem"
                      className="max-h-64 w-full rounded-xl object-contain" />
                  )}

                  <label className="block rounded-xl border border-dashed border-[#B29460] p-4 text-sm">
                    <Upload className="mb-2" size={20} />
                    Selecionar foto

                    <input type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="mt-3 block w-full text-xs"
                      onChange={async e => {
                        const file = e.target.files?.[0];

                        if (!file) return;

                        setUploading(true);

                        try {
                          setImage(await compressImage(file));
                          setError("");
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Falha na imagem.");
                        } finally {
                          setUploading(false);
                        }
                      }} />
                  </label>

                  <label className="block text-sm">
                    Ou endereço HTTPS da imagem
                    <input type="url"
                      value={image.startsWith("data:") ? "" : image}
                      onChange={e => setImage(e.target.value)}
                      className={input} />
                  </label>
                </>
              )}

              {section === "avaliacoes" && (
                <>
                  {field("Nome da cliente", "customer_name")}

                  <label className="block text-sm">
                    Depoimento
                    <textarea name="message" required rows={5}
                      maxLength={2000}
                      defaultValue={String(editing.message ?? "")}
                      className={input} />
                  </label>

                  <label className="block text-sm">
                    Avaliação
                    <select name="rating" className={input}
                      defaultValue={String(editing.rating ?? 5)}>
                      {[5, 4, 3, 2, 1].map(rating => (
                        <option key={rating} value={rating}>
                          {"★".repeat(rating)} ({rating})
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {["portfolio", "avaliacoes"].includes(section) && (
                <label className="flex items-center gap-3 rounded-xl bg-[#F0E7DA] p-4 text-sm">
                  <input type="checkbox" name="is_published"
                    defaultChecked={Number(editing.is_published ?? 0) === 1} />
                  Publicar no site público
                </label>
              )}

              {section === "configuracoes" && (
                <>
                  {field("Horário de abertura", "opening_time", "time", "08:00")}
                  {field("Último horário", "last_start_time", "time", "20:00")}
                  {field("Duração do atendimento", "duration_minutes", "number", 90)}
                  {field("Intervalo entre clientes", "buffer_minutes", "number", 30)}
                  {field("Intervalo dos horários", "interval_minutes", "number", 30)}
                  {field("Máximo de reservas por dia", "max_bookings_per_day", "number", 2)}
                  {field("Tempo da reserva temporária", "hold_minutes", "number", 10)}
                </>
              )}

              <button
                disabled={saving || uploading}
                className={primary + " w-full"}
              >
                {uploading ? "Processando imagem..." :
                  saving ? "Salvando..." : "Salvar alterações"}
              </button>

            </form>
          </section>
        </div>
      )}
    </div>
  );
}


