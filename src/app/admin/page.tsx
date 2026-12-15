import type { Metadata } from "next";
import { Suspense } from "react";

import {
  CalendarDays,
  UsersRound,
  Clock,
  CheckCircle2,
  CircleCheck,
  Wallet,
  AlertCircle,
  CalendarClock,
} from "lucide-react";

import { requireAdmin } from "@/lib/admin/guard";
import { getDashboardData } from "@/lib/admin/dashboard";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Dashboard | Luiza Gomes Makeup Art",
  robots: {
    index: false,
    follow: false,
  },
};

function formatDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

async function DashboardContent() {
  const auth = await requireAdmin();

  const firstName = auth.user.name.split(" ")[0];

  const data = await getDashboardData().catch(() => {
    console.error("[ADMIN] Falha ao consultar dashboard.");
    return null;
  });

  const indicators = [
    {
      title: "Agendamentos",
      value: data?.appointments,
      description: "Total de solicitações",
      icon: CalendarDays,
      color: "#A98B57",
      background: "#F1E6D7",
    },
    {
      title: "Clientes",
      value: data?.customers,
      description: "Com reservas confirmadas ou concluídas",
      icon: UsersRound,
      color: "#A98B57",
      background: "#F1E6D7",
    },
    {
      title: "Pendentes",
      value: data?.pending,
      description: "Aguardando confirmação",
      icon: Clock,
      color: "#A87935",
      background: "#FAEDD8",
    },
    {
      title: "Confirmados",
      value: data?.confirmed,
      description: "Reservas confirmadas",
      icon: CheckCircle2,
      color: "#56816A",
      background: "#E5EFE7",
    },
    {
      title: "Concluídos",
      value: data?.completed,
      description: "Atendimentos realizados",
      icon: CircleCheck,
      color: "#56816A",
      background: "#E5EFE7",
    },
    {
      title: "Receita mensal",
      value: undefined,
      description: "Módulo financeiro em desenvolvimento",
      icon: Wallet,
      color: "#A98B57",
      background: "#F1E6D7",
    },
  ];

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1500px] space-y-7">

        <section className="relative overflow-hidden rounded-[28px] border border-[#E9DFD5] bg-gradient-to-r from-[#EEE0D0] to-[#F6E8E3] p-7 sm:p-10">

          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/50" />

          <div className="relative">

            <p className="text-[10px] font-semibold tracking-[0.25em] text-[#94723D]">
              SEU ESPAÇO DE GERENCIAMENTO
            </p>

            <h1 className="mt-4 font-serif text-4xl sm:text-5xl">
              Olá, {firstName}!
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#796B60]">
              Acompanhe seus atendimentos e gerencie seu negócio
              em um só lugar.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  data ? "bg-green-600" : "bg-amber-500"
                }`}
              />

              {data
                ? "Dados carregados do banco"
                : "Dados indisponíveis"}
            </div>

          </div>
        </section>

        {!data && (
          <div role="alert" className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={20} />
            Não foi possível carregar os dados.
            Atualize a página para tentar novamente.
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

          {indicators.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-6 shadow-sm transition hover:shadow-md"
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: item.background,
                  color: item.color,
                }}
              >
                <item.icon size={23} />
              </div>

              <p className="mt-5 text-sm font-medium text-[#796B60]">
                {item.title}
              </p>

              <p className="mt-2 font-serif text-4xl">
                {item.value === undefined
                  ? "—"
                  : item.value.toLocaleString("pt-BR")}
              </p>

              <p className="mt-3 text-xs text-[#8C7968]">
                {item.description}
              </p>

            </article>
          ))}

        </section>

        <section className="rounded-3xl border border-[#E9DFD5] bg-[#FFFCF9] p-5 sm:p-7">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-[#F1E6D7] p-3 text-[#A98B57]">
              <CalendarClock size={23} />
            </div>

            <div>
              <h2 className="font-serif text-2xl">
                Próximos atendimentos
              </h2>

              <p className="mt-1 text-xs text-[#8C7968]">
                Acompanhe suas próximas reservas.
              </p>
            </div>

          </div>

          {!data ? (
            <p className="mt-8 py-10 text-center text-sm text-[#8C7968]">
              Dados temporariamente indisponíveis.
            </p>
          ) : data.upcoming.length === 0 ? (

            <div className="mt-6 flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5D7C7] p-6 text-center">

              <CalendarDays
                size={40}
                className="mb-4 text-[#B29460]"
              />

              <p className="font-medium">
                Nenhum atendimento próximo
              </p>

              <p className="mt-2 text-xs text-[#8C7968]">
                As novas reservas aparecerão aqui.
              </p>

            </div>

          ) : (

            <div className="mt-6 space-y-3">

              {data.upcoming.map((appointment) => (

                <article
                  key={appointment.id}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E9DFD5] p-4"
                >

                  <div className="min-w-[90px] rounded-xl bg-[#F5ECE1] p-3 text-center">

                    <p className="font-semibold text-[#94723D]">
                      {appointment.time}
                    </p>

                    <p className="mt-1 text-xs text-[#796B60]">
                      {formatDate(appointment.date)}
                    </p>

                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="break-words font-medium">
                      {appointment.customer}
                    </p>

                    <p className="mt-1 break-words text-xs text-[#8C7968]">
                      {appointment.service}
                    </p>

                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                      appointment.status === "confirmed"
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {appointment.status === "confirmed"
                      ? "Confirmado"
                      : "Pendente"}
                  </span>

                </article>

              ))}

            </div>

          )}

        </section>

        <footer className="py-4 text-center text-xs text-[#8C7968]">
          Luiza Gomes Makeup Art · Desenvolvido por ASTA Web Studio
        </footer>

      </div>
    </AdminShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7F2ED] text-sm text-[#A98B57]">
          Carregando painel...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
