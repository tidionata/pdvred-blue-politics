import { useMemo, useState, useCallback } from "react";
import JsBarcode from "jsbarcode";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Printer, Search, Tags, X } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type Product = Tables<"products">;

function money(v: number) {
  return `R$ ${Number(v || 0).toFixed(2).replace(".", ",")}`;
}

/* Renderiza o código de barras dentro de um <svg> usando JsBarcode */
function Barcode({ value }: { value: string }) {
  const ref = useCallback((node: SVGSVGElement | null) => {
    if (!node || !value) return;
    try {
      JsBarcode(node, value, {
        format: "CODE128",
        displayValue: true,
        fontSize: 12,
        height: 34,
        width: 1.4,
        margin: 0,
      });
    } catch {
      /* código inválido para barras — ignora, a etiqueta sai sem o código */
    }
  }, [value]);
  return <svg ref={ref} />;
}

export default function EtiquetasModal({
  open,
  onOpenChange,
  products,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  products: Product[];
}) {
  const [search, setSearch] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)),
    );
  }, [products, search]);

  const setQ = (id: string, v: number) =>
    setQty((prev) => ({ ...prev, [id]: Math.max(0, v || 0) }));

  const labels = useMemo(() => {
    const out: Product[] = [];
    for (const p of products) {
      const n = qty[p.id] || 0;
      for (let i = 0; i < n; i++) out.push(p);
    }
    return out;
  }, [products, qty]);

  const totalEtiquetas = labels.length;

  const limpar = () => setQty({});

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tags className="h-5 w-5" /> Imprimir etiquetas de preço
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar produto por nome, código ou categoria..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="border rounded-lg divide-y max-h-64 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground text-sm">
                Nenhum produto encontrado.
              </div>
            ) : (
              filtered.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {money(p.price)}
                      {p.barcode ? ` · ${p.barcode}` : " · sem código de barras"}
                    </p>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    value={qty[p.id] || 0}
                    onChange={(e) => setQ(p.id, parseInt(e.target.value))}
                    className="w-20 h-9 text-center"
                    aria-label={`Quantidade de etiquetas para ${p.name}`}
                  />
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {totalEtiquetas} etiqueta{totalEtiquetas === 1 ? "" : "s"} selecionada
              {totalEtiquetas === 1 ? "" : "s"}
            </span>
            {totalEtiquetas > 0 && (
              <button
                onClick={limpar}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" /> limpar
              </button>
            )}
          </div>

          {totalEtiquetas > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Pré-visualização:</p>
              <div className="etiquetas-print-area grid grid-cols-3 gap-2">
                {labels.map((p, i) => (
                  <div
                    key={`${p.id}-${i}`}
                    className="etiqueta border rounded-md p-2 flex flex-col items-center justify-between text-center"
                    style={{ minHeight: 96 }}
                  >
                    <span
                      className="text-[11px] font-medium leading-tight"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {p.name}
                    </span>
                    <span className="text-base font-bold">{money(p.price)}</span>
                    {p.barcode ? (
                      <Barcode value={p.barcode} />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        sem código de barras
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            .etiquetas-print-area, .etiquetas-print-area * { visibility: visible !important; }
            .etiquetas-print-area {
              position: absolute; left: 0; top: 0; width: 100%;
              display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
            }
            .etiqueta { break-inside: avoid; border: 1px solid #000; }
          }
        `}</style>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button onClick={() => window.print()} disabled={totalEtiquetas === 0}>
            <Printer className="h-4 w-4 mr-2" /> Imprimir ({totalEtiquetas})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
