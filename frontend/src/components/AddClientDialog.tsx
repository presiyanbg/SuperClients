import { useEffect, useMemo, useState } from "react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useClients } from "@/context/clients-context";
import { type Client } from "@/data/clients";
import { fetchClientStatuses } from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { clientPaintCount, paintForIndex } from "@/data/themes";
import { useTheme } from "@/context/theme-context";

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
  const { addClient, clients, updateClient } = useClients();
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [project, setProject] = useState("");
  const [about, setAbout] = useState("");
  const [status, setStatus] = useState("Lead");
  const [color, setColor] = useState<number | null>(client?.color ?? null);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const statusesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("client-statuses"),
      queryFn: fetchClientStatuses,
    }),
  );
  const statuses = statusesQuery.data || [];
  const usedColors = useMemo(() => {
    return new Map(
      clients
        .filter(
          (item): item is Client & { color: number } =>
            item.id !== client?.id && item.color !== undefined,
        )
        .map((item) => [item.color, item]),
    );
  }, [client?.color, client?.id, clients]);
  const colorChoices = useMemo(() => {
    const choices = Array.from({ length: clientPaintCount }, (_, index) => index);
    const currentColor = color ?? client?.color;

    return currentColor !== undefined && !choices.includes(currentColor)
      ? [...choices, currentColor]
      : choices;
  }, [client?.color, color]);
  const selectedColor =
    color ??
    client?.color ??
    colorChoices.find((option) => !usedColors.has(option)) ??
    clientPaintCount;

  useEffect(() => {
    if (!client) return;
    setName(client.name);
    setCompany(client.company);
    setEmail(client.email);
    setPhone(client.phone);
    setProject(client.project);
    setAbout(client.about);
    setStatus(client.status);
    setColor(client.color ?? null);
  }, [client]);

  const reset = () => {
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
    setProject("");
    setAbout("");
    setStatus(statuses[0]?.name || "Lead");
    setColor(null);
    setColorPickerOpen(false);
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
      color: selectedColor,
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
            data-onboarding="add-client"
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

          <Field label="Stick color">
            <button
              type="button"
              data-testid="client-color-picker"
              onClick={() => setColorPickerOpen(true)}
              className={cn(fieldClass, "flex items-center gap-3 text-left")}
            >
              <span
                aria-hidden
                className="h-5 w-5 shrink-0 rounded-full ring-1 ring-foreground/20"
                style={paintForIndex(selectedColor, theme)}
              />

              Choose a color
            </button>
          </Field>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground craft-shadow transition-transform hover:-translate-y-0.5"
          >
            {client ? "Save changes" : "Add to the table"}
          </button>
        </form>

        <Dialog
          open={colorPickerOpen}
          onOpenChange={setColorPickerOpen}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-none bg-card sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display tracking-wide">
                Choose a stick color
              </DialogTitle>

              <DialogDescription>
                Colors already assigned to another client cannot be selected.
              </DialogDescription>
            </DialogHeader>

            <TooltipProvider>
              <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
                {colorChoices.map((option) => {
                  const usedBy = usedColors.get(option);
                  const disabled = Boolean(usedBy);

                  return (
                    <Tooltip key={option}>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <button
                            type="button"
                            aria-label={`Color ${option + 1}`}
                            aria-pressed={selectedColor === option}
                            disabled={disabled}
                            onClick={() => {
                              setColor(option);
                              setColorPickerOpen(false);
                            }}
                            className={cn(
                              "h-10 w-10 rounded-full craft-shadow transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              disabled
                                ? "cursor-not-allowed opacity-35"
                                : "hover:scale-110",
                              selectedColor === option &&
                                "ring-4 ring-ring ring-offset-2 ring-offset-card",
                            )}
                            style={paintForIndex(option, theme)}
                          />
                        </span>
                      </TooltipTrigger>

                      {usedBy && (
                        <TooltipContent>
                          Already used by client {usedBy.name}
                        </TooltipContent>
                      )}
                    </Tooltip>
                  );
                })}
              </div>
            </TooltipProvider>
          </DialogContent>
        </Dialog>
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
