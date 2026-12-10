<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Download, Printer, RefreshCw, BarChart3, Fuel, Wrench, Gauge, AlertTriangle, Filter, RotateCcw } from 'lucide-vue-next';
import { relatoriosApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from './EmpresaReportHeader.vue';

const filtros = reactive({ inicio: '', fim: '', veiculo: '' });
const route = useRoute();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const report = ref(null);
const loading = ref(false);
const error = ref('');
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const decimal2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const decimal3 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

const totalFuelRecords = computed(() => report.value?.combustivel?.registros ?? 0);
const totalServiceRecords = computed(() => report.value?.manutencao?.registros ?? 0);
function money(value) { return currency.format(Number(value ?? 0)); }
function number(value, places = 2) { return (places === 3 ? decimal3 : decimal2).format(Number(value ?? 0)); }
function integer(value) { return Number(value ?? 0).toLocaleString('pt-BR'); }
function dateBR(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
function queryParams() { return { inicio: filtros.inicio, fim: filtros.fim, veiculo: filtros.veiculo }; }
async function load() {
  loading.value = true;
  error.value = '';
  try {
    report.value = await relatoriosApi.operacional(queryParams());
    filtros.inicio = report.value.filtros.inicio;
    filtros.fim = report.value.filtros.fim;
    filtros.veiculo = report.value.filtros.veiculo_id;
    await scrollToHash();
  } catch (err) {
    error.value = err.message || 'Não foi possível carregar os relatórios.';
  } finally {
    loading.value = false;
  }
  async function scrollToHash() {
    if (!route.hash) return;
    await nextTick();
    document.querySelector(route.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  watch(() => route.hash, scrollToHash);
}
function clearFilters() {
  filtros.inicio = '';
  filtros.fim = '';
  filtros.veiculo = '';
  load();
}
function exportCsv() {
  window.location.assign(relatoriosApi.csvUrl(queryParams()));
}
async function printReport() {
  await loadAddress();
  await nextTick();
  window.print();
}
onMounted(load);
</script>

<template>
  <EmpresaReportHeader :lines="addressLines" />
  <div class="page-heading report-heading">
    <div>
      <div class="eyebrow">ANÁLISE OPERACIONAL</div>
      <h1>Relatórios gerenciais</h1>
      <p>Indicadores de abastecimentos, manutenção e situação do estoque com base nos registros disponíveis.</p>
    </div>
    <div class="heading-actions">
      <button class="btn btn-secondary" :disabled="loading || !report" @click="exportCsv"><Download :size="16"/> Exportar CSV</button>
      <button class="btn btn-secondary" :disabled="!report" @click="printReport"><Printer :size="16"/> Imprimir</button>
    </div>
  </div>

  <div v-if="error" class="alert alert-error">{{ error }}</div>

  <section class="panel report-filter">
    <div class="panel-header"><div><h2><Filter :size="16"/> Filtros do relatório</h2><p>O período e o veículo filtram abastecimentos e serviços. O estoque é uma posição atual.</p></div></div>
    <form class="report-filter-grid" @submit.prevent="load">
      <label class="form-field"><span>Veículo</span>
        <select v-model="filtros.veiculo"><option value="">Todos os veículos</option><option v-for="vehicle in report?.veiculos || []" :key="vehicle.id" :value="String(vehicle.id)">{{ vehicle.codigo }} · {{ vehicle.nome }}</option></select>
      </label>
      <label class="form-field"><span>Data inicial</span><input v-model="filtros.inicio" type="date"></label>
      <label class="form-field"><span>Data final</span><input v-model="filtros.fim" type="date"></label>
      <div class="filter-actions">
        <button class="btn btn-primary" type="submit" :disabled="loading"><Filter :size="15"/> Aplicar filtros</button>
        <button class="btn btn-secondary" type="button" :disabled="loading" @click="clearFilters"><RotateCcw :size="15"/> Limpar</button>
      </div>
    </form>
  </section>

  <div v-if="loading && !report" class="panel loading-panel">Carregando indicadores...</div>
  <template v-if="report">
    <div id="visao-geral" class="report-stats">
      <article class="report-stat"><div class="report-stat-icon fuel"><Fuel :size="18"/></div><span class="stat-label">Custo com combustível</span><strong>{{ money(report.custo_combustivel) }}</strong><small>{{ integer(totalFuelRecords) }} abastecimento(s)</small></article>
      <article class="report-stat"><div class="report-stat-icon maintenance"><Wrench :size="18"/></div><span class="stat-label">Custo com manutenção</span><strong>{{ money(report.custo_servicos) }}</strong><small>{{ integer(totalServiceRecords) }} serviço(s)</small></article>
      <article class="report-stat"><div class="report-stat-icon total"><BarChart3 :size="18"/></div><span class="stat-label">Custo operacional registrado</span><strong>{{ money(report.custo_operacional) }}</strong><small>Combustível + serviços</small></article>
      <article class="report-stat"><div class="report-stat-icon efficiency"><Gauge :size="18"/></div><span class="stat-label">Consumo médio ponderado</span><strong>{{ report.eficiencia != null ? `${number(report.eficiencia)} km/l` : '—' }}</strong><small>{{ number(report.litros_total) }} litro(s) · {{ integer(report.km_total) }} km</small></article>
    </div>

    <section id="despesas-veiculo" class="panel report-panel">
      <div class="panel-header"><div><h2>Despesas por veículo</h2><p>Combustível e serviços no período selecionado.</p></div></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Veículo</th><th>Abastecimentos</th><th>Litros</th><th>Km</th><th>Km/l</th><th>Combustível</th><th>Serviços</th><th>Manutenção</th><th>Total</th></tr></thead>
        <tbody>
          <tr v-for="vehicle in report.veiculos_resumo" :key="`${vehicle.codigo ?? 'sem-codigo'}-${vehicle.nome}`">
            <td><strong>{{ vehicle.codigo ?? '—' }} · {{ vehicle.nome }}</strong></td>
            <td>{{ integer(vehicle.abastecimentos) }}</td><td>{{ number(vehicle.litros) }}</td><td>{{ integer(vehicle.km) }}</td>
            <td>{{ vehicle.km_litro != null ? number(vehicle.km_litro) : '—' }}</td>
            <td>{{ money(vehicle.custo_combustivel) }}</td><td>{{ integer(vehicle.servicos) }}</td>
            <td>{{ money(vehicle.custo_servicos) }}</td><td><strong>{{ money(vehicle.custo_total) }}</strong></td>
          </tr>
          <tr v-if="!report.veiculos_resumo.length"><td colspan="9" class="empty-table">Não há registros operacionais para os filtros selecionados.</td></tr>
        </tbody>
      </table></div>
    </section>

    <section id="manutencao" class="panel report-panel">
      <div class="panel-header"><div><h2>Composição das despesas de manutenção</h2><p>Valores informados nos registros de serviços.</p></div></div>
      <div class="maintenance-stats">
        <article><span>Mão de obra</span><strong>{{ money(report.manutencao.mao_obra) }}</strong></article>
        <article><span>Peças</span><strong>{{ money(report.manutencao.pecas) }}</strong></article>
        <article><span>Total dos serviços</span><strong>{{ money(report.manutencao.custo) }}</strong></article>
      </div>
    </section>

    <section id="estoque-minimo" class="panel report-panel">
      <div class="panel-header"><div><h2><AlertTriangle :size="17"/> Produtos abaixo do estoque mínimo</h2><p>Posição atual do estoque; não depende do período dos filtros.</p></div><RouterLink class="table-action" to="/operacional/estoque">Abrir estoque</RouterLink></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Código</th><th>Produto</th><th>Saldo</th><th>Mínimo</th></tr></thead>
        <tbody>
          <tr v-for="line in report.estoque_baixo" :key="line.produto.codigo"><td class="code">{{ line.produto.codigo }}</td><td><strong>{{ line.produto.nome }}</strong></td><td>{{ number(line.saldo, 3) }}</td><td>{{ number(line.minimo, 3) }}</td></tr>
          <tr v-if="!report.estoque_baixo.length"><td colspan="4" class="empty-table">Nenhum produto abaixo do mínimo.</td></tr>
        </tbody>
      </table></div>
      <p class="report-note">Produtos exibidos até 100 itens. O valor financeiro operacional considera os campos VALORTOTAL de ABASTECIMENTO e VALOR de SERVICO; não inclui contas a pagar/receber ou viagens, cujos modelos ainda não estão integrados neste relatório.</p>
    </section>
  </template>
</template>

<style scoped>
.report-heading{align-items:flex-start}.heading-actions{display:flex;gap:8px;flex-wrap:wrap}.report-filter{margin-bottom:16px}.report-filter .panel-header h2{display:flex;align-items:center;gap:8px}.report-filter-grid{display:grid;grid-template-columns:1.2fr 1fr 1fr auto;gap:13px;align-items:end}.report-filter-grid .form-field{display:grid;gap:6px}.report-filter-grid .form-field span{font-size:11px;font-weight:600;color:#596a80}.report-filter-grid input,.report-filter-grid select{width:100%;min-height:39px;border:1px solid #dce3ec;border-radius:7px;background:white;padding:9px 10px;color:#26364b;font:12px 'DM Sans',sans-serif}.filter-actions{display:flex;gap:7px}.report-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin:16px 0}.report-stat{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:8px;background:#fff;border:1px solid #e6ebf2;border-radius:12px;padding:17px;min-width:0}.report-stat .stat-label{font-size:11px;color:#718096;font-weight:600}.report-stat>strong{font:800 22px Manrope,sans-serif;color:#1e3554;overflow-wrap:anywhere}.report-stat small{font-size:10px;color:#8a98aa}.report-stat-icon{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;margin-bottom:2px}.report-stat-icon.fuel{background:#fff3df;color:#bb791b}.report-stat-icon.maintenance{background:#eaf2ff;color:#326bb5}.report-stat-icon.total{background:#e9f7f0;color:#238354}.report-stat-icon.efficiency{background:#f1edff;color:#7154b5}.report-panel{margin-bottom:16px}.report-panel .panel-header h2{display:flex;align-items:center;gap:8px}.maintenance-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.maintenance-stats article{background:#f8fafd;border:1px solid #edf1f5;border-radius:9px;padding:15px;display:grid;gap:8px}.maintenance-stats span{font-size:11px;color:#718096;font-weight:600}.maintenance-stats strong{font:700 18px Manrope,sans-serif;color:#243b59}.report-note{margin:14px 0 0;color:#7b899b;font-size:10px;line-height:1.6}.table-action{color:#2866bd;font-size:11px;font-weight:700;text-decoration:none}.table-action:hover{text-decoration:underline}.loading-panel{text-align:center;color:#718096;padding:40px}@media(max-width:1000px){.report-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.report-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.filter-actions{grid-column:1/-1}}@media(max-width:600px){.report-stats{grid-template-columns:1fr 1fr}.report-filter-grid{grid-template-columns:1fr}.filter-actions{grid-column:auto}.maintenance-stats{grid-template-columns:1fr}.heading-actions{width:100%}.heading-actions .btn{flex:1}.report-stat>strong{font-size:18px}}
.report-panel,.report-stats{scroll-margin-top:20px}
@media print{.report-heading .heading-actions,.report-filter{display:none!important}.report-panel,.report-stat{box-shadow:none;break-inside:avoid}.report-panel{border:1px solid #bbb}.content{padding:0!important}.report-stats{grid-template-columns:repeat(4,1fr)}}
</style>
