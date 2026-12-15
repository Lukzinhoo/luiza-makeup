"use client";

import { useState } from "react";
import { LogOut, LoaderCircle } from "lucide-react";

export default function AdminLogoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/auth/logout",
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (!response.ok) {
        throw new Error("Falha no logout.");
      }

      window.location.replace("/admin/login");

    } catch {
      setError("Não foi possível sair. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="flex items-center gap-2 rounded-xl border border-[#E5D7C7] bg-white px-4 py-3 text-sm text-[#795F49] transition hover:bg-[#F5EDE4] disabled:opacity-60"
      >
        {loading
          ? <LoaderCircle size={17} className="animate-spin" />
          : <LogOut size={17} />
        }
        Sair
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
