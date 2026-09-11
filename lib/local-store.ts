import { emptyStore, storeSchema, type CanopyStore, type Receipt } from "./canopy";

const DATABASE = "climate-canopy";
const KEY = "personal-data-v4";
const legacyKeys = ["baseline", "contributions", "actions", "petitions"];

async function database(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DATABASE,1);
    request.onupgradeneeded=()=>request.result.createObjectStore("journal");
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(new Error("This browser could not open local storage."));
  });
}
export async function loadStore():Promise<CanopyStore> {
  const db=await database();
  const saved=await new Promise<unknown>((resolve,reject)=>{
    const tx=db.transaction("journal","readonly");
    const r=tx.objectStore("journal").get(KEY);
    r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
    tx.oncomplete=()=>db.close();
  });
  if(saved) return storeSchema.parse(saved);
  const result=emptyStore();
  const read=(key:string)=>{const s=localStorage.getItem(`climate-canopy-v3-${key}`);return s?JSON.parse(s):null;};
  result.baseline=read("baseline");
  result.history=result.baseline?[result.baseline]:[];
  result.contributions=read("contributions")??[];
  result.completedActions=read("actions")??[];
  result.signedPetitions=read("petitions")??[];
  return storeSchema.parse(result);
}
export async function saveStore(value:CanopyStore) {
  const parsed=storeSchema.parse(value);
  const db=await database();
  return new Promise<void>((resolve,reject)=>{
    const tx=db.transaction("journal","readwrite");
    tx.objectStore("journal").put(parsed,KEY);
    tx.oncomplete=()=>{db.close();resolve();};
    tx.onerror=()=>{db.close();reject(new Error("Your browser could not save this update. Export a backup before closing the page."));};
    tx.onabort=()=>{db.close();reject(new Error("Saving was interrupted. Export a backup before closing the page."));};
  });
}
export async function deleteStore() {
  // Replace only Canopy's record. Leave unrelated origin storage untouched.
  await saveStore(emptyStore());
  for(const key of legacyKeys) localStorage.removeItem(`climate-canopy-v3-${key}`);
}
export function downloadFile(name:string,blob:Blob) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function readReceipt(file:File):Promise<Receipt> {
  if(file.size > 2*1024*1024) throw new Error("Choose a PDF, PNG or JPEG smaller than 2 MB.");
  const head=new Uint8Array(await file.slice(0,8).arrayBuffer());
  let mime="";
  if(head[0]===37&&head[1]===80&&head[2]===68&&head[3]===70) mime="application/pdf";
  if(head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71) mime="image/png";
  if(head[0]===255&&head[1]===216&&head[2]===255) mime="image/jpeg";
  if(!mime) throw new Error("This file is not a supported PDF, PNG or JPEG.");
  const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error("The file could not be read."));r.readAsDataURL(new Blob([file],{type:mime}));});
  return {name:file.name.slice(0,200),data};
}
export function downloadReceipt(receipt:Receipt) {
  const [prefix,encoded]=receipt.data.split(",");
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  downloadFile(receipt.name,new Blob([bytes],{type:prefix.slice(5).split(";")[0]}));
}
