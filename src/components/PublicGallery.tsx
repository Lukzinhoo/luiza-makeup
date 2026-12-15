"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Camera, Star, X, ZoomIn, Quote } from "lucide-react";
import {
  usePublicContent,
  type PublicPortfolio,
} from "../hooks/usePublicContent";

export default function PublicGallery({
  type,
}: {
  type: "portfolio" | "testimonials";
}) {
  const { data, error, loading } = usePublicContent();

  const [selected, setSelected] =
    useState<PublicPortfolio | null>(null);

  if (loading) {
    return <p className="public-intro">Carregando...</p>;
  }

  if (error) return <p role="alert">{error}</p>;

  if (type === "portfolio") {
    const items = data?.portfolio ?? [];

    return (
      <div className="public-information">
        <p className="public-intro">
          Conheça os trabalhos e inspire-se
          para sua próxima maquiagem.
        </p>

        {items.length === 0 && (
          <div className="public-empty">
            <Camera size={36} strokeWidth={1.3} />
            <h3>Novidades em breve</h3>
            <p>Novos trabalhos serão publicados aqui.</p>
          </div>
        )}

        <div className="public-gallery-grid">
          {items.map(item => (
            <article className="public-gallery-card" key={item.id}>
              <button
                type="button"
                className="public-gallery-image"
                aria-label={`Ampliar ${item.title}`}
                onClick={() => setSelected(item)}
              >
                <img
                  src={item.image_url}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />

                <span><ZoomIn size={18} /></span>
              </button>

              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
            </article>
          ))}
        </div>

        {selected && (
          <div
            className="public-lightbox"
            onClick={() => setSelected(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label={selected.title}
              onClick={event => event.stopPropagation()}
              onKeyDown={event => {
                if (event.key === "Escape") setSelected(null);
              }}
            >
              <button
                autoFocus
                type="button"
                aria-label="Fechar imagem"
                onClick={() => setSelected(null)}
              >
                <X size={24} />
              </button>

              <img
                src={selected.image_url}
                alt={selected.title}
                referrerPolicy="no-referrer"
              />

              <h3>{selected.title}</h3>
            </section>
          </div>
        )}
      </div>
    );
  }

  const items = data?.testimonials ?? [];

  const average = items.length
    ? items.reduce((sum, item) => sum + item.rating, 0) / items.length
    : 0;

  return (
    <div className="public-information">
      <p className="public-intro">
        Experiências compartilhadas por nossas clientes.
      </p>

      {items.length > 0 && (
        <div className="public-rating">
          <strong>{average.toFixed(1).replace(".", ",")}</strong>

          <div className="public-stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                size={22}
                fill={i < Math.round(average) ? "currentColor" : "none"}
              />
            ))}
          </div>

          <span>{items.length} avaliações publicadas</span>
        </div>
      )}

      {items.length === 0 && (
        <div className="public-empty">
          <Star size={36} strokeWidth={1.3} />
          <h3>Em breve</h3>
          <p>Os depoimentos serão publicados neste espaço.</p>
        </div>
      )}

      {items.map(item => (
        <article className="public-testimonial" key={item.id}>
          <Quote size={23} />

          <div
            className="public-stars"
            aria-label={`${item.rating} de 5 estrelas`}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                size={16}
                fill={i < item.rating ? "currentColor" : "none"}
              />
            ))}
          </div>

          <p>{item.message}</p>
          <h3>{item.customer_name}</h3>
        </article>
      ))}
    </div>
  );
}
