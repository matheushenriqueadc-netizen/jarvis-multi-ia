import { ShieldCheck } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Campo de chave apenas como prévia da configuração futura.
 * O valor vive só no estado deste componente: não é salvo, registrado nem enviado,
 * e é apagado logo após a conferência de formato.
 */
export function SecretCheckForm({
  label,
  placeholder,
  schema,
  inputType = "password",
}: {
  label: string;
  placeholder: string;
  schema: z.ZodType<string>;
  inputType?: "password" | "url";
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      setChecked(false);
      setError(parsed.error.issues[0]?.message ?? "Formato inválido.");
      return;
    }
    setError(null);
    setChecked(true);
    setValue("");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          id={id}
          type={inputType}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
            setChecked(false);
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-invalid={error !== null}
          aria-describedby={`${id}-msg`}
          className="h-11 bg-background/60 font-mono text-base md:text-sm"
        />
        <Button type="submit" variant="outline" className="h-11">
          Conferir formato
        </Button>
      </div>
      <div id={`${id}-msg`} className="text-xs leading-relaxed">
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : checked ? (
          <p role="status" className="flex items-start gap-1.5 text-success">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Formato válido. Nada foi salvo nem enviado, e o campo foi limpo.
          </p>
        ) : (
          <p className="text-muted-foreground">
            Prévia: o valor não é salvo nem enviado. A chave real será cadastrada no servidor.
          </p>
        )}
      </div>
    </form>
  );
}
