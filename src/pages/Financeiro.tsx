import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  Wallet, Plus, Pencil, Trash2, CheckCircle2, RotateCcw,
  ArrowUpCircle, ArrowDownCircle, CircleDollarSign,
} from "lucide-react";

type Direction = "in" | "out";
type Status = "pendente" | "pago";

interface FinanceEntry {
  id: string;
  store_id: string;
  direction: Direction;
  description: string;
  category: string | null;
  amount: number;
  due_date: string | null;
  status: Status;
  settled_at: string | null;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
}

const money = (v: number) =>
  `R$ ${Number(v || 0).toFixed(2).replace(".", ",")}`;

const fmtDate = (d: string | null) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("pt-BR") : "—";

const emptyForm = {
  direction: "out" as Direction,
  description: "",
  category: "",
  amount: "",
  due_date: new Date().toISOString().slice(0, 10),
  status: "pendente" as Status,
  payment_method: "",
  notes: "",
};

export default function Financeiro() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const [filterDir, setFilterDir] = useState<"all" | Direction>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | Status>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const setField = (k: keyof typeof form, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const { data: profile } = useQuery({
    queryKey: ["profile", session?.user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("store_id")
        .eq("auth_user_id", session!.user!.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!session?.user?.id,
  });

  const storeId = profile?.store_id ?? session?.user?.id;

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["finance_entries", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("finance_entries")
        .select("*")
        .eq("store_id", storeId!)
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as FinanceEntry[];
    },
  });

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
  };

  const openNew = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (e: FinanceEntry) => {
    setEditingId(e.id);
    setForm({
      direction: e.direction,
      description: e.description,
      category: e.category ?? "",
      amount: String(e.amount),
      due_date: e.due_date ?? new Date().toISOString().slice(0, 10),
      status: e.status,
      payment_method: e.payment_method ?? "",
      notes: e.notes ?? "",
    });
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const amount = parseFloat(form.amount.replace(",", "."));
      if (!form.description.trim()) throw new Error("Informe a descrição.");
      if (!amount || amount <= 0) throw new Error("Informe um valor válido.");

      const payload: any = {
        store_id: storeId,
        direction: form.direction,
        description: form.description.trim(),
        category: form.category.trim() || null,
        amount,
        due_date: form.due_date || null,
        status: form.status,
        settled_at: form.status === "pago" ? new Date().toISOString() : null,
        payment_method: form.payment_method.trim() || null,
        notes: form.notes.trim() || null,
      };

      if (editingId) {
        const { error } = await (supabase as any)
          .from("finance_entries")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from("finance_entries")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editingId ? "Lançamento atualizado!" : "Lançamento criado!");
      queryClient.invalidateQueries({ queryKey: ["finance_entries", storeId] });
      setFormOpen(false);
      resetForm();
    },
    onError: (err: any) => toast.error(err.message || "Erro ao salvar."),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (e: FinanceEntry) => {
      const novo = e.status === "pago" ? "pendente" : "pago";
      const { error } = await (supabase as any)
        .from("finance_entries")
        .update({
          status: novo,
          settled_at: novo === "pago" ? new Date().toISOString() : null,
        })
        .eq("id", e.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance_entries", storeId] });
    },
    onError: (err: any) => toast.error(err.message || "Erro ao atualizar."),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("finance_entries")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lançamento excluído.");
      queryClient.invalidateQueries({ queryKey: ["finance_entries", storeId] });
    },
    onError: (err: any) => toast.error(err.message || "Erro ao excluir."),
  });

  const kpis = useMemo(() => {
    const now = new Date();
    const mesAtual = now.getMonth();
    const anoAtual = now.getFullYear();
    let aPagar = 0;
    let aReceber = 0;
    let entrouMes = 0;
    let saiuMes = 0;
    for (const e of entries) {
      if (e.status === "pendente") {
        if (e.direction === "out") aPagar += Number(e.amount);
        else aReceber += Number(e.amount);
      } else {
        const ref = e.settled_at ? new Date(e.settled_at) : new Date(e.created_at);
        if (ref.getMonth() === mesAtual && ref.getFullYear() === anoAtual) {
          if (e.direction === "in") entrouMes += Number(e.amount);
          else saiuMes += Number(e.amount);
        }
      }
    }
    return { aPagar, aReceber, saldoMes: entrouMes - saiuMes };
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filterDir !== "all" && e.direction !== filterDir) return false;
      if (filterStatus !== "all" && e.status !== filterStatus) return false;
      return true;
    });
  }, [entries, filterDir, filterStatus]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-6 w-6" /> Financeiro
          </h1>
          <p className="text-muted-foreground text-sm">
            Contas a pagar, a receber, despesas e fluxo de caixa
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" /> Novo lançamento
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-red-600 text-sm font-medium">
              <ArrowUpCircle className="h-4 w-4" /> A pagar (pendente)
            </div>
            <p className="text-2xl font-bold mt-1">{money(kpis.aPagar)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium">
              <ArrowDownCircle className="h-4 w-4" /> A receber (pendente)
            </div>
            <p className="text-2xl font-bold mt-1">{money(kpis.aReceber)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-blue-600 text-sm font-medium">
              <CircleDollarSign className="h-4 w-4" /> Saldo do mês (pago)
            </div>
            <p className={`text-2xl font-bold mt-1 ${kpis.saldoMes < 0 ? "text-red-600" : "text-emerald-600"}`}>
              {money(kpis.saldoMes)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <Select value={filterDir} onValueChange={(v) => setFilterDir(v as any)}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="out">A pagar / despesas</SelectItem>
            <SelectItem value="in">A receber</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as any)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="pendente">Pendentes</SelectItem>
            <SelectItem value="pago">Pagos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lista */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Carregando...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              Nenhum lançamento. Clique em "Novo lançamento" para começar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Descrição</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <div className="font-medium">{e.description}</div>
                        {e.category && (
                          <div className="text-xs text-muted-foreground">{e.category}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        {e.direction === "in" ? (
                          <Badge className="bg-emerald-600 hover:bg-emerald-700">Receber</Badge>
                        ) : (
                          <Badge variant="destructive">Pagar</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(e.due_date)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {money(e.amount)}
                      </TableCell>
                      <TableCell>
                        {e.status === "pago" ? (
                          <Badge className="bg-emerald-600 hover:bg-emerald-700">Pago</Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-700 border-amber-300">Pendente</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title={e.status === "pago" ? "Marcar como pendente" : "Marcar como pago"}
                            onClick={() => toggleStatusMutation.mutate(e)}
                            className={e.status === "pago" ? "text-amber-600" : "text-emerald-600"}
                          >
                            {e.status === "pago" ? <RotateCcw className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                          </Button>
                          <Button variant="ghost" size="icon" title="Editar" onClick={() => openEdit(e)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Excluir"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              if (confirm(`Excluir "${e.description}"?`)) deleteMutation.mutate(e.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de lançamento */}
      <Dialog open={formOpen} onOpenChange={(v) => { setFormOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Tipo</Label>
                <Select value={form.direction} onValueChange={(v) => setField("direction", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="out">A pagar / Despesa</SelectItem>
                    <SelectItem value="in">A receber</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => setField("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Descrição</Label>
              <Input value={form.description} onChange={(e) => setField("description", e.target.value)} placeholder="Ex.: Aluguel, Fornecedor X, Conta de luz" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Valor (R$)</Label>
                <Input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setField("amount", e.target.value)} placeholder="0,00" />
              </div>
              <div>
                <Label className="text-xs">Vencimento</Label>
                <Input type="date" value={form.due_date} onChange={(e) => setField("due_date", e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Categoria (opcional)</Label>
                <Input value={form.category} onChange={(e) => setField("category", e.target.value)} placeholder="Ex.: Fixa, Fornecedor" />
              </div>
              <div>
                <Label className="text-xs">Forma de pagamento (opcional)</Label>
                <Input value={form.payment_method} onChange={(e) => setField("payment_method", e.target.value)} placeholder="Ex.: Pix, Dinheiro" />
              </div>
            </div>

            <div>
              <Label className="text-xs">Observações (opcional)</Label>
              <Textarea value={form.notes} onChange={(e) => setField("notes", e.target.value)} rows={2} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setFormOpen(false); resetForm(); }}>Cancelar</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
