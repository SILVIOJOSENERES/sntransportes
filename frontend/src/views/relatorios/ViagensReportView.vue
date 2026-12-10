<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { CircleAlert, Filter, Printer, RotateCcw } from 'lucide-vue-next';
import { viagensApi } from '../../services/api.js';

const filters = reactive({ motorista: 'Todos', veiculo: 'Todos', inicio: '', fim: '' });
const options = ref({ motoristas: [], veiculos: [] });
const report = ref(null);
const printItems = ref(null);
const loadingOptions = ref(true);
const loadingReport = ref(false);
const error = ref('');
const pageSize = 10;
const rows = computed(() => printItems.value ?? report.value?.items ?? []);
const pageCount = computed(() => Math.max(1, Math.ceil((report.value?.total ?? 0) / pageSize)));
const columns = computed(() => {
  const filtersUsed = report.value?.filtros ?? {};
  const specific = (value) => value && value.toLocaleLowerCase('pt-BR') !== 'todos';
  const visible = [
    { key: 'dates', label: 'Datas', width: 16 },
    { key: 'nome', label: 'Nome', width: 12 },
  ];
  if (!specific(filtersUsed.veiculo)) visible.push({ key: 'veiculo', label: 'Veículo', width: 11 });
  if (!specific(filtersUsed.motorista)) visible.push({ key: 'motorista', label: 'Motorista', width: 13 });
  visible.push(
    { key: 'destino', label: 'Destino', width: 16 },
    { key: 'valor', label: 'Valor total', width: 10.666, money: true },
    { key: 'valor_pago', label: 'Pago', width: 10.666, money: true },
    { key: 'valor_restante', label: 'Restante', width: 10.666, money: true },
  );
  const totalWidth = visible.reduce((total, column) => total + column.width, 0);
  return visible.map((column) => ({ ...column, width: `${(column.width / totalWidth) * 100}%` }));
});
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function dateShort(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}` : '—';
}
function dates(item) {
  return [item.data, item.data_saida, item.data_chegada].map(dateShort).join(' ');
}
function money(value) {
  return value == null ? '—' : currency.format(Number(value));
}
function cellValue(item, column) {
  if (column.key === 'dates') return dates(item);
  if (column.money) return money(item[column.key]);
  return item[column.key] || '—';
}
function params(page = 1) {
  return { ...filters, page };
}
function validateFilters() {
  if (!filters.inicio || !filters.fim) {
    error.value = 'Informe a data inicial e a data final.';
    return false;
  }
  if (filters.fim < filters.inicio) {
    error.value = 'A data final não pode ser anterior à data inicial.';
    return false;
  }
  return true;
}

async function loadOptions() {
  loadingOptions.value = true;
  try {
    options.value = await viagensApi.reportOptions();
  } catch (err) {
    error.value = err.message || 'Não foi possível carregar as opções do relatório.';
  } finally {
    loadingOptions.value = false;
  }
}

async function loadPage(page = 1) {
  if (!validateFilters()) return;
  loadingReport.value = true;
  error.value = '';
  printItems.value = null;
  try {
    report.value = await viagensApi.report(params(page));
  } catch (err) {
    report.value = null;
    error.value = err.message || 'Não foi possível gerar o relatório.';
  } finally {
    loadingReport.value = false;
  }
}

function clearFilters() {
  Object.assign(filters, { motorista: 'Todos', veiculo: 'Todos', inicio: '', fim: '' });
  report.value = null;
  printItems.value = null;
  error.value = '';
}

async function printReport() {
  if (!report.value || !validateFilters()) return;
  loadingReport.value = true;
  error.value = '';
  try {
    const firstPage = await viagensApi.report(params(1));
    const allItems = [...firstPage.items];
    const totalPages = Math.ceil(firstPage.total / firstPage.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const result = await viagensApi.report(params(page));
      allItems.push(...result.items);
    }
    printItems.value = allItems;
    window.print();
  } catch (err) {
    error.value = err.message || 'Não foi possível preparar a impressão.';
  } finally {
    loadingReport.value = false;
  }
}

function clearPrintItems() {
  printItems.value = null;
}

onMounted(() => {
  loadOptions();
  window.addEventListener('afterprint', clearPrintItems);
});
onBeforeUnmount(() => window.removeEventListener('afterprint', clearPrintItems));
</script>

<template>
  <div class="trip-report-page">
    <header class="page-heading no-print">
      <div><span class="eyebrow">RELATÓRIOS</span><h1>04. Viagens</h1><p>Filtre as viagens pela data de registro, motorista e veículo.</p></div>
    </header>

    <div v-if="error" class="alert alert-error no-print" role="alert"><CircleAlert :size="17"/> {{ error }}</div>

    <section class="panel filter-panel no-print">
      <form class="trip-report-filters" @submit.prevent="loadPage(1)">
        <label>Motorista
          <select v-model="filters.motorista" :disabled="loadingOptions">
            <option value="Todos">Todos</option>
            <option v-for="driver in options.motoristas" :key="driver" :value="driver">{{ driver }}</option>
          </select>
        </label>
        <label>Veículo
          <select v-model="filters.veiculo" :disabled="loadingOptions">
            <option value="Todos">Todos</option>
            <option v-for="vehicle in options.veiculos" :key="vehicle" :value="vehicle">{{ vehicle }}</option>
          </select>
        </label>
        <label>Data inicial<input v-model="filters.inicio" type="date" required></label>
        <label>Data final<input v-model="filters.fim" type="date" required :min="filters.inicio || undefined"></label>
        <div class="filter-actions">
          <button class="btn btn-primary" type="submit" :disabled="loadingReport || loadingOptions"><Filter :size="16"/> Gerar relatório</button>
          <button class="btn btn-secondary" type="button" :disabled="loadingReport" @click="clearFilters"><RotateCcw :size="15"/> Limpar</button>
          <button class="btn btn-secondary" type="button" :disabled="!report || loadingReport" @click="printReport"><Printer :size="16"/> Imprimir</button>
        </div>
      </form>
    </section>

    <div v-if="loadingReport && !report" class="panel loading-panel no-print">Gerando relatório...</div>

    <section v-if="report" class="trip-report-output">
      <div class="report-table-wrap">
        <table class="report-table">
          <colgroup>
            <col v-for="column in columns" :key="column.key" :style="{ width: column.width }">
          </colgroup>
          <thead>
            <tr>
              <th :colspan="columns.length" class="report-header-cell">
                <div class="print-title">TRANSPORTE WEB · RELATÓRIO DE VIAGENS</div>
                <div class="report-filter-summary">
                  <span><strong>Motorista:</strong> {{ report.filtros.motorista }}</span>
                  <span><strong>Veículo:</strong> {{ report.filtros.veiculo }}</span>
                  <span><strong>Data inicial:</strong> {{ report.filtros.inicio }}</span>
                  <span><strong>Data final:</strong> {{ report.filtros.fim }}</span>
                </div>
              </th>
            </tr>
            <tr class="column-headings">
              <th v-for="column in columns" :key="column.key">{{ column.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in rows" :key="item.codigo_viagem">
              <td v-for="column in columns" :key="column.key" :class="{ 'money-cell': column.money }">
                {{ cellValue(item, column) }}
              </td>
            </tr>
            <tr v-if="!rows.length"><td :colspan="columns.length" class="empty-report">Nenhuma viagem encontrada para os filtros selecionados.</td></tr>
          </tbody>
        </table>
      </div>
      <footer class="report-footer no-print">
        <span>{{ report.total }} registro(s)</span>
        <nav v-if="report.total > pageSize" class="pagination" aria-label="Paginação do relatório">
          <button class="btn btn-secondary" type="button" :disabled="report.page <= 1 || loadingReport" @click="loadPage(report.page - 1)">Anterior</button>
          <span>Página {{ report.page }} de {{ pageCount }}</span>
          <button class="btn btn-secondary" type="button" :disabled="report.page >= pageCount || loadingReport" @click="loadPage(report.page + 1)">Próxima</button>
        </nav>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.trip-report-page{display:flex;flex-direction:column;gap:14px}.page-heading{margin:0}.page-heading h1{margin:2px 0 4px;font:800 22px Manrope,sans-serif;color:#17263c}.page-heading p{margin:0;color:#718096;font-size:12px}.panel{padding:16px;border:1px solid #e6ebf2;border-radius:8px;background:#fff}.trip-report-filters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end}.trip-report-filters label{display:grid;gap:6px;color:#53647a;font-size:12px;font-weight:700}.trip-report-filters select,.trip-report-filters input{width:100%;min-height:40px;border:1px solid #dce3ec;border-radius:6px;padding:8px 10px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.trip-report-filters select:disabled{background:#f4f6f8}.filter-actions{grid-column:1/-1;display:flex;justify-content:center;flex-wrap:wrap;gap:9px;padding-top:2px}.btn{min-height:39px;border:1px solid transparent;border-radius:6px;padding:8px 13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 12px 'DM Sans',sans-serif;white-space:nowrap;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:#2465c5;color:#fff}.btn-secondary{border-color:#dce3ec;background:#fff;color:#40516a}.trip-report-output{min-width:0;background:#fff;border:1px solid #e2e7ed;border-radius:8px;padding:14px}.report-table-wrap{width:100%;overflow:auto}.report-table{width:100%;table-layout:fixed;border-collapse:collapse}.report-table th,.report-table td{padding:9px 8px;border:1px solid #cbd2da;text-align:left;vertical-align:top;font-size:11px;overflow-wrap:anywhere}.report-table th{background:#edf1f5;color:#28384d;font-size:10px;font-weight:800;text-transform:uppercase}.report-table td{color:#39495e}.report-table .dates-col{width:16%}.report-table .name-col{width:12%}.report-table .vehicle-col{width:11%}.report-table .driver-col{width:13%}.report-table .destination-col{width:16%}.report-table .amount-col{width:10.666%}.report-table .money-cell{text-align:right;white-space:nowrap}.report-header-cell{padding:8px!important;background:#fff!important;text-transform:none!important}.print-title{margin-bottom:8px;text-align:center;font-size:14px;font-weight:800}.report-filter-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:center;text-align:left;white-space:nowrap;font-size:10px}.report-filter-summary span{overflow:hidden;text-overflow:ellipsis}.column-headings th{background:#e8edf2}.empty-report{text-align:center!important;padding:18px!important;color:#718096!important}.report-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;color:#718096;font-size:11px}.pagination{display:flex;align-items:center;gap:9px}.pagination>span{min-width:100px;text-align:center}.no-print{display:block}
@media(max-width:850px){.trip-report-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filter-actions{grid-column:1/-1}.report-filter-summary{grid-template-columns:repeat(2,minmax(0,1fr));white-space:normal}}
@media(max-width:520px){.trip-report-filters{grid-template-columns:1fr}.filter-actions{grid-column:1/-1}.filter-actions .btn{flex:1}.trip-report-output{padding:9px}.report-footer{align-items:flex-start;flex-direction:column}}
@media print{
  :global(html:has(.trip-report-page)),:global(body:has(.trip-report-page)){width:100%!important;min-width:0!important;margin:0!important;background:#fff!important}
  :global(.shell:has(.trip-report-page) .sidebar),:global(.shell:has(.trip-report-page) .topbar),:global(.shell:has(.trip-report-page) .scrim){display:none!important}
  :global(.shell:has(.trip-report-page)),:global(.shell:has(.trip-report-page) .main){min-height:0!important;margin:0!important}
  :global(.content:has(.trip-report-page)){page:viagens-landscape!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;color:#111!important;font-size:8pt!important;line-height:1.15!important}
  .trip-report-page{display:block!important}.no-print{display:none!important}.trip-report-output{display:block!important;width:100%!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#fff!important}.report-table-wrap{width:100%!important;overflow:visible!important}.report-table{width:100%!important;table-layout:fixed!important}.report-table thead{display:table-header-group}.report-table tr{break-inside:avoid}.report-table th,.report-table td{padding:4px 5px!important;font-size:8pt!important;line-height:1.15!important}.report-table th{font-size:7.5pt!important}.report-header-cell{padding:2px 0 5px!important}.print-title{margin-bottom:5px;font-size:11pt}.report-filter-summary{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;font-size:8pt;white-space:nowrap}.report-filter-summary span{overflow:visible}.report-table .money-cell{white-space:nowrap}
}
</style>