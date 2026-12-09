import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { CheckCircle2, Clock3, MapPin, CalendarDays, ArrowRight, ShieldCheck } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { auth } from "@/lib/auth";
import { getT } from "@/i18n/server";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BookingSuccessPage({ params }: Props) {
  const { id } = await params;
  const { t, locale } = await getT();
  const copy = t.bookings;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  await connectDB();
  const booking = await Booking.findById(id).populate("vehicleId");
  if (!booking || booking.userId !== session.user.id) redirect("/bookings");

  const vehicle = booking.vehicleId;
  const paid = booking.paymentStatus === "paid";
  const vehicleName = vehicle?.name || copy.vehicleFallback;
  const vehicleImage = vehicle?.image;
  const dateFormat = new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai",
  });
  const startDate = dateFormat.format(new Date(booking.startDate));
  const endDate = dateFormat.format(new Date(booking.endDate));

  return (
    <main className="success-page">
      <div className="success-shell">
        <div className="success-intro">
          <div className={`success-mark ${paid ? "is-paid" : "is-pending"}`}>
            {paid ? <CheckCircle2 size={34} /> : <Clock3 size={32} />}
          </div>
          <span className="success-eyebrow">RYVO / BOOKING UPDATE</span>
          <h1 className="success-title font-display">
            {paid ? copy.successTitle : copy.processingTitle}
          </h1>
          <p className="success-description">
            {paid
              ? copy.paidMessage
                  .replace("{vehicle}", vehicleName)
                  .replace("{days}", String(booking.totalDays))
              : copy.processingMessage}
          </p>
        </div>

        <section className="success-reservation">
          <div className="success-vehicle">
            <div className="success-vehicle-image">
              {vehicleImage ? (
                <Image src={vehicleImage} alt={vehicleName} fill sizes="(max-width: 700px) 100vw, 240px" />
              ) : <div className="success-image-fallback" />}
            </div>
            <div className="success-vehicle-copy">
              <span className="success-label">YOUR VEHICLE</span>
              <h2>{vehicleName}</h2>
              <span className={`success-status ${paid ? "is-paid" : "is-pending"}`}>
                <span /> {paid ? copy.status.confirmed : copy.status.pending}
              </span>
            </div>
          </div>

          <div className="success-details-grid">
            <div className="success-detail">
              <span className="success-label"><CalendarDays size={13} /> PICK-UP</span>
              <strong>{startDate}</strong>
            </div>
            <div className="success-detail">
              <span className="success-label"><CalendarDays size={13} /> RETURN</span>
              <strong>{endDate}</strong>
            </div>
            <div className="success-detail success-location">
              <span className="success-label"><MapPin size={13} /> {t.vehicleDetail.pickupLocation}</span>
              <strong>{booking.pickupLocation}</strong>
            </div>
            <div className="success-detail">
              <span className="success-label">DURATION</span>
              <strong>{booking.totalDays} {booking.totalDays > 1 ? copy.days : copy.day}</strong>
            </div>
          </div>

          <div className="success-total">
            <span>{t.vehicleDetail.total}</span>
            <strong><bdi dir="ltr">AED {booking.totalPrice.toLocaleString("en-AE")}</bdi></strong>
          </div>
          <div className="success-assurance"><ShieldCheck size={15} /> {paid ? copy.confirmedBanner : copy.processingTitle}</div>
        </section>

        <div className="success-actions">
          <Link href="/bookings" className="btn-primary">
            {copy.viewBookings} <ArrowRight className="rtl-flip" size={16} />
          </Link>
          <Link href="/vehicles" className="success-secondary">{t.vehicles.title}</Link>
        </div>
      </div>
    </main>
  );
}
