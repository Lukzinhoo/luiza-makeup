"use client";

import { Sparkles, CalendarDays } from "lucide-react";
import { usePublicContent } from "../hooks/usePublicContent";

function money(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function ServiceCatalog({
  onSchedule,
}: {
  onSchedule: (service: string) => void;
}) {
  const { data, error, loading } = usePublicContent();

  const services = data?.services ?? [];

  return (
    <div className="catalog">
      <p className="catalog-intro">
        Conheça os serviços e escolha a maquiagem
        ideal para sua ocasião.
      </p>

      {loading && <p>Carregando serviços...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && services.length === 0 && (
        <p>Nenhum serviço disponível no momento.</p>
      )}

      {services.map((service, index) => (
        <article className="catalog-card" key={service.id}>
          <div className="catalog-card-header">
            <span className="catalog-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <Sparkles size={18} />
          </div>

          <h3>{service.name}</h3>

          <p>{service.description}</p>

          <div className="catalog-price">
            <span>Valor do serviço</span>
            <strong>
              {money(service.min_price_cents)}
              {service.max_price_cents !== service.min_price_cents &&
                ` – ${money(service.max_price_cents)}`}
              {service.name === "Maquiagem Artística" ? "+" : ""}
            </strong>
          </div>

          {service.name === "Maquiagem Artística" && (
            <small className="catalog-note">
              Valor varia conforme a complexidade.
            </small>
          )}

          <button
            className="catalog-schedule"
            onClick={() => onSchedule(service.name)}
          >
            <CalendarDays size={17} />
            Agendar maquiagem
          </button>
        </article>
      ))}

      <div className="catalog-info">
        <Sparkles size={18} />
        <p>
          Atendimento realizado no local
          escolhido pela cliente.
        </p>
      </div>
    </div>
  );
}

