import { Package, Users, Utensils, Wrench, Truck, Layers } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CATEGORIAS } from "@/lib/types";
import type { CategoriaKey } from "@/lib/types";

const ICONE: Record<CategoriaKey, LucideIcon> = {
  material: Package,
  funcionarios: Users,
  almoco: Utensils,
  mao_de_obra: Wrench,
  frete: Truck,
  outros: Layers,
};

export default function CategoryBadge({
  categoria,
  curto = false,
}: {
  categoria: CategoriaKey;
  curto?: boolean;
}) {
  const conf = CATEGORIAS[categoria];
  const Icone = ICONE[categoria];
  return (
    <Badge
      variant="outline"
      className="gap-1.5 whitespace-nowrap border-transparent font-medium"
      style={{ color: conf.cor, backgroundColor: `${conf.cor}1f` }}
    >
      <Icone className="size-3" />
      {curto ? conf.curto : conf.label}
    </Badge>
  );
}
