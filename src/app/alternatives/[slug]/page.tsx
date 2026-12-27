import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternativeGuides } from "@/data/seo-pages";
import { SeoGuide } from "@/components/SeoGuide";
export function generateStaticParams(){return alternativeGuides.map((guide)=>({slug:guide.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const guide=alternativeGuides.find((item)=>item.slug===slug);return guide?{title:guide.title,description:guide.description,alternates:{canonical:`/alternatives/${guide.slug}`}}:{};}
export default async function AlternativeGuidePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const guide=alternativeGuides.find((item)=>item.slug===slug);if(!guide)notFound();return <SeoGuide guide={guide} prefix="alternatives"/>;}
