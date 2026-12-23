import type { Listing, Order, SellerItem } from "@/lib/types";

export const demoListings: Listing[] = [
  {
    id: "menu-templates",
    title: "Restaurant Menu Templates",
    seller: "Kofi Mensah",
    price: 7500,
    category: "Templates",
    kind: "market",
    image: "/images/restaurant-menu.webp",
    delivery: "Instant download",
  },
  {
    id: "invoice-pack",
    title: "Business Invoice Pack",
    seller: "Kofi Mensah",
    price: 5000,
    category: "Invoices & docs",
    kind: "market",
    image: "/images/invoice-pack.webp",
    delivery: "Instant download",
  },
  {
    id: "brand-identity",
    title: "Custom Brand Identity",
    seller: "Aminata Diallo",
    price: 35000,
    category: "Branding",
    kind: "studio",
    image: "/images/brand-identity.webp",
    delivery: "5 days",
  },
  {
    id: "social-launch",
    title: "Social Media Launch Kit",
    seller: "Aminata Diallo",
    price: 12000,
    category: "Templates",
    kind: "market",
    image: "/images/social-launch.webp",
    delivery: "Instant download",
  },
];

export const demoOrders: Order[] = [
  {
    id: "AFD-2048",
    title: "Restaurant Menu Templates",
    seller: "Kofi Mensah",
    date: "Dec 22",
    price: 7500,
    status: "Ready to download",
    image: "/images/restaurant-menu.webp",
  },
  {
    id: "AFD-2041",
    title: "Custom Brand Identity",
    seller: "Aminata Diallo",
    date: "Dec 20",
    price: 35000,
    status: "Deliverable submitted",
    image: "/images/brand-identity.webp",
  },
  {
    id: "AFD-2019",
    title: "Business Invoice Pack",
    seller: "Kofi Mensah",
    date: "Dec 14",
    price: 5000,
    status: "Completed",
    image: "/images/invoice-pack.webp",
  },
  {
    id: "AFD-1994",
    title: "Social Media Launch Kit",
    seller: "Aminata Diallo",
    date: "Dec 08",
    price: 12000,
    status: "Payment pending",
    image: "/images/social-launch.webp",
  },
];

export const demoSellerItems: SellerItem[] = [
  {
    ...demoListings[0],
    status: "Published",
    detail: "14 sales",
  },
  {
    ...demoListings[1],
    status: "Published",
    detail: "9 sales",
  },
  {
    ...demoListings[2],
    status: "Action needed",
    detail: "Studio order · Due in 2 days",
  },
  {
    id: "catering-flyers",
    title: "Catering Flyer Bundle",
    seller: "Kofi Mensah",
    price: 6500,
    category: "Branding",
    kind: "market",
    image: "/images/social-launch.webp",
    delivery: "Not listed yet",
    status: "Draft",
    detail: "Edited Dec 21",
  },
];
