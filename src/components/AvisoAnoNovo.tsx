import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PartyPopper, BadgeDollarSign, MessageCircle } from "lucide-react";

/**
 * Aviso de Ano Novo + reajuste de valores.
 *
 * Diferente da caixa de "Novidades", este aviso REAPARECE toda vez que o sistema
 * abre, enquanto estiver dentro da janela de alerta (até DATA_FIM). Depois dessa
 * data, ele some sozinho.
 *
 * Como ajustar:
 *   - DATA_FIM: último dia em que o aviso aparece (7 dias de alerta).
 *   - PLANO_BASICO: valor exibido do plano básico.
 */

const DATA_FIM = new Date("2027-01-07T23:59:59"); // 7 dias de alerta (a partir de 31/12)
const PLANO_BASICO = "R$ 100/mês";

export function AvisoAnoNovo() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Só mostra enquanto estiver dentro da janela de alerta
    if (new Date() <= DATA_FIM) {
      sessionStorage.setItem("anonovo_pendente", "1");
      const t = setTimeout(() => setOpen(true), 300);
      return () => clearTimeout(t);
    }
  }, []);

  const handleClose = () => {
    setOpen(false);
    sessionStorage.removeItem("anonovo_pendente");
    // Libera a caixa de "Novidades" (se houver) pra abrir em seguida
    window.dispatchEvent(new Event("anonovo-fechado"));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : handleClose())}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-hidden flex flex-col p-0">
        {/* Faixa de topo festiva */}
        <div className="bg-gradient-to-br from-violet-600 via-blue-600 to-indigo-700 text-white px-6 pt-6 pb-5 text-center">
          <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur">
            <PartyPopper className="h-6 w-6" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-2xl font-extrabold text-white text-center">
              Feliz Ano Novo! 🎆
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-white/90 mt-1">
            Que 2027 seja de muitas vendas e prosperidade pra você e sua loja! 🎉
          </p>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4">
          {/* Aviso de reajuste */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-bold text-sm text-amber-900 flex items-center gap-2 mb-1">
              <BadgeDollarSign className="h-4 w-4" /> Aviso importante — reajuste de valores
            </p>
            <p className="text-sm text-amber-900/90 leading-relaxed">
              Por conta da carga tributária e dos ajustes na transição para <b>MEI</b>, nossos
              planos passarão por um reajuste. O <b>plano Básico</b> passa a custar{" "}
              <b>{PLANO_BASICO}</b>.
            </p>
          </div>

          {/* Novidade do WhatsApp */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-bold text-sm text-emerald-900 flex items-center gap-2 mb-1">
              <MessageCircle className="h-4 w-4" /> Em breve: WhatsApp integrado 🚀
            </p>
            <p className="text-sm text-emerald-900/90 leading-relaxed">
              Chega em breve uma atualização com o <b>WhatsApp dentro do sistema</b>: você vai poder
              enviar mensagens de <b>Feliz Ano Novo, Natal, aniversário</b> e <b>promoções</b>{" "}
              personalizadas para seus clientes — nada de disparo em massa, só mensagens que
              aproximam você do cliente.
            </p>
          </div>
        </div>

        <DialogFooter className="px-6 pb-6">
          <Button
            onClick={handleClose}
            className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700"
          >
            Ok, entendi 🎊
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
