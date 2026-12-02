import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ProjectSalesPeriod } from "@/lib/types";

// Динамика продаж Ozon по периодам. Изменение к прошлому периоду — только
// по тем же карточкам (prevSameQty/prevSameSum): выгрузки разных месяцев
// разного охвата, и сумма «в лоб» дала бы ложное падение.

const MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function fmtNum(n: number | string | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Number(n));
}

function fmtPeriod(p: string): string {
  const [y, m] = p.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

function delta(now: number, prev: number | null): { text: string; cls: string } | null {
  if (prev == null || prev === 0) return null;
  const d = Math.round(((now - prev) / prev) * 100);
  return {
    text: `${d > 0 ? "+" : ""}${d}%`,
    cls: d > 0 ? "text-[var(--status-done-fg)]" : d < 0 ? "text-destructive" : "text-muted-foreground",
  };
}

export function ProjectSalesHistoryBlock({ projectId }: { projectId: string }) {
  const query = useQuery({ queryKey: ["project-sales-history", projectId], queryFn: () => api.listProjectSalesHistory(projectId) });
  const rows: ProjectSalesPeriod[] = query.data ?? [];
  if (!rows.length) return null;
  const max = Math.max(...rows.map((r) => r.qty), 1);

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Динамика продаж Ozon (28 дн.)</div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
              <th className="px-3 py-2 text-left">Период</th>
              <th className="px-3 py-2 text-right">Рынок, шт</th>
              <th className="px-3 py-2 text-right">₽</th>
              <th className="px-3 py-2 text-right" title="К предыдущему периоду по тем же карточкам">Δ шт</th>
              <th className="px-3 py-2 text-right">Фирма Концепт Авто, шт</th>
              <th className="px-3 py-2 text-right">Карточек</th>
              <th className="w-1/4 px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const d = delta(r.qty, r.prevSameQty);
              return (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2 font-medium">{fmtPeriod(r.period)}</td>
                  <td className="tabular px-3 py-2 text-right">{fmtNum(r.qty)}</td>
                  <td className="tabular px-3 py-2 text-right">{fmtNum(r.sumRub)}</td>
                  <td className={`tabular px-3 py-2 text-right font-medium ${d?.cls ?? "text-muted-foreground"}`}>
                    {d ? d.text : "—"}
                  </td>
                  <td className="tabular px-3 py-2 text-right">{fmtNum(r.ownQty)}</td>
                  <td className="tabular px-3 py-2 text-right text-muted-foreground">
                    {r.cards} из {r.cardsTotal}
                  </td>
                  <td className="px-3 py-2">
                    <div className="h-2 rounded bg-muted">
                      <div className="h-2 rounded bg-primary" style={{ width: `${(r.qty / max) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Δ — к предыдущему периоду по тем же карточкам Ozon. «Карточек» — сколько карточек модели есть в выгрузке
        периода: выгрузки разного охвата, поэтому суммы разных месяцев напрямую не сравниваются.
      </p>
    </div>
  );
}
