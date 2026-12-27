import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useCaseGuides } from "@/data/seo-pages";
import { SeoGuide } from "@/components/SeoGuide";
export function generateStaticParams(){return useCaseGuides.map((guide)=>({slug:guide.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const guide=useCaseGuides.find((item)=>item.slug===slug);return guide?{title:guide.title,description:guide.description,alternates:{canonical:`/use-cases/${guide.slug}`}}:{};}
export default async function UseCaseGuidePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const guide=useCaseGuides.find((item)=>item.slug===slug);if(!guide)notFound();return <SeoGuide guide={guide} prefix="use-cases"/>;}
