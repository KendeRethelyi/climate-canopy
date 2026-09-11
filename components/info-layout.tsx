/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation restores the device-local journal and avoids the current vinext Link runtime incompatibility. */
import { Sprout, ArrowLeft } from "lucide-react";
import { ProjectFooter } from "./project-info";
export function InfoLayout({title,intro,children}:{title:string;intro:string;children:React.ReactNode}) {
  return <main className="info-page"><a className="info-brand" href="/"><Sprout /> Climate Canopy</a><a className="back-link" href="/"><ArrowLeft /> Back to your journal</a><header><p className="eyebrow">Climate Canopy · Public beta 0.2</p><h1>{title}</h1><p>{intro}</p></header><div className="info-content">{children}</div><ProjectFooter /></main>;
}
