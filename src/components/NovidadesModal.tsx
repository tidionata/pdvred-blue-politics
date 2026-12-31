import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

/**
 * Caixa de "Novidades" do sistema.
 *
 * Abre automaticamente quando há uma atualização que o usuário ainda não viu.
 * Depois que ele fecha, não aparece de novo até a PRÓXIMA atualização
 * (controlado por localStorage "pdv_last_seen_changelog").
 *
 * COMO ADICIONAR UMA NOVA ATUALIZAÇÃO:
 *   1. Adicione um novo objeto NO TOPO do array CHANGELOG abaixo, com uma `id` nova.
 *   2. Pronto — a caixa volta a aparecer sozinha pra todos os usuários.
 *
 * Para reabrir manualmente: dispare  window.dispatchEvent(new Event("open-novidades"))
 */

type Release = {
  id: string;        // identificador único desta atualização (muda = reaparece)
  data: string;      // data amigável exibida
  titulo: string;
  itens: string[];
};

const CHANGELOG: Release[] = [
  {
    id: "2026-12-31",
    data: "31/12/2026",
    titulo: "Preço protegido e sistema mais rápido",
    itens: [
      "🔒 Bloqueio de edição de preço: agora dá pra impedir que o funcionário altere o valor da peça na venda. Só o Dono muda o preço. Ative em Configurações → Segurança → “Edição de Preço na Venda (PDV)”.",
      "⚡ PDV mais rápido: otimizamos o sistema por dentro — as telas de vendas, produtos e histórico carregam mais rápido, principalmente na versão web.",
    ],
  },
  {
    id: "2026-12-dez-pacote",
    data: "Dezembro/2026",
    titulo: "Novidades do mês",
    itens: [
      "🧾 Histórico de vendas mostra os itens: em cada venda agora aparece o que foi vendido (ótimo para trocas e conferência).",
      "🏷️ Etiquetas de preço com código de barras: imprima etiquetas direto do cadastro de produtos.",
      "💰 Módulo Financeiro: controle de contas a pagar e a receber, despesas e fluxo de caixa do mês.",
    ],
  },
];

const LATEST_ID = CHANGELOG[0]?.id ?? "";
const STORAGE_KEY = "pdv_last_seen_changelog";

export function NovidadesModal() {
  const [open, setOpen] = useState(false);

  // Abre sozinho quando há atualização não vista
  useEffect(() => {
    try {
      const lastSeen = localStorage.getItem(STORAGE_KEY);
      if (lastSeen === LATEST_ID) return; // já viu esta atualização

      // Se o aviso de Ano Novo estiver na fila, espera ele fechar pra não empilhar modais
      if (sessionStorage.getItem("anonovo_pendente") === "1") {
        const onClosed = () => setOpen(true);
        window.addEventListener("anonovo-fechado", onClosed, { once: true });
        return () => window.removeEventListener("anonovo-fechado", onClosed);
      }

      const t = setTimeout(() => setOpen(true), 600);
      return () => clearTimeout(t);
    } catch {
      /* ignora erros de storage */
    }
  }, []);

  // Permite reabrir manualmente (ex.: botão "Novidades")
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-novidades", handler);
    return () => window.removeEventListener("open-novidades", handler);
  }, []);

  const handleClose = () => {
    try {
      localStorage.setItem(STORAGE_KEY, LATEST_ID);
    } catch {
      /* ignora */
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : handleClose())}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </span>
            Novidades do seu sistema
          </DialogTitle>
          <p className="text-sm text-muted-foreground pt-1">
            Veja o que melhoramos no seu PDV. 🎉
          </p>
        </DialogHeader>

        <div className="overflow-y-auto pr-1 space-y-5 py-2">
          {CHANGELOG.map((rel) => (
            <div key={rel.id} className="rounded-xl border bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-bold text-sm text-slate-900">{rel.titulo}</h3>
                <span className="shrink-0 rounded-full bg-blue-100 text-blue-700 text-[11px] font-semibold px-2.5 py-0.5">
                  {rel.data}
                </span>
              </div>
              <ul className="space-y-2">
                {rel.itens.map((item, i) => (
                  <li key={i} className="text-sm text-slate-700 leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button onClick={handleClose} className="w-full sm:w-auto">
            Entendi 👍
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
