interface NotificationToastProps {
  message: string;
  kind: "success" | "error" | "info";
  busy: boolean;
  onDismiss: () => void;
}

export function NotificationToast({ message, kind, busy, onDismiss }: NotificationToastProps) {
  return (
    <div className={"toast " + kind} role="status" aria-live="polite">
      {busy && <span className="spinner" />}
      <span>{message}</span>
      {!busy && <button aria-label="Fermer la notification" onClick={onDismiss}>×</button>}
    </div>
  );
}
