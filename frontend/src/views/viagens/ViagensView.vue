<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Pencil, Trash2, Route, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { viagensApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const q = ref('');
const inicio = ref('');
const fim = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const page = ref(1);
const pageSize = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function money(value) {
  if (value == null || value === '') return currency.format(0);
  const amount = Number(value);
  return Number.isFinite(amount) ? currency.format(amount) : '—';
}
function remainingClass(value) {
  const amount = Number(value ?? 0);
  if (amount > 0) return 'remaining-positive';
  if (amount === 0) return 'remaining-zero';
  return '';
}
function dateBR(value) {
  if (!value) return '—';
  const raw = String(value).slice(0, 10);
  const [year, month, day] = raw.split('-');
  return `${day}/${month}/${year}`;
}
async function load(nextPage = 1) {
  loading.value = true;
  error.value = '';
  try {
    const result = await viagensApi.list({ q: q.value, inicio: inicio.value, fim: fim.value, page: nextPage });
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function search() { load(1); }
function edit(codigo) { router.push(`/operacional/viagens/${codigo}/editar`); }
async function remove(viagem) {
  const cliente = viagem.cliente?.nome || 'cliente não identificado';
  if (!window.confirm(`Deseja realmente excluir a viagem ${viagem.codigo_viagem}, do cliente ${cliente}, com destino a ${viagem.destino || 'não informado'}?`)) return;
  error.value = '';
  try {
    await viagensApi.remove(viagem.codigo_viagem);
    await load(page.value);
    if (!rows.value.length && page.value > 1) await load(page.value - 1);
  }
  catch (err) { error.value = err.message; }
}
onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">OPERACIONAL</div><h1>Viagens</h1><p>Cadastro e acompanhamento das viagens contratadas.</p></div>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Viagens cadastradas</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo {{ pageSize }} por página</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar trip-filters" @submit.prevent="search">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Cliente, responsável, origem, destino, motorista ou código"/></div>
      <label class="filter-date"><span>Saída a partir de</span><input v-model="inicio" type="date"/></label>
      <label class="filter-date"><span>Saída até</span><input v-model="fim" type="date"/></label>
      <button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button>
      <button v-if="q || inicio || fim" class="btn btn-secondary" type="button" @click="q='';inicio='';fim='';search()">Limpar</button>
    </form>
    <div class="table-container cadastro-list">
      <table class="data-table">
        <thead><tr><th>Nº</th><th>Cliente</th><th>Saída</th><th>Destino</th><th>Veículo</th><th>Motorista</th><th>Valor</th><th>Restante</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="9" class="empty-state">Carregando viagens...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="9" class="empty-state"><Route :size="24"/><strong>Nenhuma viagem encontrada.</strong><span>Experimente alterar os filtros ou cadastrar uma viagem.</span></td></tr>
          <tr v-for="viagem in rows" :key="viagem.codigo_viagem">
            <td class="code">{{ viagem.codigo_viagem }}</td>
            <td><strong>{{ viagem.cliente?.nome || '—' }}</strong><small v-if="viagem.nome">{{ viagem.nome }}</small></td>
            <td>{{ dateBR(viagem.data_saida) }}</td><td>{{ viagem.destino || '—' }}</td>
            <td>{{ viagem.veiculo || '—' }}</td><td>{{ viagem.motorista || '—' }}</td>
            <td>{{ money(viagem.valor) }}</td><td :class="remainingClass(viagem.valor_restante)">{{ money(viagem.valor_restante) }}</td>
            <td class="row-actions"><button class="icon-button" title="Editar viagem" @click="edit(viagem.codigo_viagem)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir viagem" @click="remove(viagem)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="table-footer">
      <span>Página {{ page }} de {{ totalPages }}</span>
      <div class="pagination">
        <button class="btn btn-secondary btn-small" :disabled="page <= 1 || loading" @click="load(page - 1)"><ChevronLeft :size="16"/> Anterior</button>
        <button class="btn btn-secondary btn-small" :disabled="page >= totalPages || loading" @click="load(page + 1)">Próxima <ChevronRight :size="16"/></button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.remaining-positive {
  color: #b42318;
  font-weight: 700;
}

.remaining-zero {
  color: #167a3f;
  font-weight: 700;
}
</style>
