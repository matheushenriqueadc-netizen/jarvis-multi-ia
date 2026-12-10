import { Lock } from "lucide-react";
import { useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Prévia de onde a chave será configurada no futuro.
 * O campo fica desativado de propósito: o navegador não coleta, guarda nem envia chaves.
 */
export function SecretFieldPreview({ label, envVar }: { label: string; envVar: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        disabled
        readOnly
        value=""
        placeholder="Configuração no servidor — indisponível aqui"
        aria-describedby={`${id}-msg`}
        className="h-11 bg-background/60 text-base md:text-sm"
      />
      <p
        id={`${id}-msg`}
        className="flex items-start gap-1.5 rounded-sm border border-border bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground"
      >
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          Aguardando configuração. Por segurança, este aplicativo não coleta chaves no navegador:
          ela será guardada como segredo do projeto (
          <code className="font-mono text-foreground">{envVar}</code>) e usada só pelo servidor.
        </span>
      </p>
    </div>
  );
}
