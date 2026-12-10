<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Plus, Pencil, Trash2, RefreshCw, CircleDollarSign, CircleAlert, Printer } from 'lucide-vue-next';
import { contasPagarApi, credoresApi, titulosPagarReportApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from '../relatorios/EmpresaReportHeader.vue';

const route = useRoute();
const router = useRouter();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const conta = Number(route.params.conta);
const credor = ref(null);
const rows = ref([]);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const reportLoading = ref(false);
const reportError = ref('');
const report = ref(null);
const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date()).split('-');
const reportFilters = reactive({ inicio: `${year}-${month}-01`, fim: `${year}-${month}-${day}`, tipo: 'aberto' });
const typeLabels = { aberto: 'Abertos', pago: 'Pagos', todos: 'Todos' };
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function dateBR(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
function reportDateBR(value) {
  if (!value) return '—';
  const [dateYear, dateMonth, dateDay] = String(value).slice(0, 10).split('-');
  return `${dateDay}/${dateMonth}/${dateYear}`;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [creditorResult, titleResult] = await Promise.all([
      credoresApi.get(conta),
      contasPagarApi.list({ conta: String(conta) }),
    ]);
    credor.value = creditorResult;
    rows.value = titleResult.items;
    total.value = titleResult.total;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function create() { router.push(`/financeiro/credores/${conta}/titulos/novo`); }
function edit(id) { router.push(`/financeiro/credores/${conta}/titulos/${id}/editar`); }
async function printReport() {
  reportLoading.value = true;
  reportError.value = '';
  try {
    report.value = await titulosPagarReportApi.getForCredor(conta, reportFilters);
    await loadAddress();
    await nextTick();
    window.print();
  } catch (err) {
    reportError.value = err.message || 'Não foi possível gerar o relatório.';
  } finally { reportLoading.value = false; }
}
async function remove(title) {
  if (!window.confirm(`Confirma excluir o título ${title.documento || `#${title.id}`} do credor ${credor.value?.descricao || conta}?`)) return;
  error.value = '';
  try {
    await contasPagarApi.remove(title.id);
    await load();
  } catch (err) { error.value = err.message; }
}
onMounted(load);
</script>

<template>
  <div class="creditor-titles">
    <div class="page-heading">
      <div><div class="eyebrow">CADASTROS / CREDORES</div><h1>Títulos a pagar</h1><p v-if="credor">Credor {{ credor.conta }} · {{ credor.descricao }}</p></div>
      <button class="btn btn-secondary" @click="router.push('/cadastros/credores')"><ArrowLeft :size="17"/> Voltar a credores</button>
    </div>
    <div v-if="error" class="alert alert-error no-print">{{ error }}</div>
    <div v-if="reportError" class="alert alert-error no-print"><CircleAlert :size="18"/>{{ reportError }}</div>
    <section class="panel no-print">
      <div class="panel-header">
        <div><h2>Lista de títulos</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) para este credor</p></div>
        <div class="heading-actions">
          <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
          <button class="btn btn-primary" :disabled="loading || !credor" @click="create"><Plus :size="18"/> Incluir título</button>
        </div>
      </div>
      <div class="table-container cadastro-list">
        <table class="data-table">
          <thead><tr><th>Descrição</th><th>Documento</th><th>Vencimento</th><th>Pagamento</th><th class="align-right">Valor real</th><th class="align-right">Valor pago</th><th>Referência</th><th class="align-right">Ações</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="8" class="empty-state">Carregando títulos...</td></tr>
            <tr v-else-if="!rows.length"><td colspan="8" class="empty-state"><CircleDollarSign :size="24"/><strong>Nenhum título encontrado.</strong><span>Use “Incluir título” para cadastrar um lançamento.</span></td></tr>
            <tr v-for="title in rows" :key="title.id">
              <td><strong>{{ title.descricao || '—' }}</strong></td>
              <td>{{ title.documento || '—' }}</td>
              <td>{{ dateBR(title.vencimento) }}</td>
              <td>{{ dateBR(title.pagamento) }}</td>
              <td class="align-right">{{ brl(title.valorreal) }}</td>
              <td class="align-right">{{ brl(title.valorpago) }}</td>
              <td>{{ title.referencia || '—' }}</td>
              <td class="row-actions">
                <button type="button" class="icon-button" :disabled="loading" title="Alterar título" :aria-label="`Alterar título ${title.id}`" @click="edit(title.id)"><Pencil :size="16"/></button>
                <button type="button" class="icon-button danger" :disabled="loading" title="Excluir título" :aria-label="`Excluir título ${title.id}`" @click="remove(title)"><Trash2 :size="16"/></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel no-print report-filter-panel">
      <div class="panel-header"><div><h2>Relatório de títulos</h2><p>Filtre por situação e período para imprimir.</p></div></div>
      <form class="report-filters" @submit.prevent="printReport">
        <label>Data inicial<input v-model="reportFilters.inicio" class="report-control" type="date" required/></label>
        <label>Data final<input v-model="reportFilters.fim" class="report-control" type="date" required/></label>
        <label>Tipo<select v-model="reportFilters.tipo" class="report-control"><option value="aberto">Abertos</option><option value="pago">Pagos</option><option value="todos">Todos</option></select></label>
        <button class="btn btn-primary" type="submit" :disabled="reportLoading || !credor"><Printer :size="17"/> {{ reportLoading ? 'Gerando...' : 'Imprimir' }}</button>
      </form>
    </section>

    <section v-if="report" class="print-report">
      <EmpresaReportHeader :lines="addressLines"/>
      <header class="report-heading creditor-payable-report-heading">
        <span>TRANSPORTE WEB · FINANCEIRO</span>
        <h2>Relatório de títulos a pagar · {{ typeLabels[report.tipo] }}</h2>
        <p>Credor: {{ credor?.descricao }} · Conta {{ credor?.conta }}</p>
        <p>Período: {{ reportDateBR(report.inicio) }} a {{ reportDateBR(report.fim) }}</p>
      </header>
      <div class="table-container">
        <table class="data-table report-table" :class="{ 'paid-columns': report.tipo !== 'aberto' }">
          <thead><tr><th>Descrição</th><th>Documento</th><th>Vencimento</th><th v-if="report.tipo !== 'aberto'">Pagamento</th><th class="align-right">Valor</th></tr></thead>
          <tbody>
            <tr v-for="title in report.items" :key="title.id">
              <td>{{ title.descricao || '—' }}</td><td>{{ title.documento || '—' }}</td><td>{{ reportDateBR(title.vencimento) }}</td>
              <td v-if="report.tipo !== 'aberto'">{{ reportDateBR(title.pagamento) }}</td><td class="align-right">{{ brl(title.valor) }}</td>
            </tr>
            <tr v-if="!report.items.length"><td :colspan="report.tipo === 'aberto' ? 4 : 5" class="empty-state">Nenhum título no período informado.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="report-totals">
        <span v-if="report.tipo !== 'pago'">Em aberto <strong>{{ brl(report.totais.aberto) }}</strong></span>
        <span v-if="report.tipo !== 'aberto'">Pagos <strong>{{ brl(report.totais.pago) }}</strong></span>
        <span v-if="report.tipo === 'todos'">Total <strong>{{ brl(report.totais.todos) }}</strong></span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.report-filter-panel{margin-top:16px}
.report-filters{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;padding:14px}
.report-filters label{display:grid;gap:5px;min-width:170px;color:#53647a;font-size:13px;font-weight:600}
.report-control{min-height:42px;border:1px solid #dce3ec;border-radius:6px;padding:8px 10px;background:#fff;color:#26364b;font:14px 'DM Sans',sans-serif}
.report-filters .btn{min-height:42px;font-size:14px}
.print-report{background:#fff;margin-top:8px}
.report-heading{margin:16px 0;text-align:center}
.report-heading>span{font-size:11px;color:#718096}
.report-heading h2{margin:5px 0;font-size:19px}
.report-heading p{margin:3px 0;color:#53647a;font-size:13px}
.report-table{white-space:nowrap}
.report-table th,.report-table td{padding:8px 9px;border:1px solid #dfe5ec;text-align:left;font-size:13px}
.report-table th{background:#f5f7fa;color:#53647a;font-size:12px}
.report-table .align-right{text-align:right}
.report-totals{display:flex;justify-content:flex-end;gap:22px;margin-top:12px;padding:10px 0;border-top:1px solid #dfe5ec;font-size:13px}
.report-totals span{display:grid;gap:3px;color:#53647a}
.report-totals strong{color:#24364b;font-size:15px}
.report-table .empty-state{text-align:center!important;color:#718096}
.creditor-titles .page-heading h1{font-size:30px}
.creditor-titles .page-heading p{font-size:15px}
.creditor-titles .panel-header h2{font-size:19px}
.creditor-titles .panel-header p{font-size:14px}
.creditor-titles .panel-header .heading-actions{display:flex;gap:8px;flex-wrap:wrap}
.creditor-titles .panel-header .btn{min-height:46px;padding:10px 16px;font-size:15px}
.creditor-titles .table-container.cadastro-list .data-table th{padding:14px 13px;font-size:13px}
.creditor-titles .table-container.cadastro-list .data-table td{padding:5px 13px;font-size:15px;line-height:1.2}
.creditor-titles .icon-button{width:30px;height:30px}
.creditor-titles .empty-state{font-size:15px}
.creditor-titles .empty-state strong{font-size:16px}
.creditor-titles .empty-state span{font-size:14px}
@media(max-width:620px){
  .creditor-titles .page-heading h1{font-size:26px}
  .creditor-titles .table-container.cadastro-list .data-table th{font-size:12px}
  .creditor-titles .table-container.cadastro-list .data-table td{padding:5px 10px;font-size:14px}
  .creditor-titles .panel-header{align-items:flex-start;flex-direction:column}
}
@media print{
  .no-print{display:none!important}
  .print-report{display:block!important;margin:0!important}
  .report-heading{break-after:avoid}
  .report-totals{break-inside:avoid}
  :global(.sidebar),:global(.topbar),:global(.scrim){display:none!important}
  :global(.main){margin:0!important;min-height:0!important}
  :global(.content){max-width:none!important;margin:0!important;padding:0!important}
}
</style>
