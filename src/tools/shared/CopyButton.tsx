import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { ToolButton } from "./ToolButton";

/// Bottone "copia" condiviso: copia `text` (via useCopy, con toast d'errore) e
/// mostra un feedback inline — l'icona diventa una spunta verde per ~1.2s, poi
/// torna a Copy. Fonte unica del micro-feedback, così non va ricostruito in ogni
/// tool. Se passi `children` (es. "RGB") resta un bottone con label; senza, è
/// icon-only. `successMsg` è il testo del toast.
export function CopyButton({
  text,
  successMsg = "Copied",
  children,
  className,
}: {
  text: string;
  successMsg?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const copy = useCopy();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // pulizia del timeout su unmount (evita setState dopo lo smontaggio)
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function onClick() {
    await copy(text, successMsg);
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1200);
  }

  return (
    <ToolButton
      icon={done ? Check : Copy}
      onClick={onClick}
      className={`${done ? "text-emerald-400" : ""} ${className ?? ""}`}
    >
      {children}
    </ToolButton>
  );
}
