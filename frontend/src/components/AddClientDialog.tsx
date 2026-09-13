import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { DialogLoader } from "@/components/DialogLoader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useClients } from "@/context/clients-context";
import { type Client } from "@/data/clients";
import { fetchClientStatuses } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";

const fieldClass =
  "w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40";

export function AddClientDialog({
  client,
  trigger,
  onSuccess,
}: {
  client?: Client;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}) {
  const { addClient, updateClient } = useClients();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [project, setProject] = useState("");
  const [about, setAbout] = useState("");
  const [status, setStatus] = useState("Lead");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const statusesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("client-statuses"),
      queryFn: fetchClientStatuses,
    }),
  );
  const statuses = statusesQuery.data || [];

  useEffect(() => {
    if (!client) return;
    setName(client.name);
    setCompany(client.company);
    setEmail(client.email);
    setPhone(client.phone);
    setProject(client.project);
    setAbout(client.about);
    setStatus(client.status);
  }, [client]);

  const reset = () => {
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
    setProject("");
    setAbout("");
    setStatus(statuses[0]?.name || "Lead");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;
    const data = {
      name: name.trim(),
      company: company.trim() || "Independent",
      email: email.trim(),
      phone: phone.trim(),
      project: project.trim() || "New project",
      about: about.trim() || "No details yet.",
      status,
    };
    setIsSubmitting(true);

    try {
      if (client) {
        await updateClient({ ...client, ...data });
      } else {
        await addClient(data);
      }
      reset();
      setOpen(false);
      onSuccess?.();
    } finally {
      setIsSubmitting(false);
    }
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
            data-testid="client-create-button"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" /> Add client
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-lg">
        {isSubmitting && (
          <DialogLoader
            label={client ? "Saving client changes" : "Adding client"}
          />
        )}

        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            {client ? "Edit client" : "New client"}
          </DialogTitle>
          <DialogDescription>
            {client
              ? "Update this client on your craft table."
              : "Paint a fresh stick for your craft table."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={submit}
          data-testid="client-form"
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input
                className={fieldClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pip Harlow"
                required
              />
            </Field>
            <Field label="Company">
              <input
                className={fieldClass}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Harlow Bakes"
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={fieldClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pip@example.com"
              />
            </Field>
            <Field label="Phone">
              <input
                className={fieldClass}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
              />
            </Field>
          </div>

          <Field label="Project">
            <input
              className={fieldClass}
              value={project}
              onChange={(e) => setProject(e.target.value)}
              placeholder="Brand refresh"
            />
          </Field>

          <Field label="About">
            <textarea
              className={cn(fieldClass, "min-h-24 resize-none")}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="A few details about this client…"
            />
          </Field>

          <Field label="Status">
            <div className="flex flex-wrap gap-2">
              {statuses.map((s: { id: string; name: string }) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatus(s.name)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                    status === s.name
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:bg-accent",
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </Field>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            {client ? "Save changes" : "Add to the table"}
          </button>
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
