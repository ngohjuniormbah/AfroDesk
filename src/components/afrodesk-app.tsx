"use client";

import { ListingOptionField, useListingOptions } from "./listing-options";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Download,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  Search,
  Settings2,
  ShieldCheck,
  Store,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { demoListings, demoOrders, demoSellerItems } from "@/lib/demo-data";
import {
  getSupabaseBrowserClient,
  hasSupabaseConfig,
  type ListingRow,
} from "@/lib/supabase";
import type { Listing, Order, SellerItem } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

type Section = "Explore" | "Orders" | "Sell" | "Account";
type DataState = "preview" | "loading" | "live" | "error";


const navItems: { label: Section; icon: typeof LayoutGrid }[] = [
  { label: "Explore", icon: LayoutGrid },
  { label: "Orders", icon: ReceiptText },
  { label: "Sell", icon: Store },
  { label: "Account", icon: UserRound },
];

const orderFilters = ["All", "Active", "Completed", "Pending"] as const;
const sellerFilters = ["All", "Published", "Drafts", "Orders"] as const;


function formatPrice(price: number) {
  return `${new Intl.NumberFormat("en-US").format(price)} FCFA`;
}

function listingFromRow(row: ListingRow): Listing {
  return {
    id: row.id,
    title: row.title,
    seller: row.seller_name,
    price: row.price,
    category: row.category,
    kind: row.kind,
    image: row.image_url,
    delivery: row.delivery,
    description: row.description,
    typeLabel: row.type_label,
    details: row.details,
    location: row.location,
    gallery: row.gallery_urls,
  };
}

function AfricaMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M7.2 3.2 11.2 2.6l1.9 1 2.5.5.7 1.6 1.8 2.7 2.4 1.2-1.4 2.2-1.7 1.6-.3 2.9-1.9 2.8-1.8 2.3-1.8-.3-.8-2.9-.4-3.1-.8-2.6-2-1-2.5-.3-1.6-1.6.1-2.5 1.8-2.3Z" />
      <path d="m18.6 16.3 1.1-.7-.3 3-1.3.8Z" />
    </svg>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand ${compact ? "brand-compact" : ""}`} href="#explore">
      <span className="brand-mark">
        <AfricaMark size={compact ? 20 : 22} />
      </span>
      <span>AfroDesk</span>
    </a>
  );
}

function EmptyState({
  title,
  copy,
  onReset,
}: {
  title: string;
  copy: string;
  onReset: () => void;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Search size={22} />
      </span>
      <h2>{title}</h2>
      <p>{copy}</p>
      <button className="button button-secondary" type="button" onClick={onReset}>
        Clear filters
      </button>
    </div>
  );
}

function listingDescription(listing: Listing) {
  return listing.description?.trim() || `${listing.category} from ${listing.seller}. Delivery: ${listing.delivery}.`;
}

function ListingDetails({ listing, checkout, onConfirm }: {
  listing: Listing; checkout: boolean; onConfirm: () => void;
}) {
  const [photo, setPhoto] = useState(0);
  const images = Array.from(new Set([listing.image, ...(listing.gallery ?? []).filter(Boolean)]));
  const selectedPhoto = checkout ? 0 : Math.min(photo, images.length - 1);
  const path = "#listing/" + encodeURIComponent(listing.id);
  return (
    <section className="purchase-page">
      <a className="product-back" href={checkout ? path : "#explore"} aria-label={checkout ? "Back to listing" : "Back to Explore"}><ArrowLeft size={22} /></a>
      <article>
        <Image className="detail-cover product-photo" src={images[selectedPhoto]} alt={listing.title + " — image " + (selectedPhoto + 1)} width={720} height={408} unoptimized />
        {!checkout && images.length > 1 && <div className="gallery-strip" role="group" aria-label="Product images">
          {images.map((src, i) => <button type="button" key={src} aria-label={`View image ${i + 1} of ${images.length}`} aria-pressed={i === selectedPhoto} onClick={() => setPhoto(i)}>
            <Image src={src} alt="" width={88} height={62} unoptimized />
          </button>)}
        </div>}
        <div className="detail-body">
          <h1>{checkout ? "Review your order" : listing.title}</h1>
          {checkout ? <p>{listing.title}</p> : <p>{listingDescription(listing)}</p>}
          {!checkout && listing.details && <p>{listing.details}</p>}
          {!checkout && <h2 className="product-spec-heading">Listing details</h2>}
          <dl>{[["Seller", listing.seller], ...(!checkout ? [["Seller location", listing.location?.trim() || "Not provided"], ["Type", listing.typeLabel || (listing.kind === "studio" ? "Creative service" : "Digital product")]] : []), ["Delivery", listing.delivery], ...(checkout ? [["Service fee", formatPrice(0)]] : []), [checkout ? "Total" : "Price", formatPrice(listing.price)]].map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
          {checkout ? <><p>Demo checkout. No payment will be taken.</p><button className="button button-primary" onClick={onConfirm}>Place demo order</button></> :
            <a className="button button-primary" href={path + "/checkout"}>{listing.kind === "studio" ? "Place order" : "Buy now"}</a>}
        </div>
      </article>
    </section>
  );
}

function ListingCard({
  listing,
  saved,
  onToggleSaved,
  onOpen,
}: {
  listing: Listing;
  saved: boolean;
  onToggleSaved: (id: string) => void;
  onOpen: (listing: Listing) => void;
}) {
  return (
    <article className="listing-card">
      <button className="offer-link" type="button" onClick={() => onOpen(listing)} aria-label={`View ${listing.title}`}>
        <Image src={listing.image} alt="" width={680} height={380} className="offer-cover" unoptimized />
        <span className="offer-copy">
          <small>{listing.delivery}</small>
          <strong>{listing.title}</strong>
          <span className="offer-summary">{listingDescription(listing)}</span>
          <span className="listing-meta"><span className="seller-name">{listing.seller}</span><b>{formatPrice(listing.price)}</b></span>
        </span>
      </button>
      <button
        type="button"
        className={`save-button ${saved ? "is-saved" : ""}`}
        aria-label={saved ? "Remove from saved" : "Save listing"}
        aria-pressed={saved}
        onClick={() => onToggleSaved(listing.id)}
      >
        <Heart size={18} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}

export default function AfroDeskApp() {
  const [activeSection, setActiveSection] = useState<Section>("Explore");
  const [query, setQuery] = useState("");
  const [activeOrderFilter, setActiveOrderFilter] = useState<(typeof orderFilters)[number]>("All");
  const [activeSellerFilter, setActiveSellerFilter] = useState<(typeof sellerFilters)[number]>("All");
  const [orderQuery, setOrderQuery] = useState("");
  const [sellerQuery, setSellerQuery] = useState("");
  const [locationHash, setLocationHash] = useState("");
  const [orders, setOrders] = useState<Order[]>(demoOrders);
  useEffect(() => {
    function syncLocation() {
      const hash = window.location.hash;
      setLocationHash(hash);
      if (hash.startsWith("#listing/") || hash === "#explore") setActiveSection("Explore");
      if (hash.startsWith("#sell/")) setActiveSection("Sell");
      if (hash.startsWith("#orders/")) setActiveSection("Orders");
      for (const { label } of navItems) {
        if (hash === "#" + label.toLowerCase()) setActiveSection(label);
      }
      window.scrollTo(0, 0);
    }
    syncLocation();
    window.addEventListener("hashchange", syncLocation);
    return () => window.removeEventListener("hashchange", syncLocation);
  }, []);
  const [createOpen, setCreateOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [listings, setListings] = useState(demoListings);
  const [sellerItems, setSellerItems] = useState(demoSellerItems);
  const [dataState, setDataState] = useState<DataState>(() =>
    hasSupabaseConfig() ? "loading" : "preview",
  );
  const [dataError, setDataError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const catalogue = useListingOptions(user?.id);
  const [authEmail, setAuthEmail] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [toast, setToast] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  const loadLiveListings = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setDataState("preview");
      setDataError("");
      return;
    }

    setDataState("loading");
    setDataError("");
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) {
      setDataState("error");
      setDataError(error.message);
      return;
    }

    setListings((data ?? []).map(listingFromRow));
    setDataState("live");
  };

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    const fetchListings = async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) {
        setDataState("error");
        setDataError(error.message);
        return;
      }

      setListings((data ?? []).map(listingFromRow));
      setDataState("live");
    };
    void fetchListings();

    void supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setAuthMessage(`Could not check your session: ${error.message}`);
        return;
      }
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => [item.title, item.seller, item.category, item.description]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  }, [listings, query]);

  const listingRoute = locationHash.match(/^#listing\/([^/]+)(\/checkout)?$/);
  const selectedListing = listings.find((item) => listingRoute?.[1] === encodeURIComponent(item.id));
  const selectedSellerItem = sellerItems.find((item) => locationHash === "#sell/" + encodeURIComponent(item.id));
  const selectedOrder = orders.find((order) => locationHash === "#orders/" + encodeURIComponent(order.id));
  function placeDemoOrder(item: Listing) {
    const order: Order = { id: "DEMO-" + crypto.randomUUID().slice(0, 8),
      description: item.details?.trim() || listingDescription(item),
      title: item.title, seller: item.seller, date: new Date().toLocaleDateString(),
      price: item.price, image: item.image, status: "Payment pending" };
    setOrders((current) => [order, ...current]);
    setOrderQuery("");
    setActiveOrderFilter("All");
    window.location.hash = "orders";
    showToast("Demo order placed. No payment taken.");
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const statusMatch =
        activeOrderFilter === "All" ||
        (activeOrderFilter === "Active" &&
          order.status !== "Completed" &&
          order.status !== "Payment pending") ||
        (activeOrderFilter === "Completed" && order.status === "Completed") ||
        (activeOrderFilter === "Pending" && order.status === "Payment pending");
      const searchMatch = `${order.id} ${order.title} ${order.seller}`
        .toLowerCase()
        .includes(orderQuery.toLowerCase().trim());
      return statusMatch && searchMatch;
    });
  }, [orders, activeOrderFilter, orderQuery]);

  const filteredSellerItems = useMemo(() => {
    return sellerItems.filter((item) => {
      const statusMatch =
        activeSellerFilter === "All" ||
        (activeSellerFilter === "Published" && item.status === "Published") ||
        (activeSellerFilter === "Drafts" && item.status === "Draft") ||
        (activeSellerFilter === "Orders" && item.status === "Action needed");
      const searchMatch = `${item.title} ${item.detail} ${item.status}`
        .toLowerCase()
        .includes(sellerQuery.toLowerCase().trim());
      return statusMatch && searchMatch;
    });
  }, [activeSellerFilter, sellerItems, sellerQuery]);

  const toggleSaved = (id: string) => {
    setSavedIds((current) =>
      current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id],
    );
  };

  const resetExplore = () => {
    setQuery("");
  };

  const handleMagicLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthMessage("Add your Supabase URL and anon key to enable sign-in.");
      return;
    }
    if (!authEmail.trim()) {
      setAuthMessage("Enter the email address for your AfroDesk account.");
      return;
    }

    setAuthMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email: authEmail.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setAuthMessage(`Sign-in link could not be sent: ${error.message}`);
      return;
    }
    setAuthMessage(`Check ${authEmail.trim()} for your sign-in link.`);
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthMessage(`Could not sign out: ${error.message}`);
      return;
    }
    setAuthMessage("You are signed out.");
    setUser(null);
  };

  const handleCreateListing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const rawPrice = Number(form.get("price"));
    const selectedCategory = String(form.get("category") ?? "Templates");
    const selectedType = catalogue.options.type.find(item => item.name === form.get("type"));
    if (!selectedType) { showToast("Choose a listing type."); return; }
    const selectedKind = selectedType.kind;

    if (!title || !Number.isFinite(rawPrice) || rawPrice < 1) {
      showToast("Add a title and a price greater than zero.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const item: SellerItem = {
        id: `preview-${Date.now()}`,
        title,
        seller: "Kofi Mensah",
        price: Math.round(rawPrice),
        typeLabel: selectedType.name,
        category: selectedCategory,
        kind: selectedKind,
        image:
          selectedKind === "studio"
            ? "/images/brand-identity.webp"
            : "/images/restaurant-menu.webp",
        delivery: selectedKind === "studio" ? "5 days" : "Instant download",
        status: "Draft",
        detail: "Just now",
      };
      setSellerItems((current) => [item, ...current]);
      setCreateOpen(false);
      showToast("Added to this preview only. Connect Supabase to publish listings.");
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) {
      showToast(`Could not verify your account: ${authError.message}`);
      return;
    }
    if (!authData.user) {
      setCreateOpen(false);
      setActiveSection("Account");
      setAuthMessage("Sign in with your email before creating a listing.");
      return;
    }

    const { data, error } = await supabase.from("listings").insert({
      title,
      seller_id: authData.user.id,
      type_label: selectedType.name,
      seller_name: authData.user.user_metadata.full_name || authData.user.email || "AfroDesk seller",
      price: Math.round(rawPrice),
      category: selectedCategory,
      kind: selectedKind,
      image_url:
        selectedKind === "studio"
          ? "/images/brand-identity.webp"
          : "/images/restaurant-menu.webp",
      delivery: selectedKind === "studio" ? "5 days" : "Instant download",
      is_published: false,
    }).select("*").single();

    if (error) {
      showToast(`Listing could not be saved: ${error.message}`);
      return;
    }
    setSellerItems((current) => [
      {
        ...listingFromRow(data),
        status: "Draft",
        detail: "Just now",
      },
      ...current,
    ]);
    setCreateOpen(false);
    showToast("Draft saved to your seller workspace.");
  };

  return (
    <div className={(activeSection === "Explore" && selectedListing) || (activeSection === "Orders" && selectedOrder) || (activeSection === "Sell" && selectedSellerItem) ? "app-shell product-screen" : "app-shell"}>
      <aside className="desktop-sidebar">
        <div className="sidebar-top">
          <Brand />
          <p className="sidebar-caption">Your creative marketplace</p>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {navItems.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                className={`nav-link ${activeSection === label ? "nav-link-active" : ""}`}
                onClick={() => { window.location.hash = label.toLowerCase(); setActiveSection(label); }}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="seller-help">
            <span className="help-icon"><CircleHelp size={18} /></span>
            <div>
              <p>Need a hand?</p>
              <span>Visit the help centre</span>
            </div>
            <ArrowRight size={16} />
          </div>
          <button className="profile-mini" type="button" onClick={() => setActiveSection("Account")}>
            <Image
              src="/images/kofi-mensah.webp"
              alt=""
              width={38}
              height={38}
              className="avatar"
              unoptimized
            />
            <span className="profile-mini-copy">
              <strong>{user?.user_metadata.full_name || "Kofi Mensah"}</strong>
              <small>{user?.email || "Personal account"}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand"><Brand compact /></div>
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activeSection}</strong>
          </div>
          <div className="topbar-actions">
            <button className="icon-button notification-button" type="button" aria-label="Notifications" onClick={() => showToast("You’re all caught up.")}>
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <button className="topbar-avatar" type="button" onClick={() => setActiveSection("Account")} aria-label="Open account">
              <Image src="/images/kofi-mensah.webp" alt="" width={36} height={36} unoptimized />
            </button>
          </div>
        </header>

        <main className="content-wrap">
          {activeSection === "Explore" && selectedListing && <ListingDetails key={selectedListing.id} listing={selectedListing} checkout={Boolean(listingRoute?.[2])} onConfirm={() => placeDemoOrder(selectedListing)} />}
          {activeSection === "Explore" && !selectedListing && (
            <section className="page-section" aria-labelledby="explore-heading">
              <div className="page-heading">
                <div>

                  <h1 id="explore-heading">Explore</h1>
                  <p className="page-subtitle">Digital products and creative services.</p>
                </div>

              </div>

              {dataState === "loading" && (
                <div className="data-banner"><span className="loading-dot" /> Connecting to your marketplace…</div>
              )}
              {dataState === "error" && (
                <div className="data-banner data-banner-error" role="alert">
                  <span>Couldn’t load live listings: {dataError}. Showing sample listings.</span>
                  <button type="button" onClick={() => void loadLiveListings()}>Try again</button>
                </div>
              )}
              <div className="explore-tools">
                <label className="search-field">
                  <Search size={19} />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search the marketplace…"
                    aria-label="Search marketplace listings"
                  />
                  <kbd>⌘ K</kbd>
                </label>
              </div>

              {filteredListings.length ? (
                <div className="listing-grid">
                  {filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      saved={savedIds.includes(listing.id)}
                      onToggleSaved={toggleSaved}
                      onOpen={(item) => { window.location.hash = "listing/" + encodeURIComponent(item.id); }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No matching listings"
                  copy="Try a different product, service or seller name."
                  onReset={resetExplore}
                />
              )}

            </section>
          )}

          {activeSection === "Orders" && selectedOrder && (
            <section className="purchase-page" aria-labelledby="order-title">
              <a className="product-back" href="#orders" aria-label="Back to my orders"><ArrowLeft size={22} /></a>
              <article>
                <Image className="detail-cover product-photo" src={selectedOrder.image} alt="" width={720} height={408} unoptimized />
                <div className="detail-body">
                  <h1 id="order-title">{selectedOrder.title}</h1>
                  <p>{selectedOrder.description}</p>
                  <dl>
                    <div><dt>Seller</dt><dd>{selectedOrder.seller}</dd></div>
                    <div><dt>Ordered on</dt><dd>{selectedOrder.date}</dd></div>
                    <div><dt>Order reference</dt><dd>#{selectedOrder.id}</dd></div>
                    <div><dt>Order total</dt><dd>{formatPrice(selectedOrder.price)}</dd></div>
                  </dl>
                  {selectedOrder.status === "Ready to download" && <button type="button" className="button button-primary" onClick={() => showToast("Your download is ready.")}><Download size={16} /> Download order</button>}
                </div>
              </article>
            </section>
          )}
          {activeSection === "Orders" && !selectedOrder && (
            <section className="purchase-history" aria-labelledby="orders-heading">
              <header className="history-heading">
                <h1 id="orders-heading">My orders</h1>
                <span>{orders.length} {orders.length === 1 ? "purchase" : "purchases"}</span>
              </header>
              <div className="history-controls">
                <label className="history-search">
                  <Search size={18} aria-hidden="true" />
                  <input type="search" aria-label="Search orders" placeholder="Search orders" value={orderQuery} onChange={(event) => setOrderQuery(event.target.value)} />
                </label>
                <label className="history-select">
                  <select aria-label="Filter orders by status" value={activeOrderFilter} onChange={(event) => setActiveOrderFilter(event.target.value as typeof activeOrderFilter)}>
                    {orderFilters.map((filter) => <option key={filter} value={filter}>{filter === "All" ? "All statuses" : filter}</option>)}
                  </select>
                  <ChevronDown size={15} aria-hidden="true" />
                </label>
              </div>
              {filteredOrders.length ? (
                <div className="history-list">
                  {filteredOrders.map((order) => (
                    <a key={order.id} className="purchase-record order-entry" href={`#orders/${encodeURIComponent(order.id)}`}>
                      <Image src={order.image} alt="" width={72} height={72} unoptimized />
                      <span className="record-copy"><strong>{order.title}</strong><span>{order.seller} · {order.date}</span><b>{formatPrice(order.price)}</b></span>
                      <ChevronRight className="record-chevron" size={18} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="history-empty"><ReceiptText size={30} /><h2>No matching orders</h2><p>Try a different product, seller or order reference.</p>
                  <button type="button" className="button button-primary" onClick={() => { setOrderQuery(""); setActiveOrderFilter("All"); }}>Reset search and filters</button>
                </div>
              )}
            </section>
          )}

          {activeSection === "Sell" && selectedSellerItem && (
            <section className="purchase-page" aria-labelledby="seller-listing-title">
              <a className="product-back" href="#sell" aria-label="Back to my listings"><ArrowLeft size={22} /></a>
              <article>
                <Image className="detail-cover product-photo" src={selectedSellerItem.image} alt="" width={720} height={408} unoptimized />
                <div className="detail-body">
                  <h1 id="seller-listing-title">{selectedSellerItem.title}</h1>
                  <p>{selectedSellerItem.details || listingDescription(selectedSellerItem)}</p>
                  <dl>
                    <div><dt>Status</dt><dd>{selectedSellerItem.status}</dd></div>
                    <div><dt>Listing type</dt><dd>{selectedSellerItem.typeLabel || (selectedSellerItem.kind === "studio" ? "Creative service" : "Digital product")}</dd></div>
                    <div><dt>Category</dt><dd>{selectedSellerItem.category}</dd></div>
                    <div><dt>Activity</dt><dd>{selectedSellerItem.detail}</dd></div>
                    <div><dt>Delivery</dt><dd>{selectedSellerItem.delivery}</dd></div>
                    <div><dt>Price</dt><dd>{formatPrice(selectedSellerItem.price)}</dd></div>
                  </dl>
                </div>
              </article>
            </section>
          )}
          {activeSection === "Sell" && !selectedSellerItem && (
            <section className="purchase-history" aria-labelledby="sell-heading">
              <header className="history-heading">
                <h1 id="sell-heading">My listings</h1>
                <button className="button button-primary" type="button" onClick={() => setCreateOpen(true)}><Plus size={17} /> New listing</button>
              </header>
              <div className="history-controls">
                <label className="history-search">
                  <Search size={18} aria-hidden="true" />
                  <input type="search" aria-label="Search listings" placeholder="Search listings" value={sellerQuery} onChange={(event) => setSellerQuery(event.target.value)} />
                </label>
                <label className="history-select">
                  <select aria-label="Filter listings by status" value={activeSellerFilter} onChange={(event) => setActiveSellerFilter(event.target.value as typeof activeSellerFilter)}>
                    {sellerFilters.map((filter) => <option key={filter} value={filter}>{filter === "All" ? "All statuses" : filter}</option>)}
                  </select>
                  <ChevronDown size={15} aria-hidden="true" />
                </label>
              </div>
              {filteredSellerItems.length ? (
                <div className="history-list">
                  {filteredSellerItems.map((item) => (
                    <a key={item.id} className="purchase-record order-entry" href={`#sell/${encodeURIComponent(item.id)}`}>
                      <Image src={item.image} alt="" width={72} height={72} unoptimized />
                      <span className="record-copy"><strong>{item.title}</strong><span>{item.status === "Draft" ? "Draft" : item.delivery}</span><b>{formatPrice(item.price)}</b></span>
                      <ChevronRight className="record-chevron" size={18} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="history-empty"><Store size={30} /><h2>No matching listings</h2><p>Try another listing name or clear the status filter.</p>
                  <button type="button" className="button button-primary" onClick={() => { setSellerQuery(""); setActiveSellerFilter("All"); }}>Reset search and filters</button>
                </div>
              )}
            </section>
          )}

          {activeSection === "Account" && (
            <section className="purchase-history account-screen" aria-labelledby="account-heading">
              <header className="history-heading"><h1 id="account-heading">My account</h1></header>
              <div className="account-profile-card">
                <Image src="/images/kofi-mensah.webp" alt="Kofi Mensah" width={68} height={68} className="account-avatar" unoptimized />
                <div className="account-profile-copy">
                  <h2>{user?.user_metadata.full_name || "Kofi Mensah"}</h2>
                  <p>{user?.email || "kofi.mensah@afrodesk.cm"}</p>

                </div>
                <button type="button" className="button button-outline" onClick={() => showToast("Profile editing is coming soon.")}>Edit profile</button>
              </div>

              <section className="listing-preferences" aria-labelledby="preferences-title">
                <h2 id="preferences-title">Listing preferences</h2>
                <ListingOptionField group="type" catalogue={catalogue} settings />
                <ListingOptionField group="category" catalogue={catalogue} settings />
                {catalogue.error && <p role="alert">{catalogue.error}</p>}
              </section>
              {!user ? (
                <div className="auth-card">
                  <div className="auth-card-heading">
                    <span className="auth-card-icon"><UserRound size={18} /></span>
                    <div><h2>Sign in to AfroDesk</h2><p>Get your orders and seller workspace on any device.</p></div>
                  </div>
                  <form className="auth-form" onSubmit={(event) => void handleMagicLink(event)}>
                    <label htmlFor="account-email">Email address</label>
                    <div className="auth-input-row">
                      <input id="account-email" type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="you@example.com" required />
                      <button className="button button-primary" type="submit">Send sign-in link <ArrowRight size={16} /></button>
                    </div>
                    {authMessage && <p className="inline-message" role="status">{authMessage}</p>}
                  </form>
                </div>
              ) : (
                <div className="auth-card signed-in-card">
                  <div><h2>You’re signed in</h2><p>Your listings can now be saved to your seller workspace.</p></div>
                  <button type="button" className="button button-outline" onClick={() => void handleSignOut()}><LogOut size={16} /> Sign out</button>
                </div>
              )}

              <div className="settings-columns">
                <div className="settings-group">
                  <h2>Preferences</h2>
                  <button className="settings-row" type="button" onClick={() => showToast("Language: English · Français")}>
                    <span className="settings-icon"><Menu size={18} /></span><span><strong>Language</strong><small>English</small></span><ChevronDown size={16} />
                  </button>
                  <div className="settings-row">
                    <span className="settings-icon"><Wallet size={18} /></span><span><strong>Currency</strong><small>FCFA (XAF)</small></span><span className="settings-value">XAF</span>
                  </div>
                  <button className="settings-row" type="button" onClick={() => showToast("Notification preferences")}>
                    <span className="settings-icon"><Bell size={18} /></span><span><strong>Notifications</strong><small>Order updates &amp; payouts</small></span><ArrowRight size={16} />
                  </button>
                </div>
                <div className="settings-group">
                  <h2>Payouts &amp; security</h2>
                  <button className="settings-row" type="button" onClick={() => showToast("Payment & payout methods")}>
                    <span className="settings-icon"><Wallet size={18} /></span><span><strong>Payment methods</strong><small>MTN MoMo · Orange Money</small></span><ArrowRight size={16} />
                  </button>
                  <button className="settings-row" type="button" onClick={() => showToast("Your account is protected.")}>
                    <span className="settings-icon"><ShieldCheck size={18} /></span><span><strong>Password &amp; recovery</strong><small>Keep your account secure</small></span><ArrowRight size={16} />
                  </button>
                  <button className="settings-row" type="button" onClick={() => showToast("AfroDesk support · help@afrodesk.cm")}>
                    <span className="settings-icon"><Settings2 size={18} /></span><span><strong>Help &amp; support</strong><small>We’re here to help</small></span><ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>

        <footer className="app-footer">
          <span>© 2026 AfroDesk</span>
          <span>Built for makers across Africa</span>
          <button type="button" onClick={() => showToast("AfroDesk support · help@afrodesk.cm")}>Help &amp; support</button>
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Main navigation">
        {navItems.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            className={`mobile-nav-link ${activeSection === label ? "mobile-nav-active" : ""}`}
            aria-current={activeSection === label ? "page" : undefined}
            onClick={() => { window.location.hash = label.toLowerCase(); setActiveSection(label); }}
          >
            <Icon size={21} strokeWidth={activeSection === label ? 2.2 : 1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {createOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
          <section className="modal-card create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
            <div className="modal-heading">
              <h2 id="create-title">New listing</h2>
              <button type="button" className="icon-button" aria-label="Close listing form" onClick={() => setCreateOpen(false)}><X size={19} /></button>
            </div>
            <form className="create-form" onSubmit={(event) => void handleCreateListing(event)}>
              <label>Listing title<input name="title" placeholder="e.g. Social media launch kit" required maxLength={90} /></label>
              <label>Price (FCFA)<input name="price" type="number" min="1" step="1" placeholder="7500" required /></label>
              <ListingOptionField group="type" catalogue={catalogue} />
              <ListingOptionField group="category" catalogue={catalogue} />
              {catalogue.error && <p role="alert">{catalogue.error}</p>}
              {dataState === "preview" && <p className="form-hint">Preview mode saves this listing in your current session only.</p>}
              <div className="modal-actions">
                <button type="button" className="button button-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="button button-primary"><Plus size={17} /> Save listing</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  );
}
