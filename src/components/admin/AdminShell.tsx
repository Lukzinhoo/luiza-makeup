"use client";
import AdminBusinessModule from "./AdminBusinessModule";


import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  UsersRound,
  Sparkles,
  Wallet,
  Images,
  Star,
  Settings,
  Clock,
  Menu,
  X,
  Globe,
} from "lucide-react";

import AdminLogoutButton from "./AdminLogoutButton";

const modules = [
  { name: "Visão geral", icon: LayoutDashboard },
  { name: "Agenda", icon: CalendarDays },
  { name: "Clientes", icon: UsersRound },
  { name: "Serviços", icon: Sparkles },
  { name: "Disponibilidade", icon: Clock },
  { name: "Financeiro", icon: Wallet },
  { name: "Portfólio", icon: Images },
  { name: "Avaliações", icon: Star },
  { name: "Configurações", icon: Settings },
];

export default function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("Visão geral");

  return (
    <div className="min-h-dvh bg-[#F7F2ED] text-[#49382E]">

      {open && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[265px] flex-col border-r border-[#E9DFD5] bg-[#FFFCF9] transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="relative border-b border-[#E9DFD5] px-6 py-8 text-center">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 lg:hidden"
          >
            <X size={20} />
          </button>

          <div className="relative mx-auto h-28 w-full max-w-[190px]">
  <Image
    src="/images/logo-transparent.png"
    alt="Luiza Gomes Makeup Art"
    fill
    sizes="190px"
    className="object-contain"
    priority
  />
</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-4 px-3 text-[10px] font-semibold tracking-[0.2em] text-[#A99A8D]">
            GERENCIAMENTO
          </p>

          <div className="space-y-1.5">
            {modules.map((item) => (
              <button
                type="button"
                key={item.name}
                aria-current={active === item.name ? "page" : undefined}
                onClick={() => {
                  setActive(item.name);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  active === item.name
                    ? "bg-[#EEE2D0] font-semibold text-[#94723D]"
                    : "text-[#796B60] hover:bg-[#F5EEE6]"
                }`}
              >
                <item.icon size={19} />
                {item.name}
              </button>
            ))}
          </div>
        </nav>

        <div className="space-y-4 border-t border-[#E9DFD5] p-5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 text-sm text-[#8C7968]"
          >
            <Globe size={18} />
            Visualizar site
          </a>

          <AdminLogoutButton />
        </div>
      </aside>

      <div className="lg:pl-[265px]">

        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E9DFD5] bg-[#FFFCF9]/95 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Abrir menu"
              onClick={() => setOpen(true)}
              className="rounded-lg border border-[#E9DFD5] p-2 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-[10px] font-medium tracking-[0.18em] text-[#A98B57]">
                PAINEL ADMINISTRATIVO
              </p>

              <p className="mt-1 text-sm font-semibold">
                {active}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">
                Luiza Gomes
              </p>
              <p className="text-xs text-[#A99A8D]">
                Proprietária
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEE2D0] font-serif text-[#A98B57]">
              LG
            </div>
          </div>
        </header>

        <main className="p-5 sm:p-8">

          {active === "Visão geral" ? (
    children
) : (
    <AdminBusinessModule key={active} name={active} />
)}

        </main>
      </div>
    </div>
  );
}


