"use client";
import ServiceCatalog from "../components/ServiceCatalog";
import PublicGallery from "../components/PublicGallery";
import PublicInformation from "../components/PublicInformation";


import { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  Sparkles,
  CalendarDays,
  Camera,
  Brush,
  UserRound,
  Star,
  MessageCircle,
  ChevronRight,
  X,
  ArrowUpRight,
} from "lucide-react";

const BookingCalendar = dynamic(
  () => import("../components/BookingCalendar"),
  { ssr: false }
);

const cards = [
  {
    title: "Serviços e valores",
    icon: Sparkles,
    description: "Conheça os serviços de maquiagem. Os valores serão disponibilizados em breve.",
  },
  {
    title: "Agende seu horário",
    icon: CalendarDays,
    description: "O sistema de agendamento online estará disponível em breve.",
  },
  {
    title: "Meu portfólio",
    icon: Camera,
    description: "Em breve, você poderá conferir os trabalhos realizados pela Luiza.",
  },
  {
    title: "Como funciona",
    icon: Brush,
    description: "O atendimento é realizado no local escolhido pela cliente, proporcionando conforto e praticidade.",
  },
];

const links = [
  {
    title: "Conheça a Luiza",
    icon: UserRound,
    description: "Luiza Gomes Makeup Art. Maquiagem que valoriza sua beleza e sua individualidade.",
  },
  {
    title: "Depoimentos de clientes",
    icon: Star,
    description: "Em breve, depoimentos de clientes.",
  },
  {
    title: "Siga no Instagram",
    icon: Camera,
    description: "Instagram será configurado em breve.",
  },
  {
    title: "Entre em contato",
    icon: MessageCircle,
    description: "O contato pelo WhatsApp será disponibilizado em breve.",
  },
];

export default function Home() {
  const [initialService, setInitialService] = useState("");
  const [selected, setSelected] = useState<{
    title: string;
    description: string;
  } | null>(null);

  return (
    <main className="makeup-page">
      <div className="ambient-light" />

      <motion.div
        className="page-container"
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <header className="hero">
          <span className="eyebrow">
            BEAUTY & MAKEUP
          </span>

          <div className="logo-container">
            <Image
              src="/images/logo-transparent.png"
              alt="Luiza Gomes Makeup Art"
              width={900}
              height={729}
              priority
              className="brand-logo"
            />
          </div>

          

          

          <p className="hero-description">
            Uma experiência de beleza pensada
            especialmente para você.
          </p>

          <div className="gold-line" />
        </header>

        <section className="cards-grid">
          {cards.map((item, index) => (
            <motion.button
              key={item.title}
              className="service-card"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + index * 0.08 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { setInitialService(""); setSelected(item); }}
            >
              <div className="card-top">
                <span className="icon-box">
                  <item.icon size={23} strokeWidth={1.6} />
                </span>
                <ArrowUpRight size={17} className="card-arrow" />
              </div>

              <span className="card-title">
                {item.title}
              </span>
            </motion.button>
          ))}
        </section>

        <section className="links-container">
          {links.map((item) => (
            <button
              key={item.title}
              className="link-item"
              onClick={() => { setInitialService(""); setSelected(item); }}
            >
              <item.icon size={21} strokeWidth={1.6} />
              <span>{item.title}</span>
              <ChevronRight size={18} className="link-arrow" />
            </button>
          ))}
        </section>

        <footer className="footer">
          <Sparkles size={16} />

          <p>Beleza em cada detalhe.</p>

          <span>
            © 2026 Luiza Gomes Makeup Art
          </span>
        </footer>
      </motion.div>

      {selected && (
        <div
          className="modal-overlay"
          onClick={() => setSelected(null)}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className="modal-content"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="close-button"
              aria-label="Fechar"
              onClick={() => setSelected(null)}
            >
              <X size={22} />
            </button>

            <Sparkles size={28} />

            <h2 id="modal-title">{selected.title}</h2>

            {selected.title === "Serviços e valores" ? (
  <ServiceCatalog
    onSchedule={(service) => { setInitialService(service); setSelected(cards[1]); }}
  />
) : (
  selected.title === "Agende seu horário" ? (
  <BookingCalendar initialService={initialService} />
) : (
  selected.title === "Meu portfólio" ? (
  <PublicGallery type="portfolio" />
) : selected.title === "Depoimentos de clientes" ? (
  <PublicGallery type="testimonials" />
) : (
  <PublicInformation
  type={selected.title}
  onSchedule={() => {
    setInitialService("");
    setSelected(cards[1]);
  }}
/>
)
)
)}

            <button
              className="modal-button"
              onClick={() => setSelected(null)}
            >
              Voltar
            </button>
          </motion.section>
        </div>
      )}
    </main>
  );
}










