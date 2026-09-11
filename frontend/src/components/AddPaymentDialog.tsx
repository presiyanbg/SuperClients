import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { DialogLoader } from "@/components/DialogLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useClients } from "@/context/clients-context";
import { useJobs } from "@/context/jobs-context";
import { type JobPayment } from "@/data/jobs";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

export function AddPaymentDialog({
  payment,
  trigger,
}: {
  payment?: JobPayment;
  trigger?: React.ReactNode;
}) {
  const { clients } = useClients();
  const { jobs, addPayment, updatePayment, removePayment } = useJobs();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [jobId, setJobId] = useState("");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [paid, setPaid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (payment) {
      setClientId(payment.clientId);
      setJobId(payment.jobId || "");
      setLabel(payment.label);
      setAmount(String(payment.amount));
      setDate(payment.date);
      setPaid(payment.paid);
      return;
    }
    setClientId("");
    setJobId("");
    setDate((current) => current || new Date().toISOString().slice(0, 10));
  }, [open, payment, clients]);

  const clientJobs = jobs.filter((job) => job.clientId === clientId);

  useEffect(() => {
    if (!payment && jobId && !clientJobs.some((job) => job.id === jobId))
      setJobId("");
  }, [clientId, clientJobs, jobId, payment]);

  const reset = () => {
    setClientId("");
    setJobId("");
    setLabel("");
    setAmount("");
    setDate("");
    setPaid(false);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number.parseFloat(amount);
    if (
      isSubmitting ||
      !clientId ||
      !label.trim() ||
      !Number.isFinite(value) ||
      value <= 0
    )
      return;
    const data = {
      clientId,
      jobId: jobId || null,
      label: label.trim(),
      amount: Math.round(value * 100) / 100,
      date,
      paid,
    };
    setIsSubmitting(true);
    try {
      if (payment)
        await updatePayment(payment.id, {
          label: data.label,
          amount: data.amount,
          date: data.date,
          paid: data.paid,
        });
      else await addPayment(data);
      reset();
      setOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async () => {
    if (!payment || !window.confirm(`Delete ${payment.label}?`)) return;
    await removePayment(payment.id);
    reset();
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
            data-testid="payment-create-button"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" /> Add payment
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-lg">
        {isSubmitting && (
          <DialogLoader
            label={payment ? "Saving payment changes" : "Adding payment"}
          />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {payment ? "Edit payment" : "New payment"}
          </DialogTitle>
          <DialogDescription>
            {payment
              ? "Update this payment in your ledger."
              : "Record a payment for a client."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          data-testid="payment-form"
          className="space-y-4"
        >
          <Field label="Client">
            <select
              disabled={!!payment}
              className={fieldClass}
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              required
            >
              <option value="">Select a client</option>
              {clients.map((client) => (
                <option
                  key={client.id}
                  value={client.id}
                >
                  {client.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Job">
            <select
              disabled={!!payment}
              className={fieldClass}
              value={jobId}
              onChange={(event) => setJobId(event.target.value)}
            >
              <option value="">No specific job</option>
              {clientJobs.map((job) => (
                <option
                  key={job.id}
                  value={job.id}
                >
                  #{job.number} · {job.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Label">
            <input
              className={fieldClass}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Deposit"
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount">
              <input
                type="number"
                min="0.01"
                step="0.01"
                className={fieldClass}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="500.00"
                required
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={fieldClass}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Payment status">
            <select
              className={fieldClass}
              value={paid ? "paid" : "due"}
              onChange={(event) => setPaid(event.target.value === "paid")}
            >
              <option value="due">Due</option>
              <option value="paid">Paid</option>
            </select>
          </Field>
          <div className="flex gap-3">
            {payment && (
              <button
                type="button"
                onClick={() => void remove()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-rose/45 px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-rose/65"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
            >
              {payment ? "Save changes" : "Add payment"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
