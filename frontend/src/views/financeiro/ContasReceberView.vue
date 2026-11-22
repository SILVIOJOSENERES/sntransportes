<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, RefreshCw, Pencil, Trash2, Plus, WalletCards, CircleDollarSign } from 'lucide-vue-next';
import { contasReceberApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const filters = reactive({ q: '', tipo: '', status: '' });
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const result = await contasReceberApi.list(filters);
    rows.value = result.items;
    total.value = result.total;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function edit(id) { router.push(`/financeiro/contas-a-receber/${id}/editar`); }
async function remove(item) {
  if (!window.confirm(`Confirma excluir o título #${item.id}, de ${item.nome || 'pagador não identificado'}, no valor de ${brl(item.valor_real)}?`)) return;
  error.value = '';
  try { await contasReceberApi.remove(item.id); await load(); }
  catch (err) { error.value = err.message; }
}
function clearFilters() { Object.assign(filters, { q: '', tipo: '', status: '' }); load(); }
onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO</div><h1>Contas a receber</h1><p>Controle de títulos de alunos e clientes, incluindo cobranças vinculadas às viagens.</p></div>
    <button class="btn btn-primary" @click="router.push('/financeiro/contas-a-receber/novo')"><Plus :size="17"/> Novo título</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Títulos cadastrados</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 500</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="load">
      <div class="search-field"><Search :size="18"/><input v-model="filters.q" type="search" placeholder="Nome, documento, código ou viagem"/></div>
      <select v-model="filters.tipo" aria-label="Filtrar tipo">
        <option value="">Todos os tipos</option><option value="A">Aluno</option><option value="C">Cliente / viagem</option>
      </select>
      <select v-model="filters.status" aria-label="Filtrar situação">
        <option value="">Todos os status</option><option value="aberto">Em aberto</option><option value="vencido">Vencidos</option><option value="quitado">Quitados</option>
      </select>
      <button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button>
      <button v-if="filters.q || filters.tipo || filters.status" class="btn btn-secondary" type="button" @click="clearFilters">Limpar</button>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>ID</th><th>Tipo</th><th>Pagador</th><th>Vencimento</th><th>Pagamento</th><th>Valor</th><th>Recebido</th><th>Saldo</th><th>Situação</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="10" class="empty-state">Carregando títulos...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="10" class="empty-state"><CircleDollarSign :size="24"/><strong>Nenhum título encontrado.</strong><span>Cadastre um título para iniciar o controle de recebimentos.</span></td></tr>
          <tr v-for="item in rows" :key="item.id">
            <td class="code-cell">{{ item.id }}</td>
            <td>{{ item.tipo === 'A' ? 'Aluno' : 'Cliente / viagem' }}<small v-if="item.codigo_viagem" class="table-subtext">Viagem {{ item.codigo_viagem }}</small></td>
            <td><strong>{{ item.nome || '—' }}</strong><small class="table-subtext">Código {{ item.aluno }} · {{ item.doc || 'sem documento' }}</small></td>
            <td>{{ dateBR(item.vencimento) }}</td><td>{{ dateBR(item.pagamento) }}</td>
            <td>{{ brl(item.valor_real) }}</td><td>{{ brl(item.valor_pago) }}</td><td><strong>{{ brl(item.saldo) }}</strong></td>
            <td><span class="status-pill" :class="`status-${item.situacao}`">{{ item.situacao === 'quitado' ? 'Quitado' : item.situacao === 'vencido' ? 'Vencido' : 'Em aberto' }}</span></td>
            <td class="row-actions"><button class="icon-button" title="Editar título" @click="edit(item.id)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir título" @click="remove(item)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
