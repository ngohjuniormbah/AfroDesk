import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type ListingRow = {
  id: string;
  gallery_urls?: string[] | null;
  location?: string | null;
  details?: string | null;
  description?: string | null;
  type_label?: string | null;
  title: string;
  seller_id: string;
  seller_name: string;
  price: number;
  category: string;
  kind: "market" | "studio";
  image_url: string;
  delivery: string;
  is_published: boolean;
  created_at: string;
};

type OptionRow = { owner_id: string; option_group: "type" | "category"; name: string; kind: "market" | "studio" };

type Database = {
  public: {
    Tables: {
      listing_options: { Row: OptionRow; Insert: OptionRow; Update: Partial<OptionRow>; Relationships: [] };
      listings: {
        Row: ListingRow;
        Insert: Omit<ListingRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<ListingRow, "id" | "seller_id" | "created_at">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let browserClient: SupabaseClient<Database> | null = null;

export function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  browserClient ??= createClient<Database>(url, anonKey);
  return browserClient;
}
