"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "/api/admin/auth/login",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(
          data.message ||
          "Não foi possível acessar o painel."
        );
        return;
      }

      setPassword("");
      window.location.replace("/admin");

    } catch {
      setError(
        "Não foi possível conectar. Tente novamente."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      <div className="space-y-2">
        <label
          htmlFor="admin-email"
          className="text-sm font-medium text-[#655449]"
        >
          E-mail
        </label>

        <div className="flex items-center gap-3 rounded-xl border border-[#E6D9CB] bg-white px-4 focus-within:border-[#B29460] focus-within:ring-2 focus-within:ring-[#B29460]/15">
          <Mail
            size={18}
            className="shrink-0 text-[#B29460]"
          />

          <input
            id="admin-email"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Digite seu e-mail"
            maxLength={254}
            disabled={loading}
            required
            className="h-13 w-full min-w-0 bg-transparent text-sm text-[#49382E] outline-none placeholder:text-[#A99B90]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="admin-password"
          className="text-sm font-medium text-[#655449]"
        >
          Senha
        </label>

        <div className="flex items-center gap-3 rounded-xl border border-[#E6D9CB] bg-white px-4 focus-within:border-[#B29460] focus-within:ring-2 focus-within:ring-[#B29460]/15">
          <LockKeyhole
            size={18}
            className="shrink-0 text-[#B29460]"
          />

          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Digite sua senha"
            disabled={loading}
            required
            maxLength={72}
            className="h-13 w-full min-w-0 bg-transparent text-sm text-[#49382E] outline-none placeholder:text-[#A99B90]"
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword(!showPassword)
            }
            aria-label={
              showPassword
                ? "Ocultar senha"
                : "Mostrar senha"
            }
            aria-pressed={showPassword}
            className="shrink-0 text-[#9A8068]"
          >
            {showPassword
              ? <EyeOff size={18} />
              : <Eye size={18} />
            }
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#A98B57] text-sm font-semibold text-white transition hover:bg-[#927442] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
            Autenticando...
          </>
        ) : (
          <>
            Acessar meu painel
            <ArrowRight size={18} />
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-2 text-xs text-[#8C7968]">
        <ShieldCheck size={15} />
        Ambiente administrativo seguro
      </div>
    </form>
  );
}
