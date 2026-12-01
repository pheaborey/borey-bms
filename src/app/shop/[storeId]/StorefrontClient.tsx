"use client";
import Link from "next/link";
import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import { formatMoney } from "@/lib/format";
import { logoutStorefrontAccount } from "./account/actions";

type StorefrontProduct = {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  available: boolean;
  hasImage: boolean;
};

type CartLine = { productId: number; qty: number };
type Shopper = { id: number; name: string; email: string | null; phone: string | null; address: string | null } | null;

function parseCart(value: string): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is CartLine =>
      typeof line?.productId === "number" && Number.isInteger(line.productId) &&
      typeof line?.qty === "number" && Number.isFinite(line.qty) && line.qty > 0,
    );
  } catch {
    return [];
  }
}

export function StorefrontClient({ storeId, storeName, settings, products, categories, shopper }: {
  storeId: string;
  storeName: string;
  settings: Record<string, string>;
  products: StorefrontProduct[];
  categories: string[];
  shopper: Shopper;
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const currency = settings.currency || "USD";
  const money = (amount: number) => formatMoney(amount, currency);
  const cartKey = `borey-shop-cart:${storeId}`;
  const cartValue = useSyncExternalStore(
    callback => {
      window.addEventListener("storage", callback);
      window.addEventListener("borey-shop-cart-change", callback);
      return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener("borey-shop-cart-change", callback);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(cartKey) || "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]",
  );
  const cart = useMemo(() => parseCart(cartValue), [cartValue]);
  function updateCart(update: (current: CartLine[]) => CartLine[]) {
    const next = update(cart);
    window.localStorage.setItem(cartKey, JSON.stringify(next));
    window.dispatchEvent(new Event("borey-shop-cart-change"));
  }

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(product =>
      (!category || product.category === category) &&
      (!term || `${product.name} ${product.sku} ${product.description || ""}`.toLowerCase().includes(term)),
    );
  }, [products, category, query]);
  const productById = useMemo(() => new Map(products.map(product => [product.id, product])), [products]);
  const cartItems = cart.flatMap(line => {
    const product = productById.get(line.productId);
    return product ? [{ ...line, product }] : [];
  });
  const itemCount = cartItems.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = cartItems.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const parsedTaxRate = Number(settings.tax_rate || 0);
  const taxRate = Number.isFinite(parsedTaxRate) ? Math.min(100, Math.max(0, parsedTaxRate)) : 0;
  const tax = Math.round(subtotal * taxRate) / 100;
  const total = subtotal + tax;

  function addToCart(product: StorefrontProduct) {
    if (!product.available) return;
    setError("");
    updateCart(current => {
      const line = current.find(item => item.productId === product.id);
      if (line) {
        if (line.qty >= 10000) return current;
        return current.map(item => item.productId === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...current, { productId: product.id, qty: 1 }];
    });
    setCartOpen(true);
  }

  function changeQuantity(productId: number, qty: number) {
    const product = productById.get(productId);
    if (!product) return;
    if (qty <= 0) {
      updateCart(current => current.filter(item => item.productId !== productId));
      return;
    }
    updateCart(current => current.map(item => item.productId === productId
      ? { ...item, qty: Math.min(10000, qty) }
      : item,
    ));
  }

  async function submitOrder(formData: FormData) {
    setError("");
    if (!cartItems.length) {
      setError("Your cart is empty.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/shop/${encodeURIComponent(storeId)}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cartItems.map(({ productId, qty }) => ({ productId, qty })),
          customer: {
            name: String(formData.get("name") || ""),
            email: String(formData.get("email") || ""),
            phone: String(formData.get("phone") || ""),
            address: String(formData.get("address") || ""),
          },
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error || "We could not place your order. Please try again.");
        return;
      }
      setOrderNumber(result.orderNumber);
      updateCart(() => []);
      setCartOpen(false);
    } catch {
      setError("We could not connect to the store. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const companyName = settings.company_name || storeName;
  return <div className="min-h-screen bg-[#f7f8f6] text-[#18312a]">
    <div className="bg-[#153d32] px-4 py-2 text-center text-xs font-medium tracking-wide text-white/85">
      A thoughtful selection from {companyName}
    </div>
    <header className="sticky top-0 z-30 border-b border-[#e5e9e4] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href={`/shop/${encodeURIComponent(storeId)}`} className="min-w-0">
          <span className="block truncate text-lg font-bold tracking-tight text-[#163e32] sm:text-xl">{companyName}</span>
          <span className="hidden text-xs text-[#728078] sm:block">Curated for everyday living</span>
        </Link>
        <label className="hidden max-w-md flex-1 items-center gap-2 rounded-full border border-[#e3e8e2] bg-[#f7f8f6] px-4 py-2.5 md:flex">
          <span aria-hidden="true" className="text-[#718078]">⌕</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products" className="w-full bg-transparent text-sm outline-none placeholder:text-[#8b9690]" aria-label="Search products" />
        </label>
        <div className="flex shrink-0 items-center gap-2">
          {shopper ? <>
            <Link href={`/shop/${encodeURIComponent(storeId)}/account`} className="hidden rounded-full px-3 py-2 text-sm font-medium hover:bg-[#f1f4f1] sm:inline-flex">{shopper.name}</Link>
            <form action={logoutStorefrontAccount.bind(null, storeId)}><button className="hidden rounded-full px-3 py-2 text-sm text-[#627168] hover:bg-[#f1f4f1] sm:inline-flex">Sign out</button></form>
          </> : <Link href={`/shop/${encodeURIComponent(storeId)}/login`} className="rounded-full px-3 py-2 text-sm font-medium text-[#42584d] hover:bg-[#f1f4f1]">Sign in</Link>}
          <button onClick={() => setCartOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-[#1b5e4b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#164c3d]" aria-label={`Open cart, ${itemCount} items`}>
            <span>Bag</span><span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/20 px-1 text-xs">{itemCount}</span>
          </button>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search the collection" className="w-full rounded-full border border-[#e3e8e2] bg-[#f7f8f6] px-4 py-2.5 text-sm outline-none focus:border-[#1b5e4b]" aria-label="Search products" />
      </div>
    </header>

    <main>
      <section className="mx-auto max-w-7xl px-4 pb-9 pt-6 sm:px-6 sm:pb-14 sm:pt-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#163e32] px-6 py-10 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-16 h-72 w-72 rounded-full border border-white/10" />
          <div className="relative max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium tracking-wide text-white/85">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c4dd9e]" /> {storeName}
            </div>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">Good things, chosen with care.</h1>
            <p className="mt-5 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
              Explore our collection, find your favorites, and place an order in just a few clicks.
            </p>
            {(settings.company_phone || settings.company_address) && <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
              {settings.company_phone && <span>{settings.company_phone}</span>}
              {settings.company_address && <span>{settings.company_address}</span>}
            </div>}
            <a href="#collection" className="mt-8 inline-flex rounded-full bg-[#d6e7c1] px-5 py-3 text-sm font-semibold text-[#163e32] transition hover:bg-white">Explore collection <span className="ml-2">↓</span></a>
          </div>
        </div>
      </section>

      <section id="collection" className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#708078]">The collection</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Find your next favorite</h2>
          </div>
          <p className="text-sm text-[#718078]">{products.length} {products.length === 1 ? "item" : "items"} selected for you</p>
        </div>
        <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
          <button onClick={() => setCategory("")} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${!category ? "bg-[#1b5e4b] text-white" : "border border-[#dfe5df] bg-white text-[#52645a] hover:border-[#1b5e4b]"}`}>All products</button>
          {categories.map(name => <button key={name} onClick={() => setCategory(name)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${category === name ? "bg-[#1b5e4b] text-white" : "border border-[#dfe5df] bg-white text-[#52645a] hover:border-[#1b5e4b]"}`}>{name}</button>)}
        </div>
        {visibleProducts.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {visibleProducts.map(product => <article key={product.id} className="group overflow-hidden rounded-2xl border border-[#e5e9e4] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#edf1ec]">
              {product.hasImage
                ? <Image src={`/api/shop/${encodeURIComponent(storeId)}/products/${product.id}/image`} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />
                : <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_25%,#f8faf6,#e4ebe4_70%)]"><span className="grid h-16 w-16 place-items-center rounded-full border border-white/80 bg-white/75 text-2xl font-semibold text-[#1b5e4b] shadow-sm">{product.name.slice(0, 1).toUpperCase()}</span></div>}
              <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${product.available ? "bg-white/90 text-[#35604e]" : "bg-[#fce8e6] text-[#9b362c]"}`}>{product.available ? "In stock" : "Sold out"}</span>
            </div>
            <div className="p-3.5 sm:p-4">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#819087]">{product.category || "Collection"}</p>
              <h3 className="mt-1 truncate text-sm font-semibold text-[#1b342c] sm:text-base">{product.name}</h3>
              {product.description && <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-4 text-[#718078]">{product.description}</p>}
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#1b5e4b] sm:text-base">{money(Number(product.price))}</span>
                <button onClick={() => addToCart(product)} disabled={!product.available} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf3ec] text-lg font-medium text-[#1b5e4b] transition hover:bg-[#1b5e4b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Add ${product.name} to cart`}>+</button>
              </div>
            </div>
          </article>)}
        </div> : <div className="rounded-2xl border border-dashed border-[#d9e1d9] bg-white px-6 py-16 text-center">
          <p className="text-lg font-semibold">{products.length ? "No products match your search." : "The collection is being prepared."}</p>
          <p className="mt-2 text-sm text-[#718078]">{products.length ? "Try another search or category." : "Please check back soon."}</p>
        </div>}
      </section>
    </main>

    <footer className="border-t border-[#e2e8e1] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div><p className="font-semibold text-[#183f33]">{companyName}</p><p className="mt-1 text-xs text-[#718078]">A better way to shop local.</p></div>
        <div className="flex flex-col gap-1 text-xs text-[#718078] sm:items-end">
          {settings.company_phone && <a href={`tel:${settings.company_phone}`} className="hover:text-[#1b5e4b]">{settings.company_phone}</a>}
          {settings.company_email && <a href={`mailto:${settings.company_email}`} className="hover:text-[#1b5e4b]">{settings.company_email}</a>}
          {settings.company_address && <span>{settings.company_address}</span>}
        </div>
      </div>
    </footer>

    {orderNumber && <div className="fixed inset-0 z-50 grid place-items-center bg-[#10251f]/55 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="order-success-title" className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e6f3e8] text-2xl text-[#1b7a50]">✓</div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#738078]">Order received</p>
        <h2 id="order-success-title" className="mt-2 text-2xl font-semibold">Thank you for your order</h2>
        <p className="mt-3 text-sm leading-6 text-[#68776f]">We received order <strong className="text-[#1b5e4b]">{orderNumber}</strong>. The store will confirm availability and delivery details with you. Pay on delivery or when collecting.</p>
        <button onClick={() => setOrderNumber("")} className="btn btn-primary btn-block mt-7">Continue shopping</button>
      </section>
    </div>}

    {cartOpen && <div className="fixed inset-0 z-40 bg-[#10251f]/45" onClick={() => setCartOpen(false)}>
      <aside role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={event => event.stopPropagation()} className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-[#fafbf9] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e3e8e2] bg-white px-5 py-4 sm:px-7">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#79877f]">Your selection</p><h2 id="cart-title" className="mt-1 text-xl font-semibold">Shopping bag <span className="text-sm font-normal text-[#7b8981]">({itemCount})</span></h2></div>
          <button onClick={() => setCartOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#f0f3ef]" aria-label="Close cart">×</button>
        </div>
        {orderNumber ? <div className="flex-1 p-6 text-center">
          <p className="mt-12 text-lg font-semibold">Order placed</p><p className="mt-2 text-sm text-[#68776f]">{orderNumber}</p>
        </div> : <>
          <div className="flex-1 overflow-y-auto p-5 sm:p-7">
            {!cartItems.length ? <div className="py-16 text-center"><p className="font-medium">Your bag is waiting.</p><p className="mt-2 text-sm text-[#718078]">Add something you love from the collection.</p><button onClick={() => setCartOpen(false)} className="mt-5 font-semibold text-[#1b5e4b]">Continue browsing</button></div> : <>
              <div className="space-y-4">
                {cartItems.map(({ product, qty }) => <div key={product.id} className="flex gap-4 border-b border-[#e3e8e2] pb-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#edf1ec]">
                    {product.hasImage ? <Image src={`/api/shop/${encodeURIComponent(storeId)}/products/${product.id}/image`} alt="" fill sizes="80px" className="object-cover" /> : <div className="grid h-full place-items-center text-xl text-[#1b5e4b]">{product.name.slice(0, 1).toUpperCase()}</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{product.name}</p><p className="mt-1 text-sm text-[#1b5e4b]">{money(Number(product.price))}</p>
                    <div className="mt-2 inline-flex items-center rounded-full border border-[#dfe5df] bg-white">
                      <button onClick={() => changeQuantity(product.id, qty - 1)} className="h-8 w-8 text-lg text-[#53665b]" aria-label={`Decrease ${product.name} quantity`}>−</button>
                      <span className="w-7 text-center text-sm">{qty}</span>
                      <button onClick={() => changeQuantity(product.id, qty + 1)} disabled={qty >= 10000} className="h-8 w-8 text-lg text-[#53665b] disabled:opacity-40" aria-label={`Increase ${product.name} quantity`}>+</button>
                    </div>
                  </div>
                  <span className="pt-1 text-sm font-semibold">{money(Number(product.price) * qty)}</span>
                </div>)}
              </div>
              <form action={submitOrder} className="mt-7">
                <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Delivery details</h3>{!shopper && <Link href={`/shop/${encodeURIComponent(storeId)}/signup`} className="text-xs font-semibold text-[#1b5e4b]">Create an account</Link>}</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="field sm:col-span-2"><span className="label">Full name *</span><input name="name" className="input bg-white" defaultValue={shopper?.name || ""} autoComplete="name" maxLength={120} required /></label>
                  <label className="field"><span className="label">Phone *</span><input name="phone" className="input bg-white" defaultValue={shopper?.phone || ""} autoComplete="tel" maxLength={40} required /></label>
                  <label className="field"><span className="label">Email</span><input name="email" type="email" className="input bg-white" defaultValue={shopper?.email || ""} autoComplete="email" maxLength={254} /></label>
                  <label className="field sm:col-span-2"><span className="label">Delivery address *</span><textarea name="address" className="textarea bg-white" defaultValue={shopper?.address || ""} autoComplete="street-address" rows={2} maxLength={300} required /></label>
                </div>
                <div className="mb-5 rounded-2xl bg-[#eff3ed] p-4 text-sm">
                  <div className="flex justify-between"><span className="text-[#68776f]">Subtotal</span><span>{money(subtotal)}</span></div>
                  <div className="mt-2 flex justify-between"><span className="text-[#68776f]">Tax ({taxRate}%)</span><span>{money(tax)}</span></div>
                  <div className="mt-3 flex justify-between border-t border-[#dce4db] pt-3 text-base font-semibold"><span>Total</span><span>{money(total)}</span></div>
                </div>
                <p className="mb-4 text-xs leading-5 text-[#718078]">No payment is taken online. Pay on delivery or when collecting your order.</p>
                {error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0ee] px-4 py-3 text-sm text-[#a33328]">{error}</p>}
                <button className="btn btn-primary btn-block rounded-full py-3" disabled={busy}>{busy ? "Placing order..." : "Place order"}</button>
              </form>
            </>}
          </div>
        </>}
      </aside>
    </div>}
  </div>;
}
