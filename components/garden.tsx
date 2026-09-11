"use client";

import { useState } from "react";
import { Check, Sprout, CalendarDays, Pencil, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select,SelectTrigger,SelectValue,SelectContent,SelectItem } from "@/components/ui/select";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { experimentSchema, gardenStage, today, type Experiment, type SuggestedAction, type Baseline } from "@/lib/canopy";

export function Garden({experiments,history,onReview}:{experiments:Experiment[];history:Baseline[];onReview:(e:Experiment)=>void}) {
  const {count,stage}=gardenStage(experiments);
  const names=["A place to begin","Taking root","A growing canopy"];
  const active=experiments.filter(e=>e.status==="active");
  return <section className="panel garden-panel" aria-labelledby="garden-title">
    <div className="garden-scene" role="img" aria-label={`${names[stage]}: symbolic garden, ${count} completed experiments.`} style={{backgroundPosition:`${stage*50}% 50%`}} />
    <div className="garden-content">
      <p className="eyebrow">Your living journal</p><h3 id="garden-title">{names[stage]}</h3>
      <p>Small experiments become habits. Your garden grows when you record a measured result that meets your goal.</p>
      <div className="garden-counts"><span><strong>{count}</strong> experiments completed</span><span><strong>{active.length}</strong> in progress</span></div>
      <Progress value={Math.min(100,count/5*100)} aria-label={`${count} of 5 experiments toward a growing canopy`} />
      <p className="garden-note">{count===0?"Finish your first experiment to see new growth.":count<5?`${5-count} more completed experiments to reach the canopy stage.`:"Your canopy is flourishing. Each new experiment stays in your journal."} Plants are symbolic; they do not represent real trees or carbon credits.</p>
      {active.slice(0,2).map(e=><button className="garden-review" key={e.id} onClick={()=>onReview(e)}><CalendarDays /><span><b>{e.title}</b><small>Review {e.due}{e.due<today()?" · due for a check-in":""}</small></span><Pencil /></button>)}
      {history.length>1&&<p className="garden-note">{history.length} footprint snapshots saved. View them in Your data.</p>}
    </div>
  </section>;
}

export function ExperimentDialog({action,experiment,onClose,onSave}:{action:SuggestedAction|null;experiment:Experiment|null;onClose:()=>void;onSave:(value:Experiment)=>void}) {
  const initial=experiment;
  const [target,setTarget]=useState(initial?.target??1);
  const [unit,setUnit]=useState(initial?.unit??"completed trials");
  const [direction,setDirection]=useState<"at-least"|"at-most">(initial?.direction??"at-least");
  const [due,setDue]=useState(()=>initial?.due??new Date(Date.now()+7*86400000).toISOString().slice(0,10));
  const [measurement,setMeasurement]=useState(initial?.measurement?.toString()??"");
  const [note,setNote]=useState(initial?.note??"");
  const finished=initial?.status==="completed";
  const save=(complete:boolean)=>{
    const result=experimentSchema.safeParse({id:initial?.id??crypto.randomUUID(),actionId:initial?.actionId??action?.id,title:initial?.title??action?.title,target,unit,direction,due,started:initial?.started??today(),measurement:measurement===""?null:Number(measurement),note,status:complete?"completed":"active",completedAt:complete?today():undefined});
    if(!result.success){toast.error(result.error.issues[0]?.message??"Check your goal and result.");return;}
    onSave(result.data);onClose();toast.success(complete?"Result recorded. Your garden has grown.":"Experiment saved. Come back on your review date.");
  };
  return <Dialog open onOpenChange={open=>!open&&onClose()}><DialogContent className="journal-dialog"><DialogHeader><DialogTitle>{initial?"Review your experiment":"Start a small experiment"}</DialogTitle><DialogDescription>{initial?.title??action?.title}</DialogDescription></DialogHeader>
    <form onSubmit={e=>{e.preventDefault();save(false);}}>
      {action&&<p className="muted-copy">{action.firstStep}</p>}
      <div className="journal-fields">
        <div className="dual-field"><div className="field"><Label htmlFor="goal-direction">My goal</Label><Select value={direction} disabled={finished} onValueChange={v=>setDirection(v as typeof direction)}><SelectTrigger id="goal-direction"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="at-least">At least</SelectItem><SelectItem value="at-most">At most</SelectItem></SelectContent></Select></div><div className="field"><Label htmlFor="goal-number">Target number</Label><Input id="goal-number" type="number" min="0.01" max="1000000" step="any" required disabled={finished} value={target} onChange={e=>setTarget(Number(e.target.value))} /></div></div>
        <div className="field"><Label htmlFor="goal-unit">What you will measure</Label><Input id="goal-unit" required maxLength={60} disabled={finished} value={unit} onChange={e=>setUnit(e.target.value)} placeholder="e.g. car kilometres replaced over 4 weeks" /></div>
        <div className="field"><Label htmlFor="goal-date">Review date</Label><Input id="goal-date" type="date" min={initial?.started??today()} required disabled={finished} value={due} onChange={e=>setDue(e.target.value)} /></div>
        {initial&&<><div className="field"><Label htmlFor="goal-result">Measured result, {unit}</Label><Input id="goal-result" type="number" min="0" max="1000000" step="any" disabled={finished} value={measurement} onChange={e=>setMeasurement(e.target.value)} placeholder="Your actual result" /></div><div className="field"><Label htmlFor="goal-note">Evidence and what you learned</Label><Textarea id="goal-note" maxLength={2000} disabled={finished} value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Replaced the 12 km commute twice. Tracked in my travel diary." /></div><p className="muted-copy">Completion requires a measured result that meets your target and an evidence note. These records are your own reports.</p></>}
      </div>
      <DialogFooter className="mt-6">{finished?<Button type="button" variant="outline" onClick={()=>{onSave({...initial!,status:"active",completedAt:undefined});onClose();}}><RotateCcw /> Reopen experiment</Button>:<><Button type="submit" variant="outline">{initial?"Save check-in":"Start experiment"}</Button>{initial&&<Button type="button" className="calm-action" onClick={()=>save(true)}><Check /> Complete with evidence</Button>}</>}</DialogFooter>
    </form>
  </DialogContent></Dialog>;
}

export function ExperimentList({items,onReview}:{items:Experiment[];onReview:(e:Experiment)=>void}) {
  if(!items.length)return null;
  return <section className="panel journal-panel"><div className="section-heading"><div><p className="eyebrow">Progress you can inspect</p><h3>Your experiments</h3></div><Sprout /></div><div className="experiment-list">{[...items].reverse().map(e=><article key={e.id}><div><span className="ledger-status">{e.status==="completed"?"Completed with a result":"In progress"}</span><h4>{e.title}</h4><p>{e.direction==="at-least"?"At least":"At most"} {e.target} {e.unit} · review {e.due}</p>{e.measurement!==null&&<p><b>Measured: {e.measurement} {e.unit}</b></p>}{e.note&&<p>{e.note}</p>}</div><Button variant="outline" onClick={()=>onReview(e)}><Pencil /> {e.status==="completed"?"View result":"Check in"}</Button></article>)}</div></section>;
}

export function StartExperimentButton({action,onStart}:{action:SuggestedAction;onStart:(a:SuggestedAction)=>void}) {return <Button variant="outline" onClick={()=>onStart(action)}><Plus /> Start this experiment</Button>;}
