import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountForm } from "./_components/AccountForm";
import { getStorefrontCustomer, getStorefrontStore } from "@/lib/storefront";

export async function AccountPage({ params, mode }: {
  params: Promise<{ storeId: string }>;
  mode: "login" | "signup";
}) {
  const { storeId } = await params;
  const shop = await getStorefrontStore(storeId);
  if (!shop) notFound();
  if (await getStorefrontCustomer(storeId)) redirect(`/shop/${encodeURIComponent(storeId)}`);

  return <>
    <header className="border-b border-[#e5e9e4] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href={`/shop/${encodeURIComponent(storeId)}`} className="font-semibold text-[#183f33]">{shop.settings.company_name || shop.store.name}</Link>
        <span className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">Customer account</span>
      </div>
    </header>
    <AccountForm storeId={storeId} storeName={shop.settings.company_name || shop.store.name} mode={mode} />
  </>;
}
