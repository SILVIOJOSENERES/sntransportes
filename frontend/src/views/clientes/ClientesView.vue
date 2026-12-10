<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Users, ChevronLeft, ChevronRight, RefreshCw, Route, Pencil, Trash2 } from 'lucide-vue-next';
import { clientesApi } from '../../services/api.js';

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
    const result = await clientesApi.list(q.value, nextPage);
    rows.value = result.items;
    total.value = result.total;
    page.value = result.page;
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
function search() { load(1); }
function edit(codigo) { router.push(`/cadastros/clientes/${codigo}/editar`); }
function create() { router.push('/cadastros/clientes/novo'); }
function createTrip(cliente) {
  router.push({ name: 'cliente-viagens', params: { codigo: String(cliente.codigo) } });
}
function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('pt-BR');
}
async function remove(cliente) {
  const confirmed = window.confirm(`Confirma a exclusão do cliente ${cliente.codigo} — ${cliente.nome || ''}? Verifique antes se existem viagens ou títulos financeiros associados. Esta operação remove o registro da tabela CLIENTE.`);
  if (!confirmed) return;
  error.value = '';
  try { await clientesApi.remove(cliente.codigo); await load(page.value); }
  catch (err) { error.value = err.message; }
}
onMounted(() => load());
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Clientes</h1><p>Consulte e mantenha os registros de clientes.</p></div>
    <button class="btn btn-primary" @click="create"><Plus :size="18"/> Novo cliente</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <section class="panel">
    <div class="panel-header"><div><h2>Lista de clientes</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo {{ pageSize }} por página</p></div><button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button></div>
    <form class="search-bar" @submit.prevent="search"><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Localizar por nome, CPF/CNPJ ou contato..."/></div><button class="btn btn-primary" type="submit" :disabled="loading">Localizar</button><button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button></form>
    <div class="table-container cadastro-list"><table class="data-table"><thead><tr><th>Código</th><th>Nome / Razão social</th><th>Tipo</th><th>CPF/CNPJ</th><th>Contato</th><th>Fone 1</th><th>Celular</th><th>Cidade / UF</th><th>Cadastro</th><th class="align-right">Ações</th></tr></thead>
      <tbody>
        <tr v-if="loading"><td colspan="10" class="empty-state">Carregando clientes...</td></tr>
        <tr v-else-if="!rows.length"><td colspan="10" class="empty-state"><Users :size="24"/><strong>Nenhum cliente encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
        <tr v-for="cliente in rows" :key="cliente.codigo"><td class="code">{{ cliente.codigo }}</td><td><strong>{{ cliente.nome || '—' }}</strong></td><td>{{ cliente.tipo || '—' }}</td><td>{{ cliente.cpf_cnpj || '—' }}</td><td>{{ cliente.contato || '—' }}</td><td>{{ cliente.fone || '—' }}</td><td>{{ cliente.celular || '—' }}</td><td>{{ cliente.cidade || '—' }}<template v-if="cliente.estado">/{{ cliente.estado }}</template></td><td>{{ formatDate(cliente.cadastro) }}</td><td class="row-actions"><button type="button" class="icon-button" :disabled="loading" title="Nova viagem" :aria-label="`Nova viagem para ${cliente.nome || `cliente ${cliente.codigo}`}`" @click="createTrip(cliente)"><Route :size="16"/></button><button type="button" class="icon-button" :disabled="loading" title="Alterar cliente" :aria-label="`Alterar cliente ${cliente.nome || cliente.codigo}`" @click="edit(cliente.codigo)"><Pencil :size="16"/></button><button type="button" class="icon-button danger" :disabled="loading" title="Excluir cliente" :aria-label="`Excluir cliente ${cliente.nome || cliente.codigo}`" @click="remove(cliente)"><Trash2 :size="16"/></button></td></tr>
      </tbody></table></div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
</template>

<style scoped>
.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 5px;
}

</style>
