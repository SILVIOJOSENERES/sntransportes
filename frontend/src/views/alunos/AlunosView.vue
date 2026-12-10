<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Users, ChevronLeft, ChevronRight, RefreshCw, FileText, ReceiptText } from 'lucide-vue-next';
import { alunosApi } from '../../services/api.js';

const router = useRouter();
const rows = ref([]);
const q = ref('');
const loading = ref(false);
const error = ref('');
const total = ref(0);
const page = ref(1);
const pageSize = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

async function load(nextPage = 1) {
  loading.value = true; error.value = '';
  try {
    const result = await alunosApi.list(q.value, nextPage);
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function search() { load(1); }
function edit(codigo) { router.push(`/cadastros/alunos/${codigo}/editar`); }
function create() { router.push('/cadastros/alunos/novo'); }
function emitContract(codigo) { router.push(`/cadastros/alunos/${codigo}/contrato`); }
function studentTitles(codigo) { router.push({ path: '/financeiro/boletos-alunos', query: { aluno: codigo } }); }
async function remove(aluno) {
  const confirmed = window.confirm(`Confirma a exclusão do aluno ${aluno.codigo} — ${aluno.nome || ''}? Esta operação remove o registro da tabela ALUNO.`);
  if (!confirmed) return;
  error.value = '';
  try { await alunosApi.remove(aluno.codigo); await load(page.value); }
  catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Alunos</h1><p>Consulte e mantenha os registros de alunos.</p></div>
    <div class="heading-actions"><button class="btn btn-secondary" @click="router.push('/financeiro/boletos-alunos')"><ReceiptText :size="17"/> Boletos dos alunos</button><button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo aluno</button></div>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header"><div><h2>Lista de alunos</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo {{ pageSize }} por página</p></div><button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button></div>
    <form class="search-bar" @submit.prevent="search"><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Pesquisar por nome ou código..."/></div><button class="btn btn-primary" type="submit" :disabled="loading">Pesquisar</button><button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button></form>
    <div class="table-container cadastro-list"><table class="data-table"><thead><tr><th>Código</th><th>Nome</th><th>Telefone</th><th>Cidade</th><th>Veículo</th><th>Situação</th><th class="align-right">Ações</th></tr></thead>
      <tbody>
        <tr v-if="loading"><td colspan="7" class="empty-state">Carregando alunos...</td></tr>
        <tr v-else-if="!rows.length"><td colspan="7" class="empty-state"><Users :size="24"/><strong>Nenhum aluno encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
        <tr v-for="aluno in rows" :key="aluno.codigo"><td class="code">{{ aluno.codigo }}</td><td><strong>{{ aluno.nome || '—' }}</strong></td><td>{{ aluno.fone1 || aluno.celular || '—' }}</td><td>{{ aluno.cidade || '—' }}</td><td>{{ aluno.veiculonome || '—' }}</td><td><span v-if="aluno.situacao==='ATIVO'" class="status status-active">Ativo</span><span v-else-if="aluno.situacao==='INATIVO'" class="status status-inactive">Inativo</span><span v-else class="status">{{ aluno.situacao || '—' }}</span></td><td class="row-actions"><button class="icon-button" title="Boletos do aluno" aria-label="Boletos do aluno" @click="studentTitles(aluno.codigo)"><ReceiptText :size="16"/></button><button class="icon-button" title="Emitir contrato" aria-label="Emitir contrato" @click="emitContract(aluno.codigo)"><FileText :size="16"/></button><button class="icon-button" title="Editar aluno" @click="edit(aluno.codigo)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir aluno" @click="remove(aluno)"><Trash2 :size="16"/></button></td></tr>
      </tbody></table></div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
</template>
