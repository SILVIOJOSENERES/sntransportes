<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Users, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next';
import { motoristasApi } from '../../services/api.js';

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
    const result = await motoristasApi.list(q.value, nextPage);
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function search() { load(1); }
function create() { router.push('/cadastros/motoristas/novo'); }
function edit(id) { router.push(`/cadastros/motoristas/${id}/editar`); }
async function remove(motorista) {
  const confirmed = window.confirm(`Deseja realmente excluir o motorista ${motorista.nome} (ID ${motorista.id})? A exclusão não será permitida se houver viagens ou abastecimentos vinculados ao nome.`);
  if (!confirmed) return;
  error.value = '';
  try {
    await motoristasApi.remove(motorista.id);
    await load(page.value);
  } catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Motoristas</h1><p>Gerencie os dados pessoais, documentos e contatos dos motoristas.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo motorista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header">
      <div><h2>Lista de motoristas</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300 por página</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <form class="search-bar" @submit.prevent="search">
      <div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar por nome, CPF, RG ou cidade..."/></div>
      <button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button>
      <button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button>
    </form>
    <div class="table-container cadastro-list">
      <table class="data-table">
        <thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>Telefone</th><th>Cidade</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="6" class="empty-state">Carregando motoristas...</td></tr>
          <tr v-else-if="!rows.length"><td colspan="6" class="empty-state"><Users :size="24"/><strong>Nenhum motorista encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
          <tr v-for="motorista in rows" :key="motorista.id">
            <td class="code">{{ motorista.id }}</td><td><strong>{{ motorista.nome }}</strong></td>
            <td>{{ motorista.cpf || '—' }}</td><td>{{ motorista.telefone || '—' }}</td><td>{{ motorista.cidade || '—' }}</td>
            <td class="row-actions"><button class="icon-button" title="Editar motorista" @click="edit(motorista.id)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir motorista" @click="remove(motorista)"><Trash2 :size="16"/></button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
  <p class="form-help" style="margin-top:14px">VIAGEM e ABASTECIMENTO permanecem vinculados ao motorista pelo nome, conforme o modelo legado.</p>
</template>
