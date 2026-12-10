"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { Empty } from "@/components/ui";
import { api, type AdminProduct } from "@/lib/api";

export default function EditProduct() {
  const id = Number(useParams<{ id: string }>().id);
  const q = useQuery({ queryKey: ["product", id], queryFn: () => api<AdminProduct>(`/admin/products/${id}`) });
  if (q.isPending) return <div className="card panel"><div className="sk" style={{ height: 24, width: "40%" }} /><div className="sk" style={{ height: 200, marginTop: 16 }} /></div>;
  if (q.isError) return <div className="card"><Empty title="Product not found" action={<Link href="/products" className="btn btn-primary btn-sm">Back to products</Link>} /></div>;
  return <ProductForm key={q.data.updatedAt} product={q.data} />;
}
