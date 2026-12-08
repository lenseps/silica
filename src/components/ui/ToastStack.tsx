import { useEffect } from "react";
import type { AppError } from "@/hooks/useRecords";
import "./ToastStack.css";

const AUTO_DISMISS_MS = 5000;

interface ToastProps {
  error: AppError;
  onDismiss: (id: number) => void;
}

function Toast({ error, onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(error.id), AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [error.id, onDismiss]);

  return (
    <div className="toast" role="alert">
      <span className="toast__message">{error.message}</span>
      <button
        className="toast__close"
        type="button"
        aria-label="Закрыть"
        onClick={() => onDismiss(error.id)}
      >
        ✕
      </button>
    </div>
  );
}

interface ToastStackProps {
  errors: AppError[];
  onDismiss: (id: number) => void;
}

/** Стек ошибок в правом нижнем углу: автоскрытие через 5 с или по ✕. */
export default function ToastStack({ errors, onDismiss }: ToastStackProps) {
  if (errors.length === 0) return null;
  return (
    <div className="toast-stack">
      {errors.map((error) => (
        <Toast key={error.id} error={error} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
