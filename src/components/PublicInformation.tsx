"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

import {
  CalendarDays,
  Brush,
  MapPin,
  CheckCircle2,
  Camera,
  MessageCircle,
  UserRound,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";

import { publicProfile } from "../lib/public-profile";

export default function PublicInformation({
  type,
  onSchedule,
}: {
  type: string;
  onSchedule: () => void;
}) {
  const [profile, setProfile] = useState(publicProfile);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/public/profile", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) return;

        const data = await res.json();

        if (!controller.signal.aborted) {
          setProfile({ ...publicProfile, ...data });
        }
      } catch {
        // Mantem as informacoes padrao se a API estiver indisponivel.
      }
    }

    void load();

    const timer = window.setInterval(load, 15000);

    window.addEventListener("focus", load);

    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, []);

  if (type === "Como funciona") {
    const steps = [
      {
        icon: Brush,
        title: "Escolha sua maquiagem",
        text: "Confira os serviços e escolha a maquiagem ideal para sua ocasião.",
      },
      {
        icon: CalendarDays,
        title: "Reserve seu horário",
        text: "Consulte a disponibilidade e selecione a data e o horário.",
      },
      {
        icon: MapPin,
        title: "Informe o local",
        text: "Preencha seus dados e o endereço onde deseja ser atendida.",
      },
      {
        icon: CheckCircle2,
        title: "Aguarde a confirmação",
        text: "Sua solicitação será encaminhada para a Luiza confirmar o atendimento.",
      },
      {
        icon: Sparkles,
        title: "Seu momento de beleza",
        text: "Receba seu atendimento no local combinado.",
      },
    ];

    return (
      <div className="public-information">
        <p className="public-intro">
          Uma experiência de beleza com conforto,
          praticidade e cuidado em cada detalhe.
        </p>

        {steps.map((step, index) => (
          <article className="public-step" key={step.title}>
            <div className="public-icon">
              <step.icon size={22} strokeWidth={1.6} />
            </div>

            <div>
              <small>ETAPA {String(index + 1).padStart(2, "0")}</small>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </article>
        ))}

        <button className="public-action" onClick={onSchedule}>
          <CalendarDays size={19} />
          Agendar meu horário
        </button>
      </div>
    );
  }

  if (type === "Conheça a Luiza") {
    return (
      <div className="public-information">
        <div className="public-profile">
          <div className="public-avatar">
            {profile.photo ? (
  <img
    src={profile.photo}
    alt={profile.name}
    className="public-professional-photo"
  />
) : (
  <UserRound size={48} strokeWidth={1.2} />
)}
          </div>

          <span>BEAUTY & MAKEUP</span>

          <h3>{profile.name}</h3>
          <p>Makeup Artist</p>
        </div>

        <article className="public-panel">
          <h3>Beleza em cada detalhe</h3>
          <p>{profile.biography}</p>
        </article>

        <article className="public-panel">
          <h3>Uma experiência personalizada</h3>
          <p>
            Atendimento no local escolhido pela cliente,
            com uma maquiagem pensada para cada ocasião.
          </p>
        </article>

        <button className="public-action" onClick={onSchedule}>
          <CalendarDays size={19} />
          Agende sua maquiagem
        </button>
      </div>
    );
  }

  if (type === "Siga no Instagram") {
    return (
      <div className="public-information">
        <div className="public-profile">
          <div className="public-avatar">
            <Camera size={42} strokeWidth={1.5} />
          </div>

          <h3>{profile.brand}</h3>

          <p>
            Acompanhe os trabalhos, novidades
            e inspirações de maquiagem.
          </p>
        </div>

        {profile.instagram ? (
          <a
            className="public-action"
            href={`https://www.instagram.com/${profile.instagram}/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Camera size={20} />
            Acessar Instagram
            <ArrowUpRight size={17} />
          </a>
        ) : (
          <p className="public-intro">
            Perfil profissional ainda não configurado.
          </p>
        )}
      </div>
    );
  }

  if (type === "Entre em contato") {
    return (
      <div className="public-information">
        <div className="public-profile">
          <div className="public-avatar">
            <MessageCircle size={42} strokeWidth={1.5} />
          </div>

          <h3>Vamos conversar?</h3>

          <p>
            Tire suas dúvidas sobre serviços,
            valores e atendimentos.
          </p>
        </div>

        {profile.whatsapp ? (
          <a
            className="public-action"
            href={`https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(profile.message)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={20} />
            Conversar pelo WhatsApp
          </a>
        ) : (
          <p className="public-intro">
            WhatsApp profissional ainda não configurado.
          </p>
        )}

        <button className="public-secondary" onClick={onSchedule}>
          <CalendarDays size={19} />
          Consultar horários disponíveis
        </button>
      </div>
    );
  }

  return null;
}


