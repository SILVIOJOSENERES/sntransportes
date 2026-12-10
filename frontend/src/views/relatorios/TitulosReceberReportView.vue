<script setup>
import { nextTick, reactive, ref } from 'vue';
import { CircleAlert, Printer } from 'lucide-vue-next';
import { titulosReceberReportApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from './EmpresaReportHeader.vue';

const { addressLines, loadAddress } = useEmpresaReportAddress();
const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date()).split('-');
const filters = reactive({ inicio: `${year}-${month}-01`, fim: `${year}-${month}-${day}`, tipo: 'aberto' });
const report = ref(null);
const loading = ref(false);
const error = ref('');
const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function dateBR(value) {
  if (!value) return '—';
  const [dateYear, dateMonth, dateDay] = String(value).slice(0, 10).split('-');
  return `${dateDay}/${dateMonth}/${dateYear}`;
}
function displayMonth(value) { return months[Number(value) - 1] || '—'; }

async function printReport() {
  loading.value = true;
  error.value = '';
  try {
    report.value = await titulosReceberReportApi.get(filters);
    await loadAddress();
    await nextTick();
    window.print();
  } catch (err) {
    error.value = err.message || 'Não foi possível gerar o relatório.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="titles-report page-stack">
    <header class="page-heading no-print">
      <div><span class="eyebrow">RELATÓRIOS</span><h1>Títulos a receber</h1><p>Consulte os títulos dos alunos por situação e período.</p></div>
    </header>

    <div v-if="error" class="alert alert-error no-print"><CircleAlert :size="18"/>{{ error }}</div>

    <section class="panel no-print">
      <form class="report-filters" @submit.prevent="printReport">
        <label>Data inicial<input v-model="filters.inicio" class="form-control" type="date" required/></label>
        <label>Data final<input v-model="filters.fim" class="form-control" type="date" required/></label>
        <label>Tipo<select v-model="filters.tipo" class="form-control"><option value="aberto">Abertos</option><option value="pago">Pagos</option><option value="todos">Todos</option></select></label>
        <button class="btn btn-primary" type="submit" :disabled="loading"><Printer :size="17"/> {{ loading ? 'Gerando...' : 'Imprimir' }}</button>
      </form>
    </section>

    <section v-if="report" class="print-report">
      <EmpresaReportHeader :lines="addressLines"/>
      <header class="report-heading titles-receivable-report-heading"><span>TRANSPORTE WEB · FINANCEIRO</span><h2>Relatório de títulos a receber · {{ report.tipo }}</h2><p>Período: {{ dateBR(report.inicio) }} a {{ dateBR(report.fim) }}</p></header>
      <div class="table-container">
        <table class="data-table report-table" :class="{ 'paid-columns': report.tipo !== 'aberto' }">
          <thead><tr><th>Código</th><th>Nome</th><th>Mês</th><th>Ano</th><th>Vencimento</th><th v-if="report.tipo !== 'aberto'">Pagamento</th><th class="align-right">Valor</th></tr></thead>
          <tbody>
            <tr v-for="title in report.items" :key="title.id"><td>{{ title.aluno }}</td><td>{{ title.aluno_nome || '—' }}</td><td>{{ displayMonth(title.mes) }}</td><td>{{ title.ano || '—' }}</td><td>{{ dateBR(title.vencimento) }}</td><td v-if="report.tipo !== 'aberto'">{{ dateBR(title.pagamento) }}</td><td class="align-right">{{ brl(title.valor_real) }}</td></tr>
            <tr v-if="!report.items.length"><td :colspan="report.tipo === 'aberto' ? 6 : 7" class="empty-state">Nenhum título no período informado.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="report-totals"><span>Em aberto <strong>{{ brl(report.totais.aberto) }}</strong></span><span>Pagos <strong>{{ brl(report.totais.pago) }}</strong></span><span>Total <strong>{{ brl(report.totais.todos) }}</strong></span></div>
    </section>
  </div>
</template>

<style scoped>
.page-stack{display:flex;flex-direction:column;gap:12px}.page-heading h1{margin:0;font-size:21px;line-height:1.2}.page-heading p{margin:4px 0 0;color:#718096;font-size:12px}.panel{background:#fff;border:1px solid #e6ebf2;border-radius:8px}.report-filters{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;padding:14px}.report-filters label{display:grid;gap:5px;min-width:170px;color:#53647a;font-size:11px;font-weight:600}.form-control{min-height:37px;border:1px solid #dce3ec;border-radius:6px;padding:7px 9px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.btn{min-height:37px;border:1px solid transparent;border-radius:6px;padding:7px 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 12px 'DM Sans',sans-serif;cursor:pointer}.btn-primary{background:#2465c5;color:#fff}.btn:disabled{opacity:.55;cursor:not-allowed}.print-report{background:#fff}.report-heading{margin:16px 0;text-align:center}.report-heading>span{font-size:10px;color:#718096}.report-heading h2{margin:5px 0;font-size:18px}.report-heading p{margin:0;color:#53647a;font-size:12px}.table-container{overflow:auto}.data-table{width:100%;border-collapse:collapse;white-space:nowrap}.data-table th,.data-table td{padding:8px 9px;border:1px solid #dfe5ec;text-align:left;font-size:12px}.data-table th{background:#f5f7fa;color:#53647a;font-size:11px}.data-table .align-right{text-align:right}.report-totals{display:flex;justify-content:flex-end;gap:22px;margin-top:12px;padding:10px 0;border-top:1px solid #dfe5ec;font-size:12px}.report-totals span{display:grid;gap:3px;color:#53647a}.report-totals strong{color:#24364b;font-size:14px}.empty-state{text-align:center!important;color:#718096}
@media(max-width:700px){.report-filters{align-items:stretch}.report-filters label{flex:1 1 160px}.report-totals{justify-content:space-between;gap:8px}}
@media print{.no-print{display:none!important}.titles-report{display:block!important}.print-report{display:block!important}.report-heading{break-after:avoid}.data-table{white-space:normal}.report-totals{break-inside:avoid}:global(.sidebar),:global(.topbar),:global(.scrim){display:none!important}:global(.main){margin:0!important;min-height:0!important}:global(.content){max-width:none!important;margin:0!important;padding:0!important}}
</style>