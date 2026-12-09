import type { Dictionary } from "./en";

export const ar: Dictionary = {
  meta: {
    title: "Ryvo — حجز المركبات الفاخرة",
    description:
      "احجز مركبات فاخرة فورًا. سيارات سيدان، ودفع رباعي، وسيارات فاخرة، ودراجات والمزيد.",
    shortDescription: "احجز مركبتك المثالية بكل سهولة.",
  },
  nav: {
    primary: "التنقل الرئيسي",
    home: "الصفحة الرئيسية لـ Ryvo",
    vehicles: "المركبات",
    bookings: "حجوزاتي",
    signIn: "تسجيل الدخول",
    signOut: "تسجيل الخروج",
    user: "المستخدم",
    toggleTheme: "تبديل المظهر",
  },
  language: {
    targetName: "English",
    switchLabel: "التبديل إلى اللغة الإنجليزية",
  },
  vehicles: {
    title: "أسطول المركبات",
    loading: "جارٍ تحميل المركبات...",
    available: "مركبات متاحة",
    emptyTitle: "لا توجد مركبات تطابق عوامل التصفية",
    emptyDescription: "جرّب تغيير نوع المركبة أو نطاق السعر",
    filters: {
      all: "الكل",
      sedan: "سيدان",
      suv: "دفع رباعي",
      hatchback: "هاتشباك",
      luxury: "فاخرة",
      van: "شاحنة صغيرة",
      truck: "شاحنة",
      bike: "دراجة",
      price: "السعر",
      minPrice: "الحد الأدنى (درهم)",
      maxPrice: "الحد الأقصى (درهم)",
    },
    types: {
      sedan: "سيدان",
      suv: "دفع رباعي",
      hatchback: "هاتشباك",
      luxury: "فاخرة",
      van: "شاحنة صغيرة",
      truck: "شاحنة",
      bike: "دراجة",
    },
    specs: {
      seats: "مقاعد",
      manual: "يدوي",
      automatic: "أوتوماتيك",
      petrol: "بنزين",
      diesel: "ديزل",
      electric: "كهربائي",
    },
    perDay: "/يوم",
    bookNow: "احجز الآن",
  },
  vehicleDetail: {
    fleet: "الأسطول",
    perDay: "/يوم",
    seats: "المقاعد",
    transmission: "ناقل الحركة",
    fuel: "الوقود",
    features: "المميزات",
    bookTitle: "احجز هذه المركبة",
    pickupDate: "تاريخ الاستلام",
    returnDate: "تاريخ الإرجاع",
    pickupLocation: "موقع الاستلام",
    selectLocation: "اختر الموقع",
    locations: {
      dubaiAirport: "مطار دبي الدولي",
      abuDhabiAirport: "مطار أبوظبي",
      downtownDubai: "وسط مدينة دبي",
      dubaiMarina: "دبي مارينا",
      abuDhabiCity: "وسط مدينة أبوظبي",
      sharjah: "الشارقة",
    },
    day: "يوم",
    days: "أيام",
    total: "الإجمالي",
    redirecting: "جارٍ التحويل إلى الدفع...",
    bookAndPay: "احجز وادفع",
    stripeNotice: "سيتم تحويلك إلى Stripe لإتمام عملية الدفع",
    errors: {
      required: "يرجى تعبئة جميع الحقول.",
      dateOrder: "يجب أن يكون تاريخ الإرجاع بعد تاريخ الاستلام.",
      bookingFailed: "تعذّر إتمام الحجز",
      paymentFailed: "تعذّر بدء عملية الدفع",
      generic: "حدث خطأ غير متوقع.",
    },
  },
  home: {
    badge: "حجز المركبات الفاخرة",
    heroTitle: "قد سيارتك كما تحب.",
    heroHighlight: "واحجزها في ثوانٍ.",
    heroDescription:
      "مجموعة مميزة من المركبات بين يديك. من السيارات الصغيرة المناسبة للمدينة إلى سيارات السيدان الفاخرة — اختر السيارة المناسبة لكل مناسبة.",
    browseFleet: "استكشف المركبات",
    signIn: "تسجيل الدخول",
    stats: [
      { value: "200+", label: "مركبة متاحة" },
      { value: "50K+", label: "حجز مكتمل" },
      { value: "4.9★", label: "متوسط التقييم" },
    ],
    featuresTitle: "لماذا تختار Ryvo؟",
    featuresDescription:
      "تجربة مصممة لمن يبحثون عن أكثر من مجرد استئجار سيارة.",
    features: [
      {
        title: "حجز فوري",
        description: "أكد حجز مركبتك في أقل من 60 ثانية. دون أوراق أو انتظار.",
      },
      {
        title: "تأمين شامل",
        description:
          "تأتي كل مركبة مع تغطية تأمينية شاملة لتقود براحة واطمئنان.",
      },
      {
        title: "استلام مرن",
        description:
          "اختر موقع استلام المركبة وسنجهزها لك في الوقت والمكان المناسبين.",
      },
    ],
    ctaTitle: "هل أنت مستعد للانطلاق؟",
    ctaDescription:
      "انضم إلى آلاف السائقين الذين يختارون تجربة حجز أسهل وأذكى مع Ryvo.",
    footer: "© 2026 Ryvo. تم التطوير باستخدام Next.js وMongoDB.",
  },
};
