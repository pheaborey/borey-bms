import { AccountPage } from "../AccountPage";

export const dynamic = "force-dynamic";

export default function StorefrontSignupPage({ params }: { params: Promise<{ storeId: string }> }) {
  return <AccountPage params={params} mode="signup" />;
}
