import { useEffect } from "react";

interface NotificationToastProps {
  message: string;
  kind: "success" | "error" | "info";
  busy: boolean;
  onDismiss: () => void;
}

const notificationDuration: Record<NotificationToastProps["kind"], number> = {
  success: 3500,
  info: 4500,
  error: 6500
};

export function NotificationToast({ message, kind, busy, onDismiss }: NotificationToastProps) {
  useEffect(() => {
    if (busy) return;
    const timeout = window.setTimeout(onDismiss, notificationDuration[kind]);
    return () => window.clearTimeout(timeout);
  }, [message, kind, busy, onDismiss]);

  return (
    <div className={"toast " + kind + (busy ? " toast-busy" : "")} role={kind === "error" ? "alert" : "status"} aria-live={kind === "error" ? "assertive" : "polite"}>
      {busy && <span className="spinner" aria-hidden="true" />}
      <span>{message}</span>
      {!busy && <button aria-label="Fermer la notification" onClick={onDismiss}>×</button>}
      {!busy && <span className="toast-timer" style={{ animationDuration: notificationDuration[kind] + "ms" }} aria-hidden="true" />}
    </div>
  );
}
