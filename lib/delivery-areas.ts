/**
 * Places shown on the Delivery page (Figma 228:892) and offered by its area check.
 * Display lists only: checkout still decides the options from the address itself.
 */
export const DELIVERY_AREAS = {
  sameDay: ["Ikoyi", "Victoria Island", "Lekki Phase 1", "Ajah", "Yaba", "Surulere", "Ikeja", "Gbagada", "Maryland"],
  nextDay: ["Ibeju-Lekki", "Epe", "Ikorodu", "Badagry", "Ojo", "Alimosho"],
  nationwide: ["Abuja (FCT)", "Port Harcourt", "Ibadan", "Kano", "Enugu", "Benin City"],
  worldwide: ["United Kingdom", "United States", "Canada", "Ghana", "United Arab Emirates"],
} as const;

export type DeliveryZone = keyof typeof DELIVERY_AREAS;
