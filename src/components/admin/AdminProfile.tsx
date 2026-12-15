"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { UserRound, Camera, MessageCircle, Save } from "lucide-react";

function formatPhone(value: string) {
  let digits = value.replace(/\D/g, "");

  if (digits.length > 11 && digits.startsWith("55")) {
    digits = digits.slice(2);
  }

  digits = digits.slice(0, 11);

  if (digits.length <= 2) return digits;

  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);

  if (number.length <= 5) {
    return `(${ddd}) ${number}`;
  }

  const split = number.length === 9 ? 5 : 4;

  return `(${ddd}) ${number.slice(0, split)}-${number.slice(split)}`;
}

const initial = {
  name: "",
  biography: "",
  instagram: "",
  whatsapp: "",
  photo: "",
  message: "",
};

export default function AdminProfile() {
  const [profile, setProfile] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/public/profile", { cache: "no-store" })
      .then(async res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(data => setProfile({ ...initial, ...data }))
      .catch(() => {
        setFailed(true);
        setFeedback("Não foi possível carregar o perfil.");
      })
      .finally(() => setLoading(false));
  }, []);

  function update(key: keyof typeof initial, value: string) {
    setProfile(old => ({ ...old, [key]: value }));
  }

  async function upload(file?: File) {
    if (!file) return;

    setUploading(true);
    setFeedback("");

    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 15 * 1024 * 1024
      ) {
        throw new Error("Selecione uma foto JPG, PNG ou WebP de até 15 MB.");
      }

      const bitmap = await createImageBitmap(file);

      try {
        const scale = Math.min(
          1, 900 / Math.max(bitmap.width, bitmap.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));

        const ctx = canvas.getContext("2d");

        if (!ctx) throw new Error("Falha ao processar a foto.");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        for (const quality of [0.8, 0.6, 0.4]) {
          const photo = canvas.toDataURL("image/jpeg", quality);

          if (photo.length < 600000) {
            update("photo", photo);
            return;
          }
        }

        throw new Error("Foto muito grande.");
      } finally {
        bitmap.close();
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Erro na foto.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (saving || uploading || failed) return;

    setSaving(true);
    setFeedback("");

    try {
      const res = await fetch("/api/admin/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setFeedback("Perfil atualizado com sucesso!");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  const input =
    "mt-2 w-full rounded-xl border border-[#E9DFD5] bg-white p-3 text-sm outline-none focus:border-[#B29460]";

  const card =
    "rounded-2xl border border-[#E9DFD5] bg-[#FFFCF9] p-5 space-y-4";

  if (loading) return <p>Carregando perfil...</p>;

  return (
    <section className="space-y-5 text-[#49382E]">
      <header>
        <h2 className="font-serif text-3xl">Perfil profissional</h2>
        <p className="mt-2 text-sm text-[#796B60]">
          Personalize as informações exibidas para suas clientes.
        </p>
      </header>

      <article className={card}>
        <h3 className="flex items-center gap-2 font-semibold">
          <UserRound size={20} /> Conheça a Luiza
        </h3>

        <div className="flex flex-col items-center gap-3">
          {profile.photo ? (
            <img
              src={profile.photo}
              alt="Foto profissional"
              className="h-28 w-28 rounded-full object-cover"
            />
          ) : (
            <div className="grid h-28 w-28 place-items-center rounded-full bg-[#EEE2D0]">
              <UserRound size={45} />
            </div>
          )}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={e => void upload(e.target.files?.[0])}
            className="max-w-full text-sm"
          />

          {profile.photo && (
            <button
              type="button"
              onClick={() => update("photo", "")}
              className="text-sm text-red-700"
            >
              Remover foto
            </button>
          )}
        </div>

        <label className="block text-sm">
          Nome profissional
          <input
            className={input}
            maxLength={100}
            value={profile.name}
            onChange={e => update("name", e.target.value)}
          />
        </label>

        <label className="block text-sm">
          Sobre mim
          <textarea
            className={input}
            rows={6}
            maxLength={3000}
            value={profile.biography}
            onChange={e => update("biography", e.target.value)}
          />
        </label>
      </article>

      <article className={card}>
        <h3 className="flex items-center gap-2 font-semibold">
          <Camera size={20} /> Instagram
        </h3>

        <label className="block text-sm">
          Usuário do Instagram
          <input
            className={input}
            placeholder="@seuinstagram"
            value={profile.instagram}
            onChange={e => update("instagram", e.target.value)}
          />
        </label>
      </article>

      <article className={card}>
        <h3 className="flex items-center gap-2 font-semibold">
          <MessageCircle size={20} /> Entre em contato
        </h3>

        <label className="block text-sm">
          WhatsApp profissional
          <input
            className={input}
            type="tel"
            placeholder="(81) 91111-1111"
            value={formatPhone(profile.whatsapp)}
            onChange={e => update("whatsapp", formatPhone(e.target.value))}
          />
        </label>

        <label className="block text-sm">
          Mensagem inicial do WhatsApp
          <textarea
            className={input}
            rows={4}
            maxLength={500}
            value={profile.message}
            onChange={e => update("message", e.target.value)}
          />
        </label>
      </article>

      {feedback && <p role="status" className="text-sm">{feedback}</p>}

      <button
        type="button"
        onClick={() => void save()}
        disabled={saving || uploading || failed}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#94723D] p-4 font-semibold text-white disabled:opacity-50"
      >
        <Save size={18} />
        {uploading ? "Processando foto..." :
          saving ? "Salvando..." : "Salvar alterações"}
      </button>
    </section>
  );
}

