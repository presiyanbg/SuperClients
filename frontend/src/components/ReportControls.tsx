import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Bug, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { getEcho } from "@/lib/echo";
import { ThemeQuickSwitcher } from "@/components/ThemeQuickSwitcher";
import {
  createReport,
  fetchAdminReportNotifications,
  fetchReportNotifications,
  markAdminReportNotificationsRead,
  markReportNotificationsRead,
  replyToReport,
  updateAdminReport,
  type Report,
} from "@/lib/api";

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;

function mergeReport(reports: Report[] | undefined, report: Report) {
  const existing = reports || [];
  const index = existing.findIndex((item) => item.id === report.id);
  const next = [...existing];

  if (index === -1) next.unshift(report);
  else next[index] = report;

  return next.sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

function readScreenshot(file: File): Promise<string> {
  if (!["image/png", "image/jpeg"].includes(file.type)) {
    return Promise.reject(new Error("Choose a PNG or JPEG screenshot."));
  }

  if (file.size > MAX_SCREENSHOT_BYTES) {
    return Promise.reject(new Error("Screenshot must be 5 MB or smaller."));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the screenshot."));
    reader.readAsDataURL(file);
  });
}

export function ReportControls({ collapsed = false }: { collapsed?: boolean }) {
  const { user } = useAuth();
  const currentRoute =
    typeof window === "undefined" ? "" : window.location.pathname;
  const queryClient = useQueryClient();
  const [reportOpen, setReportOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [screenshot, setScreenshot] = useState("");
  const [description, setDescription] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const isAdmin = user?.isAdmin === true;
  const notificationKey = useMemo(
    () => [isAdmin ? "admin-report-notifications" : "report-notifications"],
    [isAdmin],
  );
  const notifications = useQuery({
    queryKey: notificationKey,
    queryFn: isAdmin ? fetchAdminReportNotifications : fetchReportNotifications,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!user) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.private(isAdmin ? "admins" : `user.${user.id}`);
    channel.listen(".report.updated", ({ report }: { report: Report }) => {
      queryClient.setQueryData<Report[]>(notificationKey, (reports) =>
        mergeReport(reports, report),
      );
    });

    return () => echo.leave(isAdmin ? "admins" : `user.${user.id}`);
  }, [isAdmin, notificationKey, queryClient, user]);
  const unread = useMemo(
    () =>
      (notifications.data || []).reduce(
        (count, report) =>
          count +
          (isAdmin
            ? Number(report.adminUnread)
            : report.messages.filter(
                (message) => message.senderId !== user?.id && !message.readAt,
              ).length),
        0,
      ),
    [notifications.data, user?.id],
  );
  const submit = useMutation({
    mutationFn: createReport,
    onSuccess: () => {
      toast.success("Report sent. We’ll get back to you here.");
      setDescription("");
      setScreenshot("");
      setReportOpen(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const sendReply = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) =>
      isAdmin ? updateAdminReport(id, { message }) : replyToReport(id, message),
    onSuccess: (report: Report) => {
      setReply({});
      queryClient.setQueryData<Report[]>(notificationKey, (reports) =>
        mergeReport(reports, report),
      );
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const addScreenshot = async (file?: File) => {
    if (!file) return;

    try {
      setScreenshot(await readScreenshot(file));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not add the screenshot.",
      );
    }
  };

  const openNotifications = () => {
    setNotificationsOpen(true);
    (notifications.data || []).forEach((report) => {
      if (
        isAdmin ||
        report.messages.some(
          (message) => message.senderId !== user?.id && !message.readAt,
        )
      ) {
        void (
          isAdmin
            ? markAdminReportNotificationsRead(report.id)
            : markReportNotificationsRead(report.id)
        ).then(() => {
          queryClient.setQueryData<Report[]>(notificationKey, (reports) =>
            (reports || []).map((item) =>
              item.id !== report.id
                ? item
                : {
                    ...item,
                    adminUnread: isAdmin ? false : item.adminUnread,
                    messages: item.messages.map((message) =>
                      message.senderId === user?.id
                        ? message
                        : { ...message, readAt: new Date().toISOString() },
                    ),
                  },
            ),
          );
        });
      }
    });
  };

  return (
    <>
      <div
        className={
          collapsed ? "flex flex-col items-center gap-1" : "flex gap-1"
        }
      >
        <button
          type="button"
          data-onboarding="report-problem"
          onClick={() => setReportOpen(true)}
          aria-label="Report a problem"
          title="Report a problem"
          className="relative grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <Bug className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={openNotifications}
          aria-label="Report notifications"
          title="Report notifications"
          className="relative grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute right-0 top-0 min-w-4 rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>

        <ThemeQuickSwitcher />
      </div>

      <Dialog
        open={reportOpen}
        onOpenChange={setReportOpen}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Report a problem</DialogTitle>
            <DialogDescription>
              Add a screenshot from Photos or Files, then tell us what went
              wrong on {currentRoute}.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit.mutate({
                description,
                screenshot,
                route: currentRoute,
                device_info: navigator.userAgent,
                app_version: import.meta.env.VITE_APP_VERSION || "web",
              });
            }}
          >
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              placeholder="Describe the problem"
            />

            <div className="space-y-2">
              <input
                id="report-screenshot"
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(event) =>
                  void addScreenshot(event.target.files?.[0])
                }
              />

              <Button
                type="button"
                variant="outline"
                asChild
              >
                <label htmlFor="report-screenshot">
                  <ImagePlus className="h-4 w-4" />
                  {screenshot ? "Replace screenshot" : "Add screenshot"}
                </label>
              </Button>

              {screenshot && (
                <img
                  src={screenshot}
                  alt="Selected screenshot"
                  className="max-h-48 rounded-lg border object-contain"
                />
              )}
            </div>

            <Button
              type="submit"
              disabled={submit.isPending || !screenshot}
            >
              {submit.isPending ? "Sending…" : "Send report"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        reports={notifications.data || []}
        reply={reply}
        setReply={setReply}
        onSend={(report) =>
          sendReply.mutate({ id: report.id, message: reply[report.id] })
        }
        sending={sendReply.isPending}
        currentUserId={user?.id ?? null}
        isAdmin={isAdmin}
      />
    </>
  );
}

function NotificationsDialog({
  open,
  onOpenChange,
  reports,
  reply,
  setReply,
  onSend,
  sending,
  currentUserId,
  isAdmin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reports: Report[];
  reply: Record<string, string>;
  setReply: (value: Record<string, string>) => void;
  onSend: (report: Report) => void;
  sending: boolean;
  currentUserId: number | null;
  isAdmin: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-h-[80vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report updates</DialogTitle>
          <DialogDescription>
            {isAdmin
              ? "New reports and user replies."
              : "Replies from the Stickly team."}
          </DialogDescription>
        </DialogHeader>
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No report updates yet.
          </p>
        ) : (
          reports.map((report) => (
            <section
              key={report.id}
              className="overflow-hidden rounded-2xl border"
            >
              <header className="border-b bg-muted/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {isAdmin ? report.user?.name || "User report" : "Your report"}{" "}
                  · {report.status.replace("_", " ")}
                </p>

                <p className="mt-1 whitespace-pre-wrap text-sm font-medium">
                  {report.description}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {report.route} · {new Date(report.createdAt).toLocaleString()}
                </p>

                <img
                  src={report.screenshotUrl}
                  alt="Report screenshot"
                  className="mt-3 max-h-44 rounded-lg border object-contain"
                />
              </header>

              <div className="space-y-3 p-4">
                {report.messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                      message.senderId === currentUserId
                        ? "ml-auto rounded-br-sm bg-primary text-primary-foreground"
                        : "mr-auto rounded-bl-sm bg-muted",
                    )}
                  >
                    <p className="text-xs font-semibold opacity-80">
                      {message.senderName || "Stickly team"}
                    </p>

                    <p className="mt-1 whitespace-pre-wrap">
                      {message.message}
                    </p>

                    <p className="mt-1 text-right text-[10px] opacity-70">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              <form
                className="flex gap-2 border-t p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (reply[report.id]?.trim()) onSend(report);
                }}
              >
                <Textarea
                  className="min-h-9"
                  value={reply[report.id] || ""}
                  onChange={(event) =>
                    setReply({ ...reply, [report.id]: event.target.value })
                  }
                  placeholder={isAdmin ? "Reply to user" : "Reply"}
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={sending}
                >
                  Send
                </Button>
              </form>
            </section>
          ))
        )}
      </DialogContent>
    </Dialog>
  );
}
