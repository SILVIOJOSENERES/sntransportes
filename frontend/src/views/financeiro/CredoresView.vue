<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, RefreshCw, WalletCards, ChevronLeft, ChevronRight, BookOpen } from 'lucide-vue-next';
import { credoresApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const q = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const page = ref(1);
const pageSize = 5;
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

async function load(nextPage = 1) {
  loading.value = true;
  error.value = '';
  try {
    const result = await credoresApi.list(q.value, nextPage);
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function search() { load(1); }
function edit(conta) { router.push(`/cadastros/credores/${conta}/editar`); }
function create() { router.push('/cadastros/credores/novo'); }
function openTitles(conta) { router.push(`/financeiro/credores/${conta}/titulos`); }
async function remove(credor) {
  const ok = window.confirm(`Confirma a exclusão do credor ${credor.conta} — ${credor.descricao}? A exclusão será impedida se houver títulos a pagar vinculados.`);
  if (!ok) return;
  error.value = '';
  try {
    await credoresApi.remove(credor.conta);
    await load(page.value);
    if (!rows.value.length && page.value > totalPages.value) await load(totalPages.value);
  } catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Credores</h1><p>Consulte e mantenha os registros do plano de contas.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo credor</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header"><div><h2>Lista de credores</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo {{ pageSize }} por página</p></div><button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button></div>
    <form class="search-bar" @submit.prevent="search">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar por descrição ou conta..."/></div>
      <button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button>
      <button v-if="q" class="btn btn-secondary" type="button" :disabled="loading" @click="q='';search()">Limpar</button>
    </form>
    <div class="table-container cadastro-list">
      <table class="data-table">
        <thead><tr><th>Conta</th><th>Descrição</th><th>Razão social</th><th>Fone</th><th>Contato</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="6" class="empty-state">Carregando credores...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="6" class="empty-state"><WalletCards :size="24"/><strong>Nenhum credor encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
          <tr v-for="credor in rows" :key="credor.conta">
            <td class="code">{{ credor.conta }}</td><td><strong>{{ credor.descricao || '—' }}</strong></td><td>{{ credor.razaosocial || '—' }}</td>
            <td>{{ credor.fone || '—' }}</td><td>{{ credor.contato || '—' }}</td>
            <td class="row-actions">
              <button type="button" class="icon-button" :disabled="loading" title="Títulos do credor" :aria-label="`Abrir títulos do credor ${credor.conta}`" @click="openTitles(credor.conta)"><BookOpen :size="16"/></button>
              <button type="button" class="icon-button" :disabled="loading" title="Editar credor" :aria-label="`Editar credor ${credor.conta}`" @click="edit(credor.conta)"><Pencil :size="16"/></button>
              <button type="button" class="icon-button danger" :disabled="loading" title="Excluir credor" :aria-label="`Excluir credor ${credor.conta}`" @click="remove(credor)"><Trash2 :size="16"/></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
</template>
