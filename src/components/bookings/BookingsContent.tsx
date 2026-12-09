"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Booking } from "@/types";
import { useI18n } from "@/i18n/I18nProvider";

const STATUS_CONFIG = {
  confirmed: { icon: CheckCircle2, tone: "confirmed" },
  pending: { icon: Clock3, tone: "pending" },
  cancelled: { icon: XCircle, tone: "cancelled" },
} as const;

export default function BookingsContent() {
  const { t, locale, dir } = useI18n();
  const copy = t.bookings;
  const router = useRouter();
  const searchParams = useSearchParams();
  const success = searchParams.get("success");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pickupLocations: Record<string, string> = {
    "Dubai International Airport": t.vehicleDetail.locations.dubaiAirport,
    "Abu Dhabi Airport": t.vehicleDetail.locations.abuDhabiAirport,
    "Downtown Dubai": t.vehicleDetail.locations.downtownDubai,
    "Dubai Marina": t.vehicleDetail.locations.dubaiMarina,
    "Abu Dhabi City Centre": t.vehicleDetail.locations.abuDhabiCity,
    Sharjah: t.vehicleDetail.locations.sharjah,
  };

  useEffect(() => {
    let active = true;
    async function fetchBookings() {
      try {
        const res = await fetch("/api/bookings");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("booking_load_failed");
        const data = await res.json();
        if (active) setBookings(data.bookings || []);
      } catch {
        if (active) setError(copy.loadError);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchBookings();
    return () => {
      active = false;
    };
  }, [router, copy.loadError]);

  const counts = useMemo(
    () => ({
      total: bookings.length,
      confirmed: bookings.filter((booking) => booking.status === "confirmed").length,
      pending: bookings.filter((booking) => booking.status === "pending").length,
    }),
    [bookings],
  );

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(
      locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE",
      { day: "numeric", month: "short", year: "numeric" },
    );

  return (
    <main className="bookings-page" dir={dir}>
      <div className="bookings-shell">
        <header className="bookings-heading">
          <div>
            <p className="bookings-eyebrow">{copy.eyebrow}</p>
            <h1>{copy.title}</h1>
            <p className="bookings-intro">{copy.subtitle}</p>
          </div>
          <button className="bookings-browse-link" onClick={() => router.push("/vehicles")}>
            {copy.exploreFleet}
            <ArrowUpRight size={16} className="rtl-flip" />
          </button>
        </header>

        {success && (
          <motion.div
            className="bookings-success-banner"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <CheckCircle2 size={20} />
            <div>
              <strong>{copy.confirmedBanner}</strong>
              <span>{copy.reservedMessage}</span>
            </div>
          </motion.div>
        )}

        <section className="booking-overview" aria-label={copy.overviewLabel}>
          <div className="booking-overview-main">
            <span>{copy.overviewLabel}</span>
            <strong>{loading ? "—" : counts.total.toString().padStart(2, "0")}</strong>
            <small>{copy.totalReservations}</small>
          </div>
          <div className="booking-overview-stat">
            <span className="overview-dot confirmed-dot" />
            <strong>{loading ? "—" : counts.confirmed}</strong>
            <small>{copy.status.confirmed}</small>
          </div>
          <div className="booking-overview-stat">
            <span className="overview-dot pending-dot" />
            <strong>{loading ? "—" : counts.pending}</strong>
            <small>{copy.status.pending}</small>
          </div>
          <div className="booking-overview-assurance">
            <ShieldCheck size={19} />
            <span>{copy.secureBooking}</span>
          </div>
        </section>

        <div className="bookings-list-heading">
          <div>
            <p className="bookings-eyebrow">{copy.accountSection}</p>
            <h2>{copy.reservationHistory}</h2>
          </div>
          {!loading && bookings.length > 0 && (
            <span className="bookings-count">{bookings.length} {bookings.length === 1 ? copy.booking : copy.bookings}</span>
          )}
        </div>

        {loading ? (
          <div className="bookings-loading-list" aria-label={copy.loading}>
            {[0, 1, 2].map((item) => <div className="booking-skeleton" key={item} />)}
          </div>
        ) : error ? (
          <div className="bookings-message bookings-error" role="alert">
            <XCircle size={24} />
            <strong>{error}</strong>
            <button onClick={() => window.location.reload()}>{copy.tryAgain}</button>
          </div>
        ) : bookings.length === 0 ? (
          <motion.div className="bookings-empty" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="bookings-empty-icon"><CarFront size={28} /></div>
            <p className="bookings-eyebrow">{copy.emptyEyebrow}</p>
            <h3>{copy.emptyTitle}</h3>
            <p>{copy.emptyDescription}</p>
            <button className="bookings-primary-button" onClick={() => router.push("/vehicles")}>
              {copy.browseVehicles}<ArrowUpRight size={16} className="rtl-flip" />
            </button>
          </motion.div>
        ) : (
          <div className="bookings-list">
            {bookings.map((booking, index) => {
              const vehicle = booking.vehicleId as unknown as {
                _id?: string;
                name?: string;
                image?: string;
                type?: string;
              };
              const status = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
              const StatusIcon = status.icon;
              const vehicleType = vehicle?.type
                ? t.vehicles.types[vehicle.type as keyof typeof t.vehicles.types] || vehicle.type
                : "";

              return (
                <motion.article
                  key={booking._id}
                  className="booking-premium-card"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.06, 0.3) }}
                >
                  <div className="booking-card-visual">
                    {vehicle?.image ? (
                      <Image src={vehicle.image} alt={vehicle.name || copy.vehicleFallback} fill sizes="(max-width: 700px) 100vw, 280px" />
                    ) : (
                      <div className="booking-image-fallback"><CarFront size={36} /></div>
                    )}
                    <span className="booking-image-label">RYVO · {copy.reservation}</span>
                  </div>

                  <div className="booking-card-body">
                    <div className="booking-card-topline">
                      <div>
                        <p className="booking-reference">{copy.reference} · {booking._id.slice(-7).toUpperCase()}</p>
                        <h3>{vehicle?.name || copy.vehicleFallback}</h3>
                        {vehicleType && <span className="booking-vehicle-type">{vehicleType}</span>}
                      </div>
                      <span className={`booking-status status-${status.tone}`}>
                        <StatusIcon size={14} />{copy.status[booking.status]}
                      </span>
                    </div>

                    <div className="booking-trip-details">
                      <div className="booking-trip-item">
                        <span className="booking-detail-icon"><CalendarDays size={15} /></span>
                        <div><small>{copy.pickupDate}</small><strong>{formatDate(booking.startDate)}</strong></div>
                      </div>
                      <div className="booking-trip-item">
                        <span className="booking-detail-icon"><CalendarDays size={15} /></span>
                        <div><small>{copy.returnDate}</small><strong>{formatDate(booking.endDate)}</strong></div>
                      </div>
                      <div className="booking-trip-item booking-location-item">
                        <span className="booking-detail-icon"><MapPin size={15} /></span>
                        <div><small>{copy.pickupLocation}</small><strong>{pickupLocations[booking.pickupLocation] || booking.pickupLocation}</strong></div>
                      </div>
                    </div>

                    <div className="booking-card-footer">
                      <div className="booking-total">
                        <small>{copy.totalPaidOrDue}</small>
                        <strong><span>AED</span> {booking.totalPrice.toLocaleString("en-AE")}</strong>
                        <em>{booking.totalDays} {booking.totalDays > 1 ? copy.days : copy.day}</em>
                      </div>
                      {vehicle?._id && (
                        <button className="booking-view-vehicle" onClick={() => router.push(`/vehicles/${vehicle._id}`)}>
                          {copy.viewVehicle}<ArrowUpRight size={15} className="rtl-flip" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
