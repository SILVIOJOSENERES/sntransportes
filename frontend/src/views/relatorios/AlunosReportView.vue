<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { CircleAlert, Printer, RotateCcw, Search } from 'lucide-vue-next';
import { relatoriosApi } from '../../services/api.js';

const filters = reactive({ cidade: '', bairro: '', veiculo: '', escola: '', situacao: 'TODOS' });
const options = ref({ cidades: [], bairros: [], veiculos: [], escolas: [] });
const report = ref(null);
const loadingOptions = ref(true);
const loadingReport = ref(false);
const error = ref('');
const currentPage = ref(1);
const pageSize = 10;
const pageCount = computed(() => Math.max(1, Math.ceil((report.value?.items.length ?? 0) / pageSize)));

function isOnCurrentPage(index) {
  const start = (currentPage.value - 1) * pageSize;
  return index >= start && index < start + pageSize;
}

async function loadOptions() {
  loadingOptions.value = true;
  error.value = '';
  try {
    options.value = await relatoriosApi.alunosOptions();
  } catch (err) {
    error.value = err.message || 'Não foi possível carregar as opções do relatório.';
  } finally {
    loadingOptions.value = false;
  }
}

async function generateReport() {
  loadingReport.value = true;
  error.value = '';
  try {
    report.value = await relatoriosApi.alunos(filters);
    currentPage.value = 1;
  } catch (err) {
    report.value = null;
    error.value = err.message || 'Não foi possível gerar o relatório.';
  } finally {
    loadingReport.value = false;
  }
}

function clearFilters() {
  Object.assign(filters, { cidade: '', bairro: '', veiculo: '', escola: '', situacao: 'TODOS' });
  report.value = null;
  currentPage.value = 1;
  error.value = '';
}

function printReport() {
  window.print();
}

onMounted(loadOptions);
</script>

<template>
  <div class="students-report-page">
    <header class="page-heading no-print">
      <div><span class="eyebrow">RELATÓRIOS</span><h1>03. Alunos</h1><p>Filtre os alunos por cidade, bairro, veículo e escola.</p></div>
    </header>

    <div v-if="error" class="alert alert-error no-print" role="alert"><CircleAlert :size="17"/> {{ error }}</div>

    <section class="panel filter-panel no-print">
      <form class="student-report-filters" @submit.prevent="generateReport">
        <label>Cidade
          <select v-model="filters.cidade" :disabled="loadingOptions" class="form-control">
            <option value="">Todas</option>
            <option v-for="city in options.cidades" :key="city" :value="city">{{ city }}</option>
          </select>
        </label>
        <label>Bairro
          <select v-model="filters.bairro" :disabled="loadingOptions" class="form-control">
            <option value="">Todos</option>
            <option v-for="neighborhood in options.bairros" :key="neighborhood" :value="neighborhood">{{ neighborhood }}</option>
          </select>
        </label>
        <label>Veículo
          <select v-model="filters.veiculo" :disabled="loadingOptions" class="form-control">
            <option value="">Todos</option>
            <option v-for="vehicle in options.veiculos" :key="vehicle" :value="vehicle">{{ vehicle }}</option>
          </select>
        </label>
        <label>Escola
          <select v-model="filters.escola" :disabled="loadingOptions" class="form-control">
            <option value="">Todas</option>
            <option v-for="school in options.escolas" :key="school" :value="school">{{ school }}</option>
          </select>
        </label>
        <label class="situation-filter">Situação
          <select v-model="filters.situacao" class="form-control">
            <option value="TODOS">Todos</option>
            <option value="ATIVO">Ativo</option>
            <option value="INATIVO">Inativo</option>
          </select>
        </label>
        <div class="filter-actions">
          <button class="btn btn-primary" type="submit" :disabled="loadingOptions || loadingReport"><Search :size="16"/> {{ loadingReport ? 'Gerando...' : 'Gerar relatório' }}</button>
          <button class="btn btn-secondary" type="button" @click="clearFilters"><RotateCcw :size="15"/> Limpar</button>
          <button class="btn btn-secondary" type="button" :disabled="!report" @click="printReport"><Printer :size="16"/> Imprimir</button>
        </div>
      </form>
    </section>

    <section v-if="report" class="students-report-print">
      <header class="report-title">
        <div class="report-title-main"><span>TRANSPORTE WEB · CADASTRO</span><h2>Relatório de alunos</h2></div>
        <div class="report-filter-summary" aria-label="Filtros utilizados">
          <span><strong>Cidade:</strong> {{ report.filtros.cidade }}</span>
          <span><strong>Bairro:</strong> {{ report.filtros.bairro }}</span>
          <span><strong>Veículo:</strong> {{ report.filtros.veiculo }}</span>
          <span><strong>Escola:</strong> {{ report.filtros.escola }}</span>
          <span><strong>Situação:</strong> {{ report.filtros.situacao }}</span>
        </div>
      </header>

      <div class="report-table-wrap">
        <table class="report-table" :class="{ 'vehicle-report-table': report.veiculoSelecionado }">
          <thead>
            <tr v-if="report.veiculoSelecionado"><th>Nome</th><th>Rua</th><th>Bairro</th><th>Cidade</th><th>Fones</th></tr>
            <tr v-else><th>Matrícula</th><th>Nome</th><th>Nome de guerra</th><th>Veículo</th><th>Série</th><th>Fones</th><th>Cidade</th><th>Bairro</th></tr>
          </thead>
          <tbody>
            <template v-if="report.veiculoSelecionado">
              <tr v-for="(student, index) in report.items" :key="student.key" :class="{ 'off-page': !isOnCurrentPage(index) }"><td>{{ student.nome }}</td><td>{{ student.rua }}</td><td>{{ student.bairro }}</td><td>{{ student.cidade }}</td><td>{{ student.fones }}</td></tr>
            </template>
            <template v-else>
              <tr v-for="(student, index) in report.items" :key="student.key" :class="{ 'off-page': !isOnCurrentPage(index) }"><td>{{ student.matricula }}</td><td>{{ student.nome }}</td><td>{{ student.nomeDeGuerra }}</td><td>{{ student.veiculo }}</td><td>{{ student.serie }}</td><td>{{ student.fones }}</td><td>{{ student.cidade }}</td><td>{{ student.bairro }}</td></tr>
            </template>
            <tr v-if="!report.items.length"><td :colspan="report.veiculoSelecionado ? 5 : 8" class="empty-report">Nenhum aluno encontrado para os filtros selecionados.</td></tr>
          </tbody>
        </table>
      </div>
      <footer class="report-footer"><span>{{ report.total }} registro(s)</span><nav v-if="report.total > pageSize" class="pagination no-print" aria-label="Paginação do relatório"><button class="btn btn-secondary" type="button" :disabled="currentPage === 1" @click="currentPage -= 1">Anterior</button><span>Página {{ currentPage }} de {{ pageCount }}</span><button class="btn btn-secondary" type="button" :disabled="currentPage === pageCount" @click="currentPage += 1">Próxima</button></nav></footer>
    </section>
  </div>
</template>

<style scoped>
.students-report-page{display:flex;flex-direction:column;gap:12px}.page-heading{margin-bottom:0}.page-heading h1{margin:0;font:800 22px Manrope,sans-serif;color:#17263c}.page-heading p{margin:4px 0 0;color:#718096;font-size:12px}.panel{padding:16px;border:1px solid #e6ebf2;border-radius:8px;background:#fff}.student-report-filters{display:grid;grid-template-columns:repeat(4,minmax(150px,1fr)) auto;align-items:end;gap:12px}.student-report-filters label{display:grid;gap:5px;color:#53647a;font-size:12px;font-weight:700}.form-control{width:100%;min-height:39px;border:1px solid #dce3ec;border-radius:6px;padding:8px 10px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.form-control:disabled{background:#f4f6f8}.filter-actions{display:flex;gap:8px}.btn{min-height:39px;border:1px solid transparent;border-radius:6px;padding:8px 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 12px 'DM Sans',sans-serif;white-space:nowrap;cursor:pointer}.btn:disabled{opacity:.55;cursor:not-allowed}.btn-primary{background:#2465c5;color:#fff}.btn-secondary{border-color:#dce3ec;background:#fff;color:#40516a}.students-report-print{padding:18px;background:#fff;color:#17263c}.report-title{display:grid;gap:10px;margin-bottom:12px}.report-title-main{text-align:center}.report-title-main>span{font-size:10px;font-weight:700;letter-spacing:.08em;color:#53647a}.report-title-main h2{margin:3px 0 0;font:700 19px Manrope,sans-serif}.report-filter-summary{display:flex;justify-content:space-between;gap:12px;padding:7px 10px;border:1px solid #aeb8c5;background:#f6f8fa;font-size:11px;white-space:nowrap}.report-filter-summary span{min-width:0;overflow:hidden;text-overflow:ellipsis}.report-table-wrap{overflow:auto}.report-table{width:100%;border-collapse:collapse}.report-table th,.report-table td{padding:7px 8px;border:1px solid #b9c1cb;text-align:left;font-size:11px}.report-table th{background:#edf1f5;color:#28384d;font-size:10px;font-weight:800;text-transform:uppercase}.report-table tbody tr:nth-child(even){background:#fafbfc}.report-table td{color:#34445a}.empty-report{text-align:center!important;color:#718096}.report-footer{display:flex;align-items:center;justify-content:space-between;margin-top:8px;font-size:11px;color:#53647a}
@media(max-width:1000px){.student-report-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filter-actions{grid-column:1/-1}.report-filter-summary{flex-wrap:wrap;white-space:normal}}
@media(max-width:560px){.student-report-filters{grid-template-columns:1fr}.filter-actions{grid-column:auto}.report-filter-summary{display:grid;grid-template-columns:1fr 1fr}.students-report-print{padding:10px}.report-table{min-width:760px}}
@media print{
  :global(html:has(.students-report-print)),:global(body:has(.students-report-print)){width:auto!important;min-width:0!important;margin:0!important;background:#fff!important}
  :global(.shell:has(.students-report-print) .sidebar),:global(.shell:has(.students-report-print) .topbar),:global(.shell:has(.students-report-print) .scrim){display:none!important}
  :global(.shell:has(.students-report-print)),:global(.shell:has(.students-report-print) .main){min-height:0!important;margin:0!important}
  :global(.content:has(.students-report-print)){max-width:none!important;margin:0!important;padding:0!important}
  .students-report-page{display:block!important}.no-print{display:none!important}.students-report-print,.students-report-print *{page:students-landscape!important}.students-report-print{display:block!important;width:100%;margin:0;padding:0;background:#fff}.report-title{gap:7px;margin-bottom:8px}.report-title-main>span{font-size:9pt}.report-title-main h2{font-size:15pt}.report-filter-summary{gap:10px;padding:5px 8px;font-size:9pt;white-space:nowrap}.report-filter-summary span{overflow:visible}.report-table-wrap{overflow:visible}.report-table{width:100%;table-layout:auto}.report-table th,.report-table td{padding:4px 6px;font-size:8.5pt}.report-table th{font-size:8pt}.report-table tbody tr{break-inside:avoid}.report-footer{margin-top:5px}
}
@media screen{
  .student-report-filters{grid-template-columns:repeat(4,minmax(0,1fr)) minmax(100px,.65fr)}.situation-filter select{width:112px;max-width:100%}.filter-actions{grid-column:1/-1;justify-content:center;flex-wrap:wrap}.report-footer{justify-content:space-between}.pagination{display:flex;align-items:center;gap:8px}.pagination>span{min-width:100px;text-align:center}.report-table .off-page{display:none}
}
@media screen and (max-width:1000px){.student-report-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filter-actions{grid-column:1/-1}}
@media screen and (max-width:560px){.student-report-filters{grid-template-columns:1fr}.filter-actions{grid-column:1/-1}}
@media print{.report-table .off-page{display:table-row!important}}
</style>
