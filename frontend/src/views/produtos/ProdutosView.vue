<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Package, RefreshCw } from 'lucide-vue-next';
import { produtosApi } from '../../services/api.js';

const router = useRouter();
const route = useRoute();
const rows = ref([]);
const q = ref('');
const tipo = ref(['P', 'S', 'TODOS'].includes(String(route.query.tipo || 'P').toUpperCase()) ? String(route.query.tipo || 'P').toUpperCase() : 'P');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const headings = computed(() => ({ P: 'Produtos', S: 'Serviços / Oficinas', TODOS: 'Todos os cadastros' }[tipo.value]));
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function money(value) {
  if (value == null || value === '') return currency.format(0);
  const number = Number(value);
  return Number.isFinite(number) ? currency.format(number) : '—';
}
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const result = await produtosApi.list(q.value, tipo.value);
    rows.value = result.items;
    total.value = result.total;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function setType(value) {
  tipo.value = value;
  router.replace({ path: '/cadastros/produtos', query: { tipo: value } });
  load();
}
function search() { load(); }
function create() { router.push({ path: '/cadastros/produtos/novo', query: { tipo: tipo.value === 'TODOS' ? 'P' : tipo.value } }); }
function edit(codigo) { router.push(`/cadastros/produtos/${codigo}/editar`); }
async function remove(produto) {
  const category = produto.tipo === 'S' ? 'serviço/oficina' : 'produto';
  if (!window.confirm(`Deseja realmente excluir ${category} ${produto.nome} (código ${produto.codigo})? A exclusão será bloqueada se houver serviços vinculados.`)) return;
  error.value = '';
  try { await produtosApi.remove(produto.codigo); await load(); }
  catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Produtos e serviços</h1><p>Catálogo de peças, produtos e serviços/oficinas, conforme a classificação do sistema original.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo cadastro</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="filter-tabs" role="tablist" aria-label="Categoria do catálogo">
      <button class="btn" :class="tipo==='P' ? 'btn-primary' : 'btn-secondary'" @click="setType('P')">Produtos</button>
      <button class="btn" :class="tipo==='S' ? 'btn-primary' : 'btn-secondary'" @click="setType('S')">Serviços / Oficinas</button>
      <button class="btn" :class="tipo==='TODOS' ? 'btn-primary' : 'btn-secondary'" @click="setType('TODOS')">Todos</button>
    </div>
    <div class="panel-header">
      <div><h2>{{ headings }}</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="search">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Nome, referência, fornecedor, marca ou observações..."/></div>
      <button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button>
      <button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button>
    </form>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Código</th><th>Nome</th><th>Referência</th><th>Marca</th><th>Fornecedor / Oficina</th><th>Valor</th><th>Tipo</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="8" class="empty-state">Carregando cadastros...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="8" class="empty-state"><Package :size="24"/><strong>Nenhum cadastro encontrado.</strong><span>Experimente alterar os filtros ou termos da pesquisa.</span></td></tr>
          <tr v-for="produto in rows" :key="produto.codigo">
            <td class="code">{{ produto.codigo }}</td>
            <td><strong>{{ produto.nome || '—' }}</strong></td>
            <td>{{ produto.referencia || '—' }}</td>
            <td>{{ produto.marca || '—' }}</td>
            <td>{{ produto.fornecedor || '—' }}</td>
            <td>{{ money(produto.valor) }}</td>
            <td><span class="status-pill" :class="produto.tipo === 'S' ? 'status-warning' : 'status-neutral'">{{ produto.tipo === 'S' ? 'Serviço' : 'Produto' }}</span></td>
            <td class="row-actions"><button class="icon-button" title="Editar cadastro" @click="edit(produto.codigo)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir cadastro" @click="remove(produto)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <p class="form-help" style="margin-top:14px">A tabela PRODUTO original não possui campo de quantidade em estoque, saldo, entrada ou saída. Esta tela reproduz o cadastro e a separação por TIPO ('P' e 'S'); não realiza controle quantitativo de estoque.</p>
</template>
