import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { fetchStatuses, type ApiStatus } from "@/lib/api";
import { weekStart, type Job } from "@/data/jobs";
import { cn } from "@/lib/utils";

const fieldClass = "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";
const hours = Array.from({ length: 10 }, (_, index) => index + 8);

export function AddJobDialog({ job, trigger }: { job?: Job; trigger?: React.ReactNode }) {
    const { clients } = useClients();
    const { addJob, addJobGroup, updateJob } = useJobs();
    const [open, setOpen] = useState(false);
    const [workStatuses, setWorkStatuses] = useState<ApiStatus[]>([]);
    const [clientId, setClientId] = useState("");
    const [number, setNumber] = useState("1");
    const [quantity, setQuantity] = useState("1");
    const [title, setTitle] = useState("");
    const [info, setInfo] = useState("");
    const [workStatusId, setWorkStatusId] = useState("");
    const [date, setDate] = useState(weekStart);
    const [hour, setHour] = useState("");
    const [duration, setDuration] = useState("1");

    useEffect(() => {
        if (!open) return;
        fetchStatuses("job-work-statuses").then((work) => {
            setWorkStatuses(work);
            if (!job) {
                setWorkStatusId((current) => current || work[0]?.id || "");
            }
        });
    }, [open, job]);

    useEffect(() => {
        if (!open) return;
        if (job) {
            setClientId(job.clientId);
            setNumber(String(job.number));
            setTitle(job.title);
            setInfo(job.info || "");
            setWorkStatusId(job.workStatusId || "");
            setDate(job.date);
            setHour(job.hour == null ? "" : String(job.hour));
            setDuration(String(job.duration));
        } else {
            setClientId((current) => current || clients[0]?.id || "");
            setNumber((current) => current || "1");
        }
    }, [open, job, clients]);

    const reset = () => {
        setClientId(""); setNumber("1"); setQuantity("1"); setTitle(""); setInfo(""); setWorkStatusId("");
        setDate(weekStart); setHour(""); setDuration("1");
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!clientId || !title.trim() || !workStatusId) return;
        const itemCount = Math.max(1, Math.min(100, Number(quantity) || 1));
        const data = {
            clientId, number: Number(number) || 1, title: title.trim(), info: info.trim(),
            status: (workStatuses.find((status) => status.id === workStatusId)?.key || "pending-work") as Job["status"],
            workStatusId,
            date, hour: hour === "" ? null : Number(hour), duration: Math.max(1, Number(duration) || 1),
        };
        if (job) await updateJob({ ...job, ...data });
        else if (itemCount > 1) await addJobGroup({ ...data, quantity: itemCount });
        else await addJob(data);
        reset(); setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger || <button type="button" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"><Plus className="h-4 w-4" /> New job</button>}</DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-2xl">
                <DialogHeader><DialogTitle className="font-display tracking-wide">{job ? "Edit job" : "New job"}</DialogTitle><DialogDescription>{job ? "Update this job on your craft table." : "Add a job to your working week."}</DialogDescription></DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Client"><select className={fieldClass} value={clientId} onChange={(event) => setClientId(event.target.value)} required><option value="">Select a client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></Field>
                        {Number(quantity) <= 1 && <Field label="Job number"><input type="number" min="1" className={fieldClass} value={number} onChange={(event) => setNumber(event.target.value)} required /></Field>}
                        {!job && <Field label="Quantity"><input type="number" min="1" max="100" className={fieldClass} value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></Field>}
                        <Field label="Title"><input className={fieldClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Packaging mockups" required /></Field>
                        <Field label="Date"><input type="date" className={fieldClass} value={date} onChange={(event) => setDate(event.target.value)} required /></Field>
                        <Field label="Work status"><select className={fieldClass} value={workStatusId} onChange={(event) => setWorkStatusId(event.target.value)} required><option value="">Select work status</option>{workStatuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select></Field>
                        <Field label="Start time"><select className={fieldClass} value={hour} onChange={(event) => setHour(event.target.value)}><option value="">Unassigned</option>{hours.map((value) => <option key={value} value={value}>{`${value > 12 ? value - 12 : value}:00 ${value >= 12 ? "PM" : "AM"}`}</option>)}</select></Field>
                        <Field label="Duration (hours)"><input type="number" min="1" max="10" className={fieldClass} value={duration} onChange={(event) => setDuration(event.target.value)} /></Field>
                    </div>
                    <Field label="Info"><textarea className={cn(fieldClass, "min-h-24 resize-none")} value={info} onChange={(event) => setInfo(event.target.value)} placeholder="Notes about this job" /></Field>
                    <button type="submit" className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5">{job ? "Save changes" : "Add job"}</button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return <label className="block space-y-1.5"><span className="text-xs font-semibold text-muted-foreground">{label}</span>{children}</label>;
}