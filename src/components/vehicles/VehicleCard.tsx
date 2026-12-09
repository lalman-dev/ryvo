"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Users, Fuel, Settings, ArrowRight } from "lucide-react";
import { Vehicle } from "@/types";
import { useI18n } from "@/i18n/I18nProvider";

interface VehicleCardProps {
  vehicle: Vehicle;
  index: number;
}

const TYPE_COLORS: Record<string, string> = {
  sedan: "var(--accent)", suv: "var(--accent)", hatchback: "var(--accent)",
  luxury: "var(--accent)", van: "var(--accent)", truck: "var(--accent)", bike: "var(--accent)",
};

export default function VehicleCard({ vehicle, index }: VehicleCardProps) {
  const { t } = useI18n();
  const accentColor = TYPE_COLORS[vehicle.type] || "var(--accent)";
  const description = t.vehicleContent.descriptions[vehicle.name as keyof typeof t.vehicleContent.descriptions] || vehicle.description;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      className="vehicle-card"
      style={{
        backgroundColor: "var(--bg-secondary)",
        border: "1px solid var(--border-primary)",
        borderRadius: "16px",
        overflow: "hidden",
        transition: "border-color 0.2s, transform 0.2s",
        cursor: "pointer",
      }}
      whileHover={{ y: -4 }}
    >
      {/* Image */}
      <div
        className="vehicle-card-image"
        style={{
          position: "relative",
          height: "200px",
          overflow: "hidden",
          backgroundColor: "var(--bg-tertiary)",
        }}
      >
        <Image
          src={vehicle.image}
          alt={vehicle.name}
          fill
          style={{ objectFit: "cover", transition: "transform 0.5s" }}
        />
        {/* Gradient overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to top, rgba(0,0,0,0.3) 0%, transparent 60%)",
          }}
        />
        {/* Type badge */}
        <div style={{ position: "absolute", top: "12px", insetInlineStart: "12px" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              backgroundColor: accentColor,
              color: "white",
              padding: "4px 10px",
              borderRadius: "9999px",
              textTransform: "capitalize",
              letterSpacing: "0.03em",
            }}
          >
            {t.vehicles.types[vehicle.type]}
          </span>
        </div>
        {/* Price overlay on image */}
        <div style={{ position: "absolute", bottom: "12px", insetInlineEnd: "12px" }}>
          <span
            style={{
              fontSize: "14px",
              fontWeight: 800,
              backgroundColor: "rgba(0,0,0,0.7)",
              backdropFilter: "blur(8px)",
              color: "white",
              padding: "4px 10px",
              borderRadius: "8px",
            }}
          >
            AED {vehicle.pricePerDay}
            <span style={{ fontSize: "11px", fontWeight: 400, opacity: 0.8 }}>
              {t.vehicles.perDay}
            </span>
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="vehicle-card-content" style={{ padding: "18px 20px 20px" }}>
        {/* Name */}
        <h3
          className="vehicle-card-title"
          style={{
            fontWeight: 700,
            fontSize: "17px",
            color: "var(--text-primary)",
            marginBottom: "6px",
            letterSpacing: "-0.01em",
          }}
        >
          {vehicle.name}
        </h3>

        {/* Description */}
        <p
          className="vehicle-card-description"
          style={{
            color: "var(--text-muted)",
            fontSize: "13px",
            marginBottom: "14px",
            lineHeight: 1.6,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {description}
        </p>

        {/* Specs row */}
        <div
          className="vehicle-card-specs"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            marginBottom: "14px",
            paddingBottom: "14px",
            borderBottom: "1px solid var(--border-primary)",
          }}
        >
          {[
            { icon: <Users size={12} />, label: `${vehicle.seats} ${t.vehicles.specs.seats}` },
            { icon: <Settings size={12} />, label: t.vehicles.specs[vehicle.transmission] },
            { icon: <Fuel size={12} />, label: t.vehicles.specs[vehicle.fuel] },
          ].map((spec) => (
            <span
              key={spec.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                color: "var(--text-muted)",
                textTransform: "capitalize",
              }}
            >
              {spec.icon}
              {spec.label}
            </span>
          ))}
        </div>

        {/* Features */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            marginBottom: "18px",
          }}
        >
          {vehicle.features.slice(0, 3).map((f) => (
            <span
              key={f}
              style={{
                fontSize: "11px",
                fontWeight: 500,
                backgroundColor: "var(--bg-tertiary)",
                border: "1px solid var(--border-primary)",
                color: "var(--text-secondary)",
                padding: "3px 8px",
                borderRadius: "6px",
              }}
            >
              {t.vehicleContent.features[f as keyof typeof t.vehicleContent.features] || f}
            </span>
          ))}
          {vehicle.features.length > 3 && (
            <span
              style={{
                fontSize: "11px",
                fontWeight: 500,
                backgroundColor: "var(--bg-tertiary)",
                border: "1px solid var(--border-primary)",
                color: "var(--text-muted)",
                padding: "3px 8px",
                borderRadius: "6px",
              }}
            >
              +{vehicle.features.length - 3}
            </span>
          )}
        </div>

        {/* CTA */}
        <Link
          href={`/vehicles/${vehicle._id}`}
          className="vehicle-card-cta"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            width: "100%",
            backgroundColor: "var(--accent)",
            color: "white",
            fontSize: "13px",
            fontWeight: 600,
            padding: "11px",
            borderRadius: "10px",
            textDecoration: "none",
            transition: "background-color 0.2s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "var(--accent-hover)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "var(--accent)")
          }
        >
          {t.vehicles.bookNow} <ArrowRight className="rtl-flip" size={14} />
        </Link>
      </div>
    </motion.div>
  );
}
