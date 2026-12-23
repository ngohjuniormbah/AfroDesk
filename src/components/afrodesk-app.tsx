"use client";

import Image from "next/image";
import {
  ArrowDownUp,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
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
  ShoppingBag,
  SlidersHorizontal,
  Store,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { demoListings, demoOrders, demoSellerItems } from "@/lib/demo-data";
import {
  getSupabaseBrowserClient,
  hasSupabaseConfig,
  type ListingRow,
} from "@/lib/supabase";
import type { Listing, MarketplaceKind, Order, SellerItem } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

type Section = "Explore" | "Orders" | "Sell" | "Account";
type DataState = "preview" | "loading" | "live" | "error";
type SortMode = "relevance" | "low" | "high";

const navItems: { label: Section; icon: typeof LayoutGrid }[] = [
  { label: "Explore", icon: LayoutGrid },
  { label: "Orders", icon: ReceiptText },
  { label: "Sell", icon: Store },
  { label: "Account", icon: UserRound },
];

const orderFilters = ["All", "Active", "Completed", "Pending"] as const;
const sellerFilters = ["All", "Published", "Drafts", "Orders"] as const;
const categories = ["All", "Templates", "Branding", "Invoices & docs"] as const;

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

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`filter-chip ${active ? "filter-chip-active" : ""}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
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
      <button
        type="button"
        className="listing-image-button"
        onClick={() => onOpen(listing)}
        aria-label={`View ${listing.title}`}
      >
        <Image
          src={listing.image}
          alt={`${listing.title} preview`}
          width={132}
          height={112}
          className="listing-image"
          unoptimized
        />
      </button>
      <div className="listing-copy">
        <div className="listing-kicker">
          <span className={`listing-tag ${listing.kind === "studio" ? "tag-studio" : ""}`}>
            {listing.kind === "studio" ? "Studio" : listing.category}
          </span>
          <span className="delivery-note">
            {listing.kind === "studio" ? listing.delivery : "Instant"}
          </span>
        </div>
        <button
          type="button"
          className="listing-title-button"
          onClick={() => onOpen(listing)}
        >
          {listing.title}
        </button>
        <div className="listing-meta">
          <span className="seller-name">{listing.seller}</span>
          <span className="listing-price">{formatPrice(listing.price)}</span>
        </div>
      </div>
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

function StatusPill({ status }: { status: Order["status"] | SellerItem["status"] }) {
  const tone =
    status === "Ready to download" || status === "Published"
      ? "status-success"
      : status === "Payment pending" || status === "Action needed"
        ? "status-warning"
        : status === "Deliverable submitted"
          ? "status-primary"
          : "status-neutral";
  return <span className={`status-pill ${tone}`}>{status}</span>;
}

export default function AfroDeskApp() {
  const [activeSection, setActiveSection] = useState<Section>("Explore");
  const [kind, setKind] = useState<MarketplaceKind | "all">("all");
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [activeOrderFilter, setActiveOrderFilter] = useState<(typeof orderFilters)[number]>("All");
  const [activeSellerFilter, setActiveSellerFilter] = useState<(typeof sellerFilters)[number]>("All");
  const [orderQuery, setOrderQuery] = useState("");
  const [sellerQuery, setSellerQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("relevance");
  const [maxPrice, setMaxPrice] = useState(50000);
  const [filterOpen, setFilterOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [listings, setListings] = useState(demoListings);
  const [sellerItems, setSellerItems] = useState(demoSellerItems);
  const [dataState, setDataState] = useState<DataState>(() =>
    hasSupabaseConfig() ? "loading" : "preview",
  );
  const [dataError, setDataError] = useState("");
  const [user, setUser] = useState<User | null>(null);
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
    const filtered = listings.filter((listing) => {
      const matchKind = kind === "all" || listing.kind === kind;
      const matchCategory =
        category === "All" ||
        listing.category.toLowerCase() === category.toLowerCase();
      const matchQuery = `${listing.title} ${listing.seller} ${listing.category}`
        .toLowerCase()
        .includes(query.toLowerCase().trim());
      return matchKind && matchCategory && matchQuery && listing.price <= maxPrice;
    });

    if (sortMode === "low") return filtered.sort((a, b) => a.price - b.price);
    if (sortMode === "high") return filtered.sort((a, b) => b.price - a.price);
    return filtered;
  }, [category, kind, listings, maxPrice, query, sortMode]);

  const filteredOrders = useMemo(() => {
    return demoOrders.filter((order) => {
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
  }, [activeOrderFilter, orderQuery]);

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
    setKind("all");
    setCategory("All");
    setQuery("");
    setMaxPrice(50000);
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
    const selectedKind = String(form.get("kind") ?? "market") as MarketplaceKind;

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

  const openListing = (listing: Listing) => {
    showToast(`${listing.title} · ${listing.delivery}`);
  };

  return (
    <div className="app-shell">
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
                onClick={() => setActiveSection(label)}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{label}</span>
                {label === "Orders" && <span className="nav-count">2</span>}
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
          {activeSection === "Explore" && (
            <section className="page-section" aria-labelledby="explore-heading">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">AFRODESK MARKETPLACE</p>
                  <h1 id="explore-heading">Find something good.</h1>
                  <p className="page-subtitle">Digital tools and creative talent, made for your business.</p>
                </div>
                <div className="heading-note"><ShieldCheck size={17} /> Made for local business</div>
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
              {dataState === "live" && (
                <div className="data-banner data-banner-live">
                  <Check size={16} /> Live listings from Supabase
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
                    placeholder="Search templates, invoices, logos…"
                    aria-label="Search marketplace listings"
                  />
                  <kbd>⌘ K</kbd>
                </label>
                <button className="button button-outline filter-button" type="button" onClick={() => setFilterOpen(true)}>
                  <SlidersHorizontal size={17} />
                  <span>Filter</span>
                  {(maxPrice < 50000 || sortMode !== "relevance") && <span className="filter-indicator" />}
                </button>
              </div>

              <div className="explore-switch-row">
                <div className="segmented-control" role="tablist" aria-label="Marketplace type">
                  <button type="button" role="tab" aria-selected={kind !== "studio"} className={kind !== "studio" ? "segment-active" : ""} onClick={() => setKind("all")}>
                    <ShoppingBag size={16} /> Market
                  </button>
                  <button type="button" role="tab" aria-selected={kind === "studio"} className={kind === "studio" ? "segment-active" : ""} onClick={() => setKind("studio")}>
                    Studio
                  </button>
                </div>
                <p className="seller-prompt">Are you a creator? <button type="button" onClick={() => setActiveSection("Sell")}>Start selling <ArrowRight size={14} /></button></p>
              </div>

              <div className="listing-toolbar">
                <div className="chips-row" aria-label="Filter by category">
                  {categories.map((item) => (
                    <Chip key={item} active={category === item} onClick={() => setCategory(item)}>{item}</Chip>
                  ))}
                </div>
                <span className="results-label">{filteredListings.length} listings</span>
              </div>

              {filteredListings.length ? (
                <div className="listing-grid">
                  {filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      saved={savedIds.includes(listing.id)}
                      onToggleSaved={toggleSaved}
                      onOpen={openListing}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No matching listings"
                  copy="Try another keyword or clear your active filters to see all offers."
                  onReset={resetExplore}
                />
              )}
              <div className="discovery-note">
                <span><strong>Built around your business.</strong> Find practical templates or work directly with local creatives.</span>
                <button type="button" onClick={() => setKind("studio")}>Explore Studio <ArrowRight size={15} /></button>
              </div>
            </section>
          )}

          {activeSection === "Orders" && (
            <section className="page-section" aria-labelledby="orders-heading">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">YOUR ACTIVITY</p>
                  <h1 id="orders-heading">Orders</h1>
                  <p className="page-subtitle">Track downloads, deliveries and payments in one place.</p>
                </div>
                <div className="heading-stat"><span>All time</span><strong>04 <small>orders</small></strong></div>
              </div>
              <div className="summary-strip">
                <div><span className="summary-icon summary-blue"><Download size={17} /></span><span><small>Ready to download</small><strong>1 order</strong></span></div>
                <div><span className="summary-icon summary-amber"><ArrowDownUp size={17} /></span><span><small>In progress</small><strong>2 orders</strong></span></div>
                <div><span className="summary-icon summary-green"><Check size={17} /></span><span><small>Completed</small><strong>1 order</strong></span></div>
              </div>
              <div className="section-toolbar">
                <div className="chips-row">
                  {orderFilters.map((filter) => (
                    <Chip key={filter} active={activeOrderFilter === filter} onClick={() => setActiveOrderFilter(filter)}>{filter}</Chip>
                  ))}
                </div>
                <label className="compact-search"><Search size={16} /><input value={orderQuery} onChange={(event) => setOrderQuery(event.target.value)} placeholder="Find an order" /></label>
              </div>
              <div className="feed-heading"><h2>Recent orders</h2><span>{filteredOrders.length} orders</span></div>
              {filteredOrders.length ? (
                <div className="order-list">
                  {filteredOrders.map((order) => (
                    <article className="order-row" key={order.id}>
                      <Image src={order.image} alt="" width={76} height={76} className="order-image" unoptimized />
                      <div className="order-details">
                        <div className="order-id">#{order.id}</div>
                        <h3>{order.title}</h3>
                        <div className="order-meta"><span>{order.seller}</span><i /> <span>{order.date}</span></div>
                      </div>
                      <div className="order-end">
                        <StatusPill status={order.status} />
                        <strong>{formatPrice(order.price)}</strong>
                      </div>
                      {order.status === "Ready to download" && <button className="download-button" type="button" onClick={() => showToast("Your download is ready.")} aria-label="Download order"><Download size={17} /></button>}
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="No matching orders" copy="Try another search or clear your active status filter." onReset={() => { setOrderQuery(""); setActiveOrderFilter("All"); }} />
              )}
            </section>
          )}

          {activeSection === "Sell" && (
            <section className="page-section" aria-labelledby="sell-heading">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">SELLER WORKSPACE</p>
                  <h1 id="sell-heading">Your work, your way.</h1>
                  <p className="page-subtitle">Manage your listings and keep client work moving.</p>
                </div>
                <button className="button button-primary new-listing-button" type="button" onClick={() => setCreateOpen(true)}>
                  <Plus size={18} /> New listing
                </button>
              </div>
              <div className="seller-metrics">
                <div className="metric-card"><span className="metric-icon metric-sales"><ShoppingBag size={17} /></span><span>Published listings</span><strong>2 <small>live</small></strong><em>Available in Market</em></div>
                <div className="metric-card"><span className="metric-icon metric-earnings"><ArrowDownUp size={17} /></span><span>Needs attention</span><strong>1 <small>order</small></strong><em>Studio delivery due in 2 days</em></div>
                <div className="metric-card"><span className="metric-icon metric-rating"><Check size={17} /></span><span>Product sales</span><strong>23 <small>sales</small></strong><em>Across 2 published listings</em></div>
              </div>
              <div className="section-toolbar">
                <div className="chips-row">
                  {sellerFilters.map((filter) => (
                    <Chip key={filter} active={activeSellerFilter === filter} onClick={() => setActiveSellerFilter(filter)}>{filter}</Chip>
                  ))}
                </div>
                <label className="compact-search"><Search size={16} /><input value={sellerQuery} onChange={(event) => setSellerQuery(event.target.value)} placeholder="Find a listing" /></label>
              </div>
              <div className="feed-heading"><h2>Workspace</h2><span>{filteredSellerItems.length} items</span></div>
              {filteredSellerItems.length ? (
                <div className="seller-list">
                  {filteredSellerItems.map((item) => (
                    <article className="seller-row" key={item.id}>
                      <Image src={item.image} alt="" width={76} height={76} className="order-image" unoptimized />
                      <div className="order-details">
                        <div className="seller-row-top"><StatusPill status={item.status} /><span>{item.detail}</span></div>
                        <h3>{item.title}</h3>
                        <div className="order-meta"><span>{item.delivery}</span><i /><span>{item.category}</span></div>
                      </div>
                      <strong className="seller-price">{formatPrice(item.price)}</strong>
                      <button className="row-more" type="button" aria-label={`More options for ${item.title}`} onClick={() => showToast(`${item.title} · Seller options`)}>···</button>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="No matching items" copy="Try another search or clear your active filter." onReset={() => { setSellerQuery(""); setActiveSellerFilter("All"); }} />
              )}
            </section>
          )}

          {activeSection === "Account" && (
            <section className="page-section" aria-labelledby="account-heading">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">YOUR PROFILE</p>
                  <h1 id="account-heading">Account</h1>
                  <p className="page-subtitle">Manage your profile, preferences and payout details.</p>
                </div>
              </div>
              <div className="account-profile-card">
                <Image src="/images/kofi-mensah.webp" alt="Kofi Mensah" width={68} height={68} className="account-avatar" unoptimized />
                <div className="account-profile-copy">
                  <h2>{user?.user_metadata.full_name || "Kofi Mensah"}</h2>
                  <p>{user?.email || "kofi.mensah@afrodesk.cm"}</p>
                  <span className="verified-label"><ShieldCheck size={14} /> Verified account</span>
                </div>
                <button type="button" className="button button-outline" onClick={() => showToast("Profile editing is coming soon.")}>Edit profile</button>
              </div>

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
            onClick={() => setActiveSection(label)}
          >
            <Icon size={21} strokeWidth={activeSection === label ? 2.2 : 1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {filterOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterOpen(false); }}>
          <section className="modal-card filter-modal" role="dialog" aria-modal="true" aria-labelledby="filter-title">
            <div className="modal-heading">
              <div><p className="eyebrow">REFINE YOUR SEARCH</p><h2 id="filter-title">Filter &amp; sort</h2></div>
              <button type="button" className="icon-button" aria-label="Close filters" onClick={() => setFilterOpen(false)}><X size={19} /></button>
            </div>
            <div className="modal-field">
              <span>Sort by</span>
              <div className="sort-options">
                {([
                  ["relevance", "Relevance"],
                  ["low", "Price: low to high"],
                  ["high", "Price: high to low"],
                ] as const).map(([value, label]) => (
                  <button key={value} type="button" className={sortMode === value ? "sort-option sort-option-active" : "sort-option"} onClick={() => setSortMode(value)}>
                    {label}{sortMode === value && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>
            <div className="modal-field">
              <div className="price-label"><span>Maximum price</span><strong>{formatPrice(maxPrice)}</strong></div>
              <input type="range" min={5000} max={50000} step={2500} value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} />
              <div className="range-labels"><span>5,000 FCFA</span><span>50,000 FCFA</span></div>
            </div>
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={() => { setSortMode("relevance"); setMaxPrice(50000); }}>Reset</button>
              <button type="button" className="button button-primary" onClick={() => setFilterOpen(false)}>Show {filteredListings.length} listings</button>
            </div>
          </section>
        </div>
      )}

      {createOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
          <section className="modal-card create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
            <div className="modal-heading">
              <div><p className="eyebrow">SELL ON AFRODESK</p><h2 id="create-title">Create a listing</h2></div>
              <button type="button" className="icon-button" aria-label="Close listing form" onClick={() => setCreateOpen(false)}><X size={19} /></button>
            </div>
            <form className="create-form" onSubmit={(event) => void handleCreateListing(event)}>
              <label>Listing title<input name="title" placeholder="e.g. Social media launch kit" required maxLength={90} /></label>
              <div className="form-two-col">
                <label>Price (FCFA)<input name="price" type="number" min="1" step="1" placeholder="7500" required /></label>
                <label>Category<select name="category" defaultValue="Templates"><option>Templates</option><option>Branding</option><option>Invoices &amp; docs</option></select></label>
              </div>
              <label>Listing type<select name="kind" defaultValue="market"><option value="market">Digital product · Market</option><option value="studio">Creative service · Studio</option></select></label>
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
