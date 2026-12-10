<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, RefreshCw, Pencil, Trash2, Wallet, Plus, CircleDollarSign } from 'lucide-vue-next';
import { contasPagarApi } from '../../services/api.js';

const router = useRouter();
const route = useRoute();
const rows = ref([]);
const credores = ref([]);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const filters = reactive({ q: '', conta: String(route.query.conta ?? ''), status: '' });
const brl = (value) => Number(value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateBR = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—';

async function load() {
  loading.value = true; error.value = '';
  try {
    const result = await contasPagarApi.list(filters);
    rows.value = result.items;
    credores.value = result.credores;
    total.value = result.total;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function createFor(conta) { router.push(`/financeiro/contas-a-pagar/credor/${conta}/novo`); }
function edit(id) { router.push(`/financeiro/contas-a-pagar/${id}/editar`); }
async function remove(item) {
  if (!window.confirm(`Confirma excluir o título ${item.documento || `#${item.id}`} do credor ${item.descricao || item.conta}?`)) return;
  error.value = '';
  try { await contasPagarApi.remove(item.id); await load(); }
  catch (err) { error.value = err.message; }
}
watch(() => route.query.conta, (conta) => {
  filters.conta = String(conta ?? '');
  load();
});
onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO</div><h1>Contas a pagar</h1><p>Lançamentos de despesas por credor, conforme o módulo original do Django.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/credores')"><Wallet :size="17"/> Gerenciar credores</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Títulos cadastrados</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 500</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="load">
      <select v-model="filters.conta" aria-label="Filtrar por credor"><option value="">Todos os credores</option><option v-for="c in credores" :key="c.conta" :value="String(c.conta)">{{ c.conta }} — {{ c.descricao }}</option></select>
      <div class="search-field"><Search :size="18"/><input v-model="filters.q" type="search" placeholder="Documento, credor ou referência"/></div>
      <select v-model="filters.status" aria-label="Filtrar situação"><option value="">Todas as situações</option><option value="aberto">Em aberto</option><option value="vencido">Vencidos</option><option value="quitado">Quitados</option></select>
      <button class="btn btn-primary" type="submit" :disabled="loading">Filtrar</button>
      <button v-if="filters.q || filters.conta || filters.status" class="btn btn-secondary" type="button" @click="Object.assign(filters,{q:'',conta:'',status:''});load()">Limpar</button>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Credor</th><th>Documento</th><th>Vencimento</th><th>A pagar</th><th>Pagamento</th><th>Valor pago</th><th>Saldo</th><th>Referência</th><th>Situação</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="10" class="empty-state">Carregando títulos...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="10" class="empty-state"><CircleDollarSign :size="24"/><strong>Nenhum título encontrado.</strong><span>Selecione um credor para cadastrar um lançamento.</span></td></tr>
          <tr v-for="item in rows" :key="item.id">
            <td><strong>{{ item.descricao || '—' }}</strong><small class="table-subtext">Conta {{ item.conta ?? '—' }}</small></td>
            <td>{{ item.documento || '—' }}</td><td>{{ dateBR(item.vencimento) }}</td><td>{{ brl(item.valorreal) }}</td><td>{{ dateBR(item.pagamento) }}</td><td>{{ brl(item.valorpago) }}</td><td><strong>{{ brl(item.saldo) }}</strong></td><td>{{ item.referencia || '—' }}</td>
            <td><span class="status-pill" :class="`status-${item.situacao}`">{{ item.situacao === 'quitado' ? 'Quitado' : item.situacao === 'vencido' ? 'Vencido' : 'Em aberto' }}</span></td>
            <td class="row-actions"><button class="icon-button" title="Editar título" @click="edit(item.id)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir título" @click="remove(item)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <section class="panel" style="margin-top:16px">
    <div class="panel-header"><div><h2>Novo lançamento</h2><p>Selecione um credor para criar um título vinculado a ele.</p></div></div>
    <div class="creditor-picker" v-if="credores.length">
      <article v-for="c in credores" :key="c.conta" class="creditor-option"><div><strong>{{ c.descricao }}</strong><small>Conta {{ c.conta }} · {{ c.cidade || 'Cidade não informada' }}</small></div><button class="btn btn-secondary" @click="createFor(c.conta)"><Plus :size="15"/> Novo título</button></article>
    </div>
    <p v-else class="empty-state">Cadastre um credor antes de lançar despesas.</p>
  </section>
</template>
