<script setup>
import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Wrench, RefreshCw, Printer } from 'lucide-vue-next';
import { servicosApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from '../relatorios/EmpresaReportHeader.vue';

const router = useRouter();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const rows = ref([]);
const veiculos = ref([]);
const q = ref('');
const veiculo = ref('');
const situacao = ref('');
const inicio = ref('');
const fim = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const summary = ref({ quantidade: 0, mao_obra: '0.00', pecas: '0.00', total: '0.00' });
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function money(value) {
  if (value == null || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount) ? currency.format(amount) : '—';
}
function dateBR(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const result = await servicosApi.list({ q: q.value, veiculo: veiculo.value, situacao: situacao.value, inicio: inicio.value, fim: fim.value });
    rows.value = result.items;
    total.value = result.total;
    summary.value = result.summary;
    veiculos.value = result.veiculos;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function create() { router.push('/operacional/servicos/novo'); }
function edit(id) { router.push(`/operacional/servicos/${id}/editar`); }
async function remove(item) {
  if (!window.confirm(`Deseja realmente excluir o serviço do veículo ${item.nomeveiculo || item.codigoveiculo || 'não identificado'}, realizado em ${dateBR(item.datadoservico)}?`)) return;
  error.value = '';
  try { await servicosApi.remove(item.id); await load(); }
  catch (err) { error.value = err.message; }
}
async function printReport() {
  await loadAddress();
  await nextTick();
  window.print();
}
function clearFilters() {
  q.value = ''; veiculo.value = ''; situacao.value = ''; inicio.value = ''; fim.value = '';
  load();
}
onMounted(load);
</script>

<template>
  <EmpresaReportHeader :lines="addressLines" />
  <div class="page-heading">
    <div><div class="eyebrow">MANUTENÇÃO DA FROTA</div><h1>Serviços</h1><p>Histórico de manutenções, custos e agendamentos por veículo.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo serviço</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>

  <div class="service-summary">
    <article class="service-stat"><span>Registros encontrados</span><strong>{{ Number(summary.quantidade || 0).toLocaleString('pt-BR') }}</strong></article>
    <article class="service-stat"><span>Mão de obra</span><strong>{{ money(summary.mao_obra) }}</strong></article>
    <article class="service-stat"><span>Valor das peças</span><strong>{{ money(summary.pecas) }}</strong></article>
    <article class="service-stat"><span>Valor total</span><strong>{{ money(summary.total) }}</strong></article>
  </div>

  <section class="panel">
    <div class="panel-header">
      <div><h2>Histórico de serviços</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar service-filters" @submit.prevent="load">
      <label class="service-filter"><span>Veículo</span><select v-model="veiculo"><option value="">Todos</option><option v-for="v in veiculos" :key="v.codigo" :value="String(v.codigo)">{{ v.codigo }} · {{ v.nome || 'Sem nome' }}</option></select></label>
      <label class="service-filter"><span>Situação</span><select v-model="situacao"><option value="">Todas</option><option value="N">Pendentes</option><option value="S">Concluídos</option></select></label>
      <label class="service-search"><span>Pesquisar</span><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Oficina, fornecedor, mecânico ou peça"/></div></label>
      <label class="service-filter"><span>De</span><input v-model="inicio" type="date"/></label>
      <label class="service-filter"><span>Até</span><input v-model="fim" type="date"/></label>
      <div class="service-actions"><button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button><button v-if="q || veiculo || situacao || inicio || fim" class="btn btn-secondary" type="button" @click="clearFilters">Limpar</button><button class="btn btn-secondary" type="button" @click="printReport"><Printer :size="15"/> Imprimir</button></div>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Data</th><th>Veículo</th><th>Serviço / local</th><th>Fornecedor</th><th>Mecânicos</th><th>Próximo serviço</th><th>Km próximo</th><th>Mão de obra</th><th>Peças</th><th>Total</th><th>Situação</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="12" class="empty-state">Carregando serviços...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="12" class="empty-state"><Wrench :size="24"/><strong>Nenhum serviço encontrado.</strong><span>Altere os filtros ou cadastre um serviço.</span></td></tr>
          <tr v-for="item in rows" :key="item.id">
            <td>{{ dateBR(item.datadoservico) }}</td>
            <td><strong>{{ item.nomeveiculo || item.codigoveiculo || '—' }}</strong></td>
            <td>{{ item.localdoservico || '—' }}</td>
            <td>{{ item.fornecedor || '—' }}</td>
            <td>{{ item.mecanicos || '—' }}</td>
            <td>{{ dateBR(item.proximoservico) }}</td>
            <td>{{ item.kmproximoservico ?? '—' }}</td>
            <td>{{ money(item.maodeobra) }}</td>
            <td>{{ money(item.valorpecas) }}</td>
            <td>{{ money(item.valor) }}</td>
            <td><span :class="['status', item.concluido === 'S' ? 'status-active' : 'status-inactive']">{{ item.concluido === 'S' ? 'Concluído' : 'Pendente' }}</span></td>
            <td class="row-actions"><button class="icon-button" title="Editar serviço" @click="edit(item.id)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir serviço" @click="remove(item)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.service-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:18px}.service-stat{background:#fff;border:1px solid #e6ebf2;border-radius:12px;padding:17px 19px;display:grid;gap:8px}.service-stat span,.service-filter>span,.service-search>span{font-size:11px;color:#718096;font-weight:600}.service-stat strong{font:800 20px Manrope,sans-serif;color:#1e3554}.service-filters{align-items:end;flex-wrap:wrap}.service-filter,.service-search{display:grid;gap:6px;min-width:135px}.service-search{flex:1 1 240px}.service-filter select,.service-filter input{height:40px;border:1px solid #dce3ec;border-radius:8px;padding:0 10px;background:#fff;color:#26364b;font:12px 'DM Sans',sans-serif}.service-actions{display:flex;gap:7px;flex-wrap:wrap}@media(max-width:1000px){.service-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.service-summary{grid-template-columns:1fr 1fr}.service-stat{padding:13px}.service-stat strong{font-size:16px}.service-actions{width:100%}}@media print{.page-heading button,.service-filters,.panel-header button,.row-actions{display:none!important}.panel{box-shadow:none;border:0}.service-summary{break-inside:avoid}}
</style>
