import { requireUser } from "@/lib/server"; import { db } from "@/lib/db"; import { categories } from "@/lib/db/schema"; import { eq } from "drizzle-orm"; import { PageHeader } from "@/components/PageHeader"; import { ProductForm } from "../ProductForm";
export const dynamic="force-dynamic";
export default async function NewProduct(){ const {user,t}=await requireUser("products",true); const cats=await db().select().from(categories).where(eq(categories.storeId,user.storeId)); return <div><PageHeader title={t("new_record",{name:t("product")})}/><ProductForm cats={cats}/></div>; }
