import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { modelsForProvider, PROVIDERS } from "@/services/models";

export function ProviderPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (providerId: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Provedor" className="w-full bg-background/60">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PROVIDERS.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name} · não configurado
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ModelPicker({
  providerId,
  value,
  onChange,
  label = "Modelo",
}: {
  providerId: string;
  value: string;
  onChange: (modelId: string) => void;
  label?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full bg-background/60">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {modelsForProvider(providerId).map((m) => (
          <SelectItem key={m.id} value={m.id}>
            {m.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
