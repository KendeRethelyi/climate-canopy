"use client";

import { useState } from "react";
import { Download, Upload, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogAction,AlertDialogCancel } from "@/components/ui/alert-dialog";
import { REPOSITORY,MODEL_VERSION,emptyStore,storeSchema,today,type CanopyStore } from "@/lib/canopy";
import { downloadFile,deleteStore } from "@/lib/local-store";

export function ProjectFooter({onData}:{onData?:()=>void}) {
  return <footer className="project-footer"><div><b>Climate Canopy</b><span>Public beta {MODEL_VERSION}</span></div><nav aria-label="Project information"><a href="/about">About</a><a href="/methodology">Methodology</a><a href="/privacy">Privacy</a><a href="/impressum">Impressum</a><a href="/contact">Contact & feedback</a><a href={REPOSITORY} target="_blank" rel="noreferrer">Source code</a>{onData&&<button onClick={onData}>Your data</button>}</nav></footer>;
}

export function DataDialog({open,onOpenChange,data,onRestore}:{open:boolean;onOpenChange:(open:boolean)=>void;data:CanopyStore;onRestore:(data:CanopyStore)=>Promise<void>}) {
  const [pending,setPending]=useState<CanopyStore|null>(null);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const exportData=()=>{downloadFile(`climate-canopy-${today()}.json`,new Blob([JSON.stringify({format:"climate-canopy-backup",exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"}));toast.success("Backup downloaded, including saved receipts.");};
  const importData=async(file:File)=>{
    setError("");
    try{
      if(file.size>32*1024*1024)throw new Error("This backup is larger than the 32 MB import limit.");
      const json=JSON.parse(await file.text());
      if(json.format!=="climate-canopy-backup")throw new Error("Choose a Climate Canopy backup file.");
      const parsed=storeSchema.safeParse(json.data);
      if(!parsed.success)throw new Error("This backup contains invalid or unsupported records. Your current data has not changed.");
      setPending(parsed.data);
    }catch(e){setError(e instanceof Error?e.message:"The backup could not be read.");}
  };
  const replace=async()=>{
    if(!pending)return;setBusy(true);
    try{await onRestore(pending);setPending(null);toast.success("Backup restored on this device.");}catch{setError("The backup could not be saved. Your current journal is still open.");}finally{setBusy(false);}
  };
  const clear=async()=>{
    setBusy(true);
    try{await onRestore(emptyStore());await deleteStore();setConfirmDelete(false);toast.success("Climate Canopy records and receipts removed from this browser. Downloaded backups remain available.");}catch{setError("Could not finish clearing this browser. Please try again.");}finally{setBusy(false);}
  };
  return <><Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="journal-dialog"><DialogHeader><DialogTitle>Your data, on this device</DialogTitle><DialogDescription>Your journal and receipts are stored in this browser. A different device or domain starts a separate journal. Clearing browser data can erase it.</DialogDescription></DialogHeader>
    <div className="data-summary"><span>{data.history.length} snapshots</span><span>{data.experiments.length} experiments</span><span>{data.contributions.length} contributions</span></div>
    <Button className="calm-action" onClick={exportData}><Download /> Download full backup</Button>
    <p className="muted-copy">Backups include your notes, donation amounts and any receipt files. Keep them private. They are not encrypted.</p>
    <div className="field"><Label htmlFor="import-backup">Restore a backup, JSON up to 32 MB</Label><Input id="import-backup" type="file" accept=".json,application/json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void importData(f);e.target.value="";}} /></div>
    {error&&<p role="alert" className="storage-notice">{error}</p>}
    {data.history.length>0&&<details className="info-details"><summary>Footprint history</summary><p className="muted-copy">Compare the same test type and model version. A change in method can change the result even if your life stayed the same.</p><ol className="history-list">{[...data.history].reverse().map((b,i)=><li key={`${b.savedAt}-${i}`}><time>{b.savedAt.slice(0,10)}</time><b>{b.total.toFixed(1)} t CO₂e/year</b><span>{b.mode} · model {b.modelVersion??"0.1 legacy"}</span></li>)}</ol></details>}
    <Button variant="outline" onClick={()=>setConfirmDelete(true)} disabled={busy}><Trash2 /> Delete this device’s journal</Button>
  </DialogContent></Dialog>
  <AlertDialog open={!!pending} onOpenChange={v=>!v&&!busy&&setPending(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Replace this device’s journal?</AlertDialogTitle><AlertDialogDescription>The backup contains {pending?.history.length} snapshots, {pending?.experiments.length} experiments and {pending?.contributions.length} contributions. It will replace the current records. Download your current backup first if you want to keep both.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e=>{e.preventDefault();void replace();}}><Upload /> {busy?"Restoring…":"Replace with this backup"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  <AlertDialog open={confirmDelete} onOpenChange={v=>!busy&&setConfirmDelete(v)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete your local records and receipts?</AlertDialogTitle><AlertDialogDescription>This removes Climate Canopy data from this browser, including records from the earlier prototype. Downloaded backups and provider records are unaffected. You can recover only from a backup you saved.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Keep my journal</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={busy} onClick={e=>{e.preventDefault();void clear();}}>{busy?"Deleting…":"Delete local journal"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
