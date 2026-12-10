<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { CircleAlert, Filter, Printer, RotateCcw } from 'lucide-vue-next';
import { alunosApi } from '../../services/api.js';

const filters = reactive({ inicio: '', fim: '', situacao: 'TODOS' });
const report = ref(null);
const printItems = ref(null);
const loading = ref(false);
const error = ref('');
const pageSize = 10;
const rows = computed(() => printItems.value ?? report.value?.items ?? []);
const pageCount = computed(() => Math.max(1, Math.ceil((report.value?.total ?? 0) / pageSize)));

function formatDayMonthInput(field, event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
  filters[field] = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function validDayMonth(value) {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const date = new Date(Date.UTC(2000, month - 1, day));
  return date.getUTCDate() === day && date.getUTCMonth() === month - 1;
}

function validateFilters() {
  if (!validDayMonth(filters.inicio) || !validDayMonth(filters.fim)) {
    error.value = 'Informe as duas datas válidas no formato DD/MM.';
    return false;
  }
  return true;
}

function params(page = 1) {
  return { inicio: filters.inicio, fim: filters.fim, situacao: filters.situacao, page };
}

async function loadPage(page = 1) {
  if (!validateFilters()) return;
  loading.value = true;
  error.value = '';
  printItems.value = null;
  try {
    report.value = await alunosApi.aniversariantes(params(page));
  } catch (err) {
    report.value = null;
    error.value = err.message || 'Não foi possível gerar o relatório.';
  } finally {
    loading.value = false;
  }
}

function clearFilters() {
  Object.assign(filters, { inicio: '', fim: '', situacao: 'TODOS' });
  report.value = null;
  printItems.value = null;
  error.value = '';
}

async function printReport() {
  if (!report.value || !validateFilters()) return;
  loading.value = true;
  error.value = '';
  try {
    const firstPage = await alunosApi.aniversariantes(params(1));
    const allItems = [...firstPage.items];
    const totalPages = Math.ceil(firstPage.total / firstPage.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const result = await alunosApi.aniversariantes(params(page));
      allItems.push(...result.items);
    }
    printItems.value = allItems;
    await nextTick();
    window.print();
  } catch (err) {
    error.value = err.message || 'Não foi possível preparar a impressão.';
  } finally {
    loading.value = false;
  }
}

function clearPrintItems() {
  printItems.value = null;
}

onMounted(() => window.addEventListener('afterprint', clearPrintItems));
onBeforeUnmount(() => window.removeEventListener('afterprint', clearPrintItems));
</script>

<template>
  <div class="birthdays-report-page">
    <header class="page-heading no-print">
      <div><span class="eyebrow">RELATÓRIOS</span><h1>Alunos aniversariantes</h1><p>Consulte os aniversários pelo dia e mês, sem considerar o ano.</p></div>
    </header>

    <div v-if="error" class="alert alert-error no-print" role="alert"><CircleAlert :size="17"/> {{ error }}</div>

    <section class="panel birthdays-filter-panel no-print">
      <form class="birthdays-filters" @submit.prevent="loadPage(1)">
        <label>Data inicial
          <input :value="filters.inicio" type="text" inputmode="numeric" placeholder="DD/MM" maxlength="5" pattern="[0-9]{2}/[0-9]{2}" required @input="formatDayMonthInput('inicio', $event)">
        </label>
        <label>Data final
          <input :value="filters.fim" type="text" inputmode="numeric" placeholder="DD/MM" maxlength="5" pattern="[0-9]{2}/[0-9]{2}" required @input="formatDayMonthInput('fim', $event)">
        </label>
        <label>Situação
          <select v-model="filters.situacao">
            <option value="TODOS">Todos</option>
            <option value="ATIVO">Ativo</option>
            <option value="INATIVO">Inativo</option>
          </select>
        </label>
        <div class="filter-actions">
          <button class="btn btn-primary" type="submit" :disabled="loading"><Filter :size="16"/> {{ loading ? 'Gerando...' : 'Gerar relatório' }}</button>
          <button class="btn btn-secondary" type="button" :disabled="loading" @click="clearFilters"><RotateCcw :size="15"/> Limpar</button>
          <button class="btn btn-secondary" type="button" :disabled="!report || loading" @click="printReport"><Printer :size="16"/> Imprimir</button>
        </div>
      </form>
    </section>

    <section v-if="report" class="birthdays-report-print">
      <div class="birthdays-table-wrap">
        <table class="birthdays-table">
          <colgroup>
            <col style="width:7%"><col style="width:8%"><col style="width:13%"><col style="width:11%"><col style="width:8%">
            <col style="width:13%"><col style="width:9%"><col style="width:9%"><col style="width:12%"><col style="width:10%">
          </colgroup>
          <thead>
            <tr>
              <th colspan="10" class="report-header-cell">
                <div class="print-title">TRANSPORTE WEB · ALUNOS ANIVERSARIANTES</div>
                <div class="report-filter-summary">
                  <span><strong>Data inicial:</strong> {{ report.filtros.inicio }}</span>
                  <span><strong>Data final:</strong> {{ report.filtros.fim }}</span>
                  <span><strong>Situação:</strong> {{ report.filtros.situacao }}</span>
                </div>
              </th>
            </tr>
            <tr class="column-headings">
              <th>Nascimento</th><th>Matrícula</th><th>Nome</th><th>Nome de guerra</th><th>Série</th>
              <th>Rua</th><th>Bairro</th><th>Cidade</th><th>Fones</th><th>E-mail</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in rows" :key="item.key">
              <td>{{ item.nascimento }}</td><td>{{ item.matricula }}</td><td>{{ item.nome }}</td>
              <td>{{ item.nomeDeGuerra }}</td><td>{{ item.serie }}</td><td>{{ item.rua }}</td>
              <td>{{ item.bairro }}</td><td>{{ item.cidade }}</td><td>{{ item.fones }}</td><td>{{ item.email }}</td>
            </tr>
            <tr v-if="!rows.length"><td colspan="10" class="empty-report">Nenhum aniversariante encontrado no período selecionado.</td></tr>
          </tbody>
        </table>
      </div>
      <footer class="report-footer no-print">
        <span>{{ report.total }} aniversariante(s)</span>
        <nav v-if="report.total > pageSize" class="pagination" aria-label="Paginação do relatório">
          <button class="btn btn-secondary" type="button" :disabled="report.page <= 1 || loading" @click="loadPage(report.page - 1)">Anterior</button>
          <span>Página {{ report.page }} de {{ pageCount }}</span>
          <button class="btn btn-secondary" type="button" :disabled="report.page >= pageCount || loading" @click="loadPage(report.page + 1)">Próxima</button>
        </nav>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.birthdays-report-page{display:flex;flex-direction:column;gap:14px}.page-heading{margin:0}.page-heading h1{margin:2px 0 4px;font:800 22px Manrope,sans-serif;color:#17263c}.page-heading p{margin:0;color:#718096;font-size:12px}.birthdays-filter-panel{padding:16px;border:1px solid #e6ebf2;border-radius:8px;background:#fff}.birthdays-filters{display:grid;grid-template-columns:repeat(2,minmax(180px,1fr));gap:12px;align-items:end}.birthdays-filters label{display:grid;gap:6px;color:#53647a;font-size:12px;font-weight:700}.birthdays-filters input{width:100%;min-height:40px;border:1px solid #dce3ec;border-radius:6px;padding:8px 10px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.filter-actions{grid-column:1/-1;display:flex;justify-content:center;flex-wrap:wrap;gap:9px;padding-top:2px}.btn{min-height:39px;border:1px solid transparent;border-radius:6px;padding:8px 13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 12px 'DM Sans',sans-serif;white-space:nowrap;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:#2465c5;color:#fff}.btn-secondary{border-color:#dce3ec;background:#fff;color:#40516a}.birthdays-report-print{min-width:0;background:#fff;border:1px solid #e2e7ed;border-radius:8px;padding:14px}.birthdays-table-wrap{width:100%;overflow:auto}.birthdays-table{width:100%;table-layout:fixed;border-collapse:collapse}.birthdays-table th,.birthdays-table td{padding:7px 6px;border:1px solid #cbd2da;text-align:left;vertical-align:top;font-size:10px;overflow-wrap:anywhere}.birthdays-table th{background:#edf1f5;color:#28384d;font-size:9px;font-weight:800;text-transform:uppercase}.birthdays-table td{color:#39495e}.birthdays-table th:nth-child(1){width:7%}.birthdays-table th:nth-child(2){width:8%}.birthdays-table th:nth-child(3){width:13%}.birthdays-table th:nth-child(4){width:11%}.birthdays-table th:nth-child(5){width:8%}.birthdays-table th:nth-child(6){width:13%}.birthdays-table th:nth-child(7){width:9%}.birthdays-table th:nth-child(8){width:9%}.birthdays-table th:nth-child(9){width:12%}.birthdays-table th:nth-child(10){width:10%}.report-header-cell{padding:7px!important;background:#fff!important;text-transform:none!important}.print-title{margin-bottom:7px;text-align:center;font-size:14px;font-weight:800}.report-filter-summary{display:flex;justify-content:space-between;gap:12px;align-items:center;white-space:nowrap;font-size:10px}.report-filter-summary span{flex:1}.column-headings th{background:#e8edf2}.empty-report{text-align:center!important;padding:18px!important;color:#718096!important}.report-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;color:#718096;font-size:11px}.pagination{display:flex;align-items:center;gap:9px}.pagination>span{min-width:100px;text-align:center}
@media(max-width:850px){.birthdays-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.birthdays-table{min-width:1000px}}
@media(max-width:520px){.birthdays-filters{grid-template-columns:1fr}.filter-actions{grid-column:1/-1}.filter-actions .btn{flex:1}.birthdays-report-print{padding:9px}.report-footer{align-items:flex-start;flex-direction:column}}
.birthdays-filter-panel{width:fit-content;max-width:100%}.birthdays-filters{width:fit-content;max-width:100%;grid-template-columns:124px 124px 120px auto;gap:8px}.birthdays-filters input,.birthdays-filters select{width:100%;min-height:40px;border:1px solid #dce3ec;border-radius:6px;padding:8px 10px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.filter-actions{grid-column:auto;justify-content:flex-start;flex-wrap:nowrap;gap:6px;padding-top:0}
@media(max-width:920px){.birthdays-filter-panel{width:100%}.birthdays-filters{width:100%;grid-template-columns:repeat(2,minmax(124px,1fr))}.birthdays-filters input{width:100%}.filter-actions{grid-column:1/-1;justify-content:center;flex-wrap:wrap;padding-top:2px}}
@media print{
  :global(html:has(.birthdays-report-print)),:global(body:has(.birthdays-report-print)){page:birthdays-landscape!important;width:100%!important;min-width:0!important;margin:0!important;background:#fff!important}
  :global(.shell:has(.birthdays-report-print) .sidebar),:global(.shell:has(.birthdays-report-print) .topbar),:global(.shell:has(.birthdays-report-print) .scrim){display:none!important}
  :global(.shell:has(.birthdays-report-print)),:global(.shell:has(.birthdays-report-print) .main){min-height:0!important;margin:0!important}
  :global(.shell:has(.birthdays-report-print)),:global(.shell:has(.birthdays-report-print) .main),:global(.content:has(.birthdays-report-print)),.birthdays-report-page,.birthdays-report-print,.birthdays-table-wrap,.birthdays-table{page:birthdays-landscape!important}
  :global(.content:has(.birthdays-report-print)){width:100%!important;max-width:none!important;margin:0!important;padding:0!important;color:#111!important;font-size:8pt!important;line-height:1.15!important}
  .birthdays-report-page{display:block!important}.no-print{display:none!important}.birthdays-report-print{display:block!important;width:100%!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#fff!important}.birthdays-table-wrap{width:100%!important;overflow:visible!important}.birthdays-table{width:100%!important;table-layout:fixed!important}.birthdays-table thead{display:table-header-group}.birthdays-table tr{break-inside:avoid}.birthdays-table th,.birthdays-table td{padding:2px 4px!important;font-size:7.5pt!important;line-height:1!important}.birthdays-table th{font-size:7pt!important}.report-header-cell{padding:1px 0 3px!important}.print-title{margin-bottom:3px;font-size:11pt}.report-filter-summary{gap:6px;font-size:8pt;white-space:nowrap}.birthdays-table td:nth-child(9),.birthdays-table td:nth-child(10){overflow-wrap:anywhere}
}
</style>