<script setup>
import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Fuel, RefreshCw, Printer } from 'lucide-vue-next';
import { abastecimentosApi } from '../../services/api.js';
import { useEmpresaReportAddress } from '../../services/empresa-report.js';
import EmpresaReportHeader from '../relatorios/EmpresaReportHeader.vue';

const router = useRouter();
const { addressLines, loadAddress } = useEmpresaReportAddress();
const rows = ref([]);
const veiculos = ref([]);
const q = ref('');
const veiculo = ref('');
const inicio = ref('');
const fim = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const summary = ref({ quantidade: 0, litros: '0.00', custo: '0.00', km: 0 });
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

function money(value) {
  if (value == null || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount) ? currency.format(amount) : '—';
}
function quantity(value) {
  if (value == null || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount) ? number.format(amount) : '—';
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
    const result = await abastecimentosApi.list({ q: q.value, veiculo: veiculo.value, inicio: inicio.value, fim: fim.value });
    rows.value = result.items;
    total.value = result.total;
    summary.value = result.summary;
    veiculos.value = result.veiculos;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function create() { router.push('/operacional/abastecimentos/novo'); }
function edit(id) { router.push(`/operacional/abastecimentos/${id}/editar`); }
async function remove(item) {
  const date = dateBR(item.data);
  if (!window.confirm(`Deseja realmente excluir o abastecimento de ${date}, veículo ${item.nomeveiculo || item.codigoveiculo || 'não identificado'}, no valor de ${money(item.valortotal)}?`)) return;
  error.value = '';
  try { await abastecimentosApi.remove(item.id); await load(); }
  catch (err) { error.value = err.message; }
}
async function printReport() {
  await loadAddress();
  await nextTick();
  window.print();
}
function clearFilters() {
  q.value = ''; veiculo.value = ''; inicio.value = ''; fim.value = '';
  load();
}
onMounted(load);
</script>

<template>
  <EmpresaReportHeader :lines="addressLines" />
  <div class="page-heading">
    <div><div class="eyebrow">CONTROLE DE FROTA</div><h1>Abastecimentos</h1><p>Histórico de quilometragem, consumo e custos por veículo.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo abastecimento</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>

  <div class="fuel-summary">
    <article class="fuel-stat"><span>Registros encontrados</span><strong>{{ Number(summary.quantidade || 0).toLocaleString('pt-BR') }}</strong></article>
    <article class="fuel-stat"><span>Litros no período</span><strong>{{ quantity(summary.litros) }}</strong></article>
    <article class="fuel-stat"><span>Custo total</span><strong>{{ money(summary.custo) }}</strong></article>
    <article class="fuel-stat"><span>Km percorridos</span><strong>{{ Number(summary.km || 0).toLocaleString('pt-BR') }}</strong></article>
  </div>

  <section class="panel">
    <div class="panel-header">
      <div><h2>Histórico de abastecimentos</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar fuel-filters" @submit.prevent="load">
      <label class="fuel-filter"><span>Veículo</span><select v-model="veiculo"><option value="">Todos os veículos</option><option v-for="v in veiculos" :key="v.codigo" :value="String(v.codigo)">{{ v.codigo }} · {{ v.nome || 'Sem nome' }}</option></select></label>
      <label class="fuel-search"><span>Fornecedor, motorista ou veículo</span><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar abastecimentos"/></div></label>
      <label class="fuel-filter"><span>De</span><input v-model="inicio" type="date"/></label>
      <label class="fuel-filter"><span>Até</span><input v-model="fim" type="date"/></label>
      <div class="fuel-actions"><button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button><button v-if="q || veiculo || inicio || fim" class="btn btn-secondary" type="button" @click="clearFilters">Limpar</button><button class="btn btn-secondary" type="button" @click="printReport"><Printer :size="15"/> Imprimir</button></div>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Data</th><th>Veículo</th><th>Motorista</th><th>Fornecedor</th><th>Km inicial</th><th>Km final</th><th>Km percorrido</th><th>Litros</th><th>Valor total</th><th>R$/litro</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="11" class="empty-state">Carregando abastecimentos...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="11" class="empty-state"><Fuel :size="24"/><strong>Nenhum abastecimento encontrado.</strong><span>Altere os filtros ou cadastre um abastecimento.</span></td></tr>
          <tr v-for="item in rows" :key="item.id">
            <td>{{ dateBR(item.data) }}</td>
            <td><strong>{{ item.nomeveiculo || item.codigoveiculo || '—' }}</strong></td>
            <td>{{ item.motorista || '—' }}</td>
            <td>{{ item.fornecedor || '—' }}</td>
            <td>{{ item.kminicial ?? '—' }}</td>
            <td>{{ item.kmfinal ?? '—' }}</td>
            <td>{{ item.kmpercorrido ?? '—' }}</td>
            <td>{{ quantity(item.qtdlitro) }}</td>
            <td>{{ money(item.valortotal) }}</td>
            <td>{{ money(item.valorlitro) }}</td>
            <td class="row-actions"><button class="icon-button" title="Editar abastecimento" @click="edit(item.id)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir abastecimento" @click="remove(item)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.fuel-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:18px}.fuel-stat{background:#fff;border:1px solid #e6ebf2;border-radius:12px;padding:17px 19px;display:grid;gap:8px}.fuel-stat span,.fuel-filter>span,.fuel-search>span{font-size:11px;color:#718096;font-weight:600}.fuel-stat strong{font:800 21px Manrope,sans-serif;color:#1e3554}.fuel-filters{align-items:end;flex-wrap:wrap}.fuel-filter,.fuel-search{display:grid;gap:6px;min-width:140px}.fuel-search{flex:1 1 250px}.fuel-filter select,.fuel-filter input{height:40px;border:1px solid #dce3ec;border-radius:8px;padding:0 10px;background:#fff;color:#26364b;font:12px 'DM Sans',sans-serif}.fuel-actions{display:flex;gap:7px;flex-wrap:wrap}@media(max-width:950px){.fuel-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.fuel-summary{grid-template-columns:1fr 1fr}.fuel-stat{padding:13px}.fuel-stat strong{font-size:17px}.fuel-actions{width:100%}}
@media print{.page-heading button,.fuel-filters,.panel-header button,.row-actions{display:none!important}.panel{box-shadow:none;border:0}.fuel-summary{break-inside:avoid}}
</style>
