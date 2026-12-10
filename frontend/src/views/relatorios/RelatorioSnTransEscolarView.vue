<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Download, Filter, Printer, RotateCcw } from 'lucide-vue-next';
import { relatoriosApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from './EmpresaReportHeader.vue';

const route = useRoute();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const reportFilters = {
  'receber-aberto': ['period', 'vehicle', 'school'],
  'receber-pagos': ['period', 'vehicle', 'school'],
  'receber-pagos-abertos': ['period', 'vehicle', 'school'],
  'pagar-aberto': ['period'],
  'pagar-pagos': ['period'],
  'pagar-pagos-abertos': ['period'],
  'alunos-cidade': ['vehicle', 'school'],
  'alunos-veiculo': ['vehicle', 'school'],
  aniversariantes: ['period'],
  'abastecimentos-veiculo': ['period', 'vehicle'],
  'servicos-executados': ['period', 'vehicle'],
  'viagens-veiculo': ['period', 'vehicle'],
  'viagens-motorista': ['period', 'driver'],
  'pagar-credor-aberto': ['period', 'creditor'],
  'pagar-credor-pagos': ['period', 'creditor'],
};
const options = ref({ veiculos: [], escolas: [], motoristas: [], credores: [] });
const report = ref(null);
const loading = ref(false);
const loadingOptions = ref(false);
const error = ref('');
const optionsError = ref('');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date());
const isReceivableReport = computed(() => String(route.params.tipo ?? '').startsWith('receber-'));
const initialDate = isReceivableReport.value ? '' : today;
const filters = reactive({
  inicio: initialDate,
  fim: initialDate,
  veiculo: '',
  escola: '',
  motorista: '',
  credor: '',
});
const filterTypes = computed(() => reportFilters[route.params.tipo] ?? []);

function queryParams() {
  const params = {};
  if (filterTypes.value.includes('period')) {
    params.inicio = filters.inicio;
    params.fim = filters.fim;
  }
  if (filterTypes.value.includes('vehicle')) params.veiculo = filters.veiculo;
  if (filterTypes.value.includes('school')) params.escola = filters.escola;
  if (filterTypes.value.includes('driver')) params.motorista = filters.motorista;
  if (filterTypes.value.includes('creditor')) params.credor = filters.credor;
  return params;
}

async function loadOptions() {
  loadingOptions.value = true;
  try {
    options.value = await relatoriosApi.snTransEscolarOptions();
  } catch (err) {
    optionsError.value = err.message || 'Não foi possível carregar as opções dos relatórios.';
  } finally {
    loadingOptions.value = false;
  }
}

async function loadReport() {
  loading.value = true;
  error.value = '';
  try {
    report.value = await relatoriosApi.snTransEscolar(route.params.tipo, queryParams());
  } catch (err) {
    report.value = null;
    error.value = err.message || 'Não foi possível carregar o relatório.';
  } finally {
    loading.value = false;
  }
}

function clearFilters() {
  filters.inicio = isReceivableReport.value ? '' : today;
  filters.fim = isReceivableReport.value ? '' : today;
  filters.veiculo = '';
  filters.escola = '';
  filters.motorista = '';
  filters.credor = '';
  loadReport();
}

function exportCsv() {
  window.location.assign(relatoriosApi.snTransEscolarCsvUrl(route.params.tipo, queryParams()));
}

async function printReport() {
  await loadAddress();
  await nextTick();
  window.print();
}

function formatValue(value, type) {
  if (value == null || value === '') return '—';
  if (type === 'currency') return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (type === 'number') return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  if (type === 'date') {
    const raw = String(value).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [year, month, day] = raw.split('-');
      return `${day}/${month}/${year}`;
    }
  }
  return String(value);
}

onMounted(async () => {
  await loadOptions();
  await loadReport();
});
watch(() => route.params.tipo, (newType, oldType) => {
  report.value = null;
  const newIsReceivable = String(newType ?? '').startsWith('receber-');
  const oldIsReceivable = String(oldType ?? '').startsWith('receber-');
  if (newIsReceivable && !oldIsReceivable) {
    filters.inicio = '';
    filters.fim = '';
  } else if (!newIsReceivable && oldIsReceivable && !filters.inicio && !filters.fim) {
    filters.inicio = today;
    filters.fim = today;
  }
  loadReport();
});
</script>

<template>
  <EmpresaReportHeader :lines="addressLines" />
  <div class="page-heading legacy-report-heading" :class="{ 'receivable-report-heading': isReceivableReport }">
    <div>
      <div class="eyebrow">RELATÓRIOS SnTransEscolar</div>
      <h1>{{ report?.title || 'Relatório' }}</h1>
      <p>Consulte, imprima ou exporte os dados do relatório selecionado.</p>
    </div>
    <div class="heading-actions">
      <button class="btn btn-secondary" :disabled="loading || !report" @click="exportCsv"><Download :size="16"/> Exportar CSV</button>
      <button class="btn btn-secondary" :disabled="loading || !report" @click="printReport"><Printer :size="16"/> Imprimir</button>
    </div>
  </div>

  <div v-if="optionsError" class="alert alert-error">{{ optionsError }}</div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>

  <section class="panel legacy-report-filter">
    <div class="panel-header">
      <div><h2><Filter :size="16"/> Filtros do relatório</h2><p>Os filtros disponíveis variam conforme o relatório.</p></div>
    </div>
    <form class="legacy-report-filter-grid" @submit.prevent="loadReport">
      <label v-if="filterTypes.includes('period')" class="form-field">
        <span>{{ route.params.tipo === 'aniversariantes' ? 'Data inicial (mês/dia)' : 'Data inicial' }}</span>
        <input v-model="filters.inicio" type="date">
      </label>
      <label v-if="filterTypes.includes('period')" class="form-field">
        <span>{{ route.params.tipo === 'aniversariantes' ? 'Data final (mês/dia)' : 'Data final' }}</span>
        <input v-model="filters.fim" type="date">
      </label>
      <label v-if="filterTypes.includes('vehicle')" class="form-field">
        <span>Veículo</span>
        <select v-model="filters.veiculo" :disabled="loadingOptions">
          <option value="">Todos os veículos</option>
          <option v-for="item in options.veiculos" :key="item.id" :value="String(item.id)">{{ item.codigo }} · {{ item.nome }}</option>
        </select>
      </label>
      <label v-if="filterTypes.includes('school')" class="form-field">
        <span>Escola</span>
        <select v-model="filters.escola" :disabled="loadingOptions">
          <option value="">Todas as escolas</option>
          <option v-for="item in options.escolas" :key="item.id" :value="String(item.id)">{{ item.codigo }} · {{ item.nome }}</option>
        </select>
      </label>
      <label v-if="filterTypes.includes('driver')" class="form-field">
        <span>Motorista</span>
        <select v-model="filters.motorista" :disabled="loadingOptions">
          <option value="">Todos os motoristas</option>
          <option v-for="item in options.motoristas" :key="item.id" :value="String(item.id)">{{ item.nome }}</option>
        </select>
      </label>
      <label v-if="filterTypes.includes('creditor')" class="form-field">
        <span>Credor</span>
        <select v-model="filters.credor" :disabled="loadingOptions">
          <option value="">Todos os credores</option>
          <option v-for="item in options.credores" :key="item.id" :value="String(item.id)">{{ item.conta }} · {{ item.descricao }}</option>
        </select>
      </label>
      <div class="filter-actions">
        <button class="btn btn-primary" type="submit" :disabled="loading || loadingOptions"><Filter :size="15"/> Aplicar filtros</button>
        <button class="btn btn-secondary" type="button" :disabled="loading || loadingOptions" @click="clearFilters"><RotateCcw :size="15"/> Limpar</button>
      </div>
    </form>
  </section>

  <div v-if="loading && !report" class="panel loading-panel">Carregando relatório...</div>
  <template v-if="report">
    <section class="panel legacy-report-table" :class="{ 'receivable-report-table': isReceivableReport }">
      <div v-if="loading" class="report-refreshing">Atualizando relatório...</div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th v-for="column in report.columns" :key="column.key" :class="{ 'receivable-name-column': isReceivableReport && column.key === 'aluno' }">{{ column.label }}</th></tr></thead>
          <tbody>
            <tr v-for="(row, index) in report.rows" :key="index">
              <td v-for="column in report.columns" :key="column.key" :class="{ 'receivable-name-column': isReceivableReport && column.key === 'aluno' }">{{ formatValue(row[column.key], column.type) }}</td>
            </tr>
            <tr v-if="!report.rows.length"><td class="empty-table" :colspan="report.columns.length">Nenhum registro encontrado para os filtros selecionados.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
    <section v-if="report.summary.length" class="legacy-report-summary">
      <article v-for="item in report.summary" :key="item.label">
        <span>{{ item.label }}</span>
        <strong>{{ formatValue(item.value, item.type) }}</strong>
      </article>
    </section>
    <p class="legacy-report-count">{{ report.rows.length.toLocaleString('pt-BR') }} registro(s)</p>
  </template>
</template>

<style scoped>
.legacy-report-heading{align-items:flex-start}.heading-actions{display:flex;gap:8px;flex-wrap:wrap}
.legacy-report-filter{margin-bottom:16px}.legacy-report-filter .panel-header h2{display:flex;align-items:center;gap:8px}
.legacy-report-filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:13px;align-items:end}
.legacy-report-filter-grid .form-field{display:grid;gap:6px}.legacy-report-filter-grid .form-field span{font-size:11px;font-weight:600;color:#596a80}
.legacy-report-filter-grid input,.legacy-report-filter-grid select{width:100%;min-height:39px;border:1px solid #dce3ec;border-radius:7px;background:white;padding:9px 10px;color:#26364b;font:12px 'DM Sans',sans-serif}
.filter-actions{display:flex;gap:7px;flex-wrap:wrap}.legacy-report-table{padding:0;overflow:hidden}.legacy-report-table .table-wrap{overflow:auto}
.legacy-report-table .data-table{white-space:normal}.legacy-report-table .data-table th,.legacy-report-table .data-table td{min-width:100px}
.receivable-report-table .data-table{width:max-content;max-width:100%;table-layout:auto}.receivable-report-table .data-table th,.receivable-report-table .data-table td{min-width:0}
.receivable-name-column{width:40ch;max-width:40ch;white-space:normal;overflow-wrap:anywhere}
.legacy-report-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:16px}
.legacy-report-summary article{display:grid;gap:8px;background:#fff;border:1px solid #e6ebf2;border-radius:12px;padding:17px}
.legacy-report-summary span{font-size:11px;color:#718096;font-weight:600}.legacy-report-summary strong{font:700 18px Manrope,sans-serif;color:#243b59}
.legacy-report-count{color:#718096;font-size:11px;text-align:right}.report-refreshing{padding:8px 14px;color:#718096;font-size:11px}
@media(max-width:600px){.legacy-report-heading{align-items:flex-start;flex-direction:column}.heading-actions{width:100%}.heading-actions .btn{flex:1}}
@media print{.legacy-report-filter,.legacy-report-heading .heading-actions,.legacy-report-count{display:none!important}.legacy-report-table,.legacy-report-summary article{box-shadow:none;break-inside:avoid}.legacy-report-table{border:1px solid #bbb}}
</style>
