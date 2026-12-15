import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/admin/session";

export const metadata: Metadata = {
  title: "Área administrativa | Luiza Gomes",
  robots: {
    index: false,
    follow: false,
  },
};

async function LoginContent() {
  const auth = await getAdminSession();

  if (auth) {
    redirect("/admin");
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="rounded-[28px] border border-white/80 bg-[#FFFCF8] p-7 shadow-[0_20px_80px_rgba(120,85,50,0.12)] sm:p-10">

        <div className="mb-8 text-center">
          <div className="font-serif text-6xl tracking-[-0.12em] text-[#B29460]">
            LG
          </div>

          <p className="mt-4 text-sm font-semibold tracking-[0.25em] text-[#544235]">
            LUIZA GOMES
          </p>

          <p className="mt-1 text-[9px] tracking-[0.4em] text-[#A58A69]">
            MAKEUP ART
          </p>
        </div>

        <div className="mb-7 border-t border-[#EADFD3] pt-7 text-center">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.25em] text-[#B29460]">
            ÁREA ADMINISTRATIVA
          </p>

          <h1 className="font-serif text-3xl text-[#49382E]">
            Bem-vinda, Luiza.
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#8C7968]">
            Acesse seu espaço de gerenciamento.
          </p>
        </div>

        <AdminLoginForm />
      </div>

      <p className="mt-7 text-center text-xs text-[#927D69]">
        © 2026 Luiza Gomes Makeup Art
      </p>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#F4E9DE] px-5 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#E3B9AC]/40 blur-[100px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#D8B984]/30 blur-[100px]"
      />

      <div className="relative z-10 flex w-full justify-center">
        <Suspense
          fallback={
            <p className="text-sm text-[#927D69]">
              Carregando...
            </p>
          }
        >
          <LoginContent />
        </Suspense>
      </div>
    </main>
  );
}
