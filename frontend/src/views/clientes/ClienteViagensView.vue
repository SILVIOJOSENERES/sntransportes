<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Route, Trash2 } from 'lucide-vue-next';
import { clientesApi, viagensApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const cliente = ref(null);
const viagens = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));
const loading = ref(false);
const error = ref('');
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatDate(value) {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function formatMoney(value) {
  if (value == null || value === '') return currency.format(0);
  const amount = Number(value);
  return Number.isFinite(amount) ? currency.format(amount) : '—';
}

async function load(nextPage = 1) {
  loading.value = true;
  error.value = '';
  try {
    const codigo = Number(route.params.codigo);
    const [clienteData, result] = await Promise.all([
      clientesApi.get(codigo),
      viagensApi.list({ clienteCodigo: String(codigo), page: nextPage }),
    ]);
    cliente.value = clienteData;
    viagens.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) {
    error.value = err.message || 'Não foi possível carregar as viagens do cliente.';
  } finally {
    loading.value = false;
  }
}

function create() {
  const codigo = String(cliente.value.codigo);
  router.push({ path: '/operacional/viagens/nova', query: { cliente: codigo, listaCliente: codigo } });
}

function edit(viagem) {
  router.push({
    path: `/operacional/viagens/${viagem.codigo_viagem}/editar`,
    query: { listaCliente: String(cliente.value.codigo) },
  });
}

async function remove(viagem) {
  if (!window.confirm(`Deseja excluir a viagem ${viagem.codigo_viagem}, com destino a ${viagem.destino || 'não informado'}?`)) return;
  error.value = '';
  try {
    await viagensApi.remove(viagem.codigo_viagem);
    await load(page.value);
    if (!viagens.value.length && page.value > 1) await load(page.value - 1);
  } catch (err) {
    error.value = err.message || 'Não foi possível excluir a viagem.';
  }
}

onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div>
      <div class="eyebrow">CADASTROS / CLIENTES / VIAGENS</div>
      <h1>Viagens do cliente</h1>
      <p>{{ cliente ? `${cliente.codigo} · ${cliente.nome || 'Cliente sem nome'}` : 'Consulte e mantenha as viagens deste cliente.' }}</p>
    </div>
    <div class="heading-actions">
      <button class="btn btn-secondary" @click="router.push('/cadastros/clientes')"><ArrowLeft :size="16"/> Clientes</button>
      <button class="btn btn-primary" :disabled="!cliente || loading" @click="create"><Plus :size="16"/> Incluir viagem</button>
    </div>
  </div>

  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div>
        <h2>Viagens cadastradas</h2>
        <p>{{ total.toLocaleString('pt-BR') }} viagem(ns) deste cliente · exibindo {{ pageSize }} por página</p>
      </div>
      <button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr><th>Nº</th><th>Saída</th><th>Destino</th><th>Veículo</th><th>Motorista</th><th>Valor</th><th>Restante</th><th class="align-right">Ações</th></tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="8" class="empty-state">Carregando viagens...</td></tr>
          <tr v-else-if="!viagens.length"><td colspan="8" class="empty-state"><Route :size="24"/><strong>Nenhuma viagem cadastrada para este cliente.</strong><span>Use “Incluir viagem” para cadastrar a primeira.</span></td></tr>
          <tr v-for="viagem in viagens" :key="viagem.codigo_viagem">
            <td class="code">{{ viagem.codigo_viagem }}</td>
            <td>{{ formatDate(viagem.data_saida) }}</td>
            <td>{{ viagem.destino || '—' }}</td>
            <td>{{ viagem.veiculo || '—' }}</td>
            <td>{{ viagem.motorista || '—' }}</td>
            <td>{{ formatMoney(viagem.valor) }}</td>
            <td>{{ formatMoney(viagem.valor_restante) }}</td>
            <td class="row-actions">
              <button class="icon-button" :disabled="loading" title="Alterar viagem" :aria-label="`Alterar viagem ${viagem.codigo_viagem}`" @click="edit(viagem)"><Pencil :size="16"/></button>
              <button class="icon-button danger" :disabled="loading" title="Excluir viagem" :aria-label="`Excluir viagem ${viagem.codigo_viagem}`" @click="remove(viagem)"><Trash2 :size="16"/></button>
            </td>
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
.heading-actions {
  display: flex;
  gap: 7px;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 5px;
}

@media (max-width: 620px) {
  .heading-actions {
    flex-wrap: wrap;
  }
}
</style>
