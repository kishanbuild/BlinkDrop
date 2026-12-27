import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { transferGuides } from "@/data/seo-pages";
import { SeoGuide } from "@/components/SeoGuide";
export function generateStaticParams(){return transferGuides.map((guide)=>({slug:guide.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const guide=transferGuides.find((item)=>item.slug===slug);return guide?{title:guide.title,description:guide.description,alternates:{canonical:`/transfer/${guide.slug}`}}:{};}
export default async function TransferGuidePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const guide=transferGuides.find((item)=>item.slug===slug);if(!guide)notFound();return <SeoGuide guide={guide} prefix="transfer"/>;}
