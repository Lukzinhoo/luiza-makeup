import { Sparkles, CalendarDays } from "lucide-react";

interface Service {
  id: string;
  name: string;
  description: string;
  price: string;
  note?: string;
}

const services: Service[] = [
  {
    id: "express",
    name: "Make Express / Dia a Dia",
    description:
      "Preparação de pele leve, correção suave, máscara de cílios, blush/contorno e gloss ou batom.",
    price: "R$ 60,00 – R$ 80,00",
  },
  {
    id: "social",
    name: "Maquiagem Social",
    description:
      "Pele completa com boa cobertura, olhos esfumados (neutros ou coloridos), delineado e cílios postiços tradicionais inclusos.",
    price: "R$ 85,00 – R$ 110,00",
  },
  {
    id: "glam",
    name: "Maquiagem Glam / Festa",
    description:
      "Pele blindada (alta durabilidade), técnicas mais elaboradas (cut crease, glitter, pigmentos, brilho intenso) e cílios postiços volumosos.",
    price: "R$ 110,00 – R$ 140,00",
  },
  {
    id: "artistica",
    name: "Maquiagem Artística",
    description:
      "Produções temáticas (Halloween, Carnaval, ensaios criativos, personagens) com pinturas faciais, pedrarias, sangue artificial ou efeitos especiais.",
    price: "R$ 100,00 – R$ 180,00+",
    note: "Valor varia conforme a complexidade.",
  },
];

export default function ServiceCatalog({
  onSchedule,
}: {
  onSchedule: () => void;
}) {
  return (
    <div className="catalog">
      <p className="catalog-intro">
        Conheça os serviços e escolha a maquiagem
        ideal para sua ocasião.
      </p>

      {services.map((service, index) => (
        <article
          className="catalog-card"
          key={service.id}
        >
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
            <strong>{service.price}</strong>
          </div>

          {service.note && (
            <small className="catalog-note">
              {service.note}
            </small>
          )}

          <button
            className="catalog-schedule"
            onClick={onSchedule}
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
