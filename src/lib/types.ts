export type MarketplaceKind = "market" | "studio";

export type Listing = {
  id: string;
  typeLabel?: string | null;
  gallery?: string[] | null;
  location?: string | null;
  details?: string | null;
  description?: string | null;
  title: string;
  seller: string;
  price: number;
  category: string;
  kind: MarketplaceKind;
  image: string;
  delivery: string;
};

export type Order = {
  description: string;
  id: string;
  title: string;
  seller: string;
  date: string;
  price: number;
  status: "Ready to download" | "Deliverable submitted" | "Completed" | "Payment pending";
  image: string;
};

export type SellerItem = Listing & {
  status: "Action needed" | "Published" | "Draft";
  detail: string;
};
