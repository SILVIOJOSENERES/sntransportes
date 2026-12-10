<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, School, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next';
import { escolasApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const q = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const page = ref(1);
const pageSize = 300;
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

async function load(nextPage = 1) {
  loading.value = true;
  error.value = '';
  try {
    const result = await escolasApi.list(q.value, nextPage);
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}
function search() { load(1); }
function create() { router.push('/cadastros/escolas/nova'); }
function edit(codigo) { router.push(`/cadastros/escolas/${codigo}/editar`); }
async function remove(escola) {
  const confirmed = window.confirm(`Confirma a exclusão da escola ${escola.codigo} — ${escola.nome || ''}? A exclusão será impedida se houver alunos vinculados a esta escola.`);
  if (!confirmed) return;
  error.value = '';
  try {
    await escolasApi.remove(escola.codigo);
    await load(page.value);
  } catch (err) {
    error.value = err.message;
  }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Escolas</h1><p>Gerencie as escolas atendidas pelo transporte.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Nova escola</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Lista de escolas</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300 por página</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="search">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar por nome ou código..."/></div>
      <button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button>
      <button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button>
    </form>
    <div class="table-container cadastro-list">
      <table class="data-table">
        <thead><tr><th>Código</th><th>Nome</th><th>Cidade</th><th>UF</th><th>Telefone 1</th><th>Telefone 2</th><th>Contato</th><th>Cargo</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="9" class="empty-state">Carregando escolas...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="9" class="empty-state"><School :size="24"/><strong>Nenhuma escola encontrada.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
          <tr v-for="escola in rows" :key="escola.codigo">
            <td class="code">{{ escola.codigo }}</td><td><strong>{{ escola.nome || '—' }}</strong></td>
            <td>{{ escola.cidade || '—' }}</td><td>{{ escola.uf || '—' }}</td>
            <td>{{ escola.fone1 || '—' }}</td><td>{{ escola.fone2 || '—' }}</td>
            <td>{{ escola.contato || '—' }}</td><td>{{ escola.cargocontato || '—' }}</td>
            <td class="row-actions"><button class="icon-button" title="Editar escola" @click="edit(escola.codigo)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir escola" @click="remove(escola)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
</template>
