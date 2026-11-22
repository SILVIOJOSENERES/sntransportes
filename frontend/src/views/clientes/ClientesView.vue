<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Plus, Pencil, Trash2, Users, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next';
import { clientesApi } from '../../services/api.js';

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
    <div class="panel-header"><div><h2>Lista de clientes</h2><p>{{ total.toLocaleString('pt-BR') }} registro(s) encontrado(s) · exibindo até 300 por página</p></div><button class="btn btn-ghost" :disabled="loading" @click="load(page)"><RefreshCw :size="16"/> Atualizar</button></div>
    <form class="search-bar" @submit.prevent="search"><div class="search-field"><Search :size="18"/><input v-model="q" type="search" placeholder="Localizar pelo início do nome ou código..."/></div><button class="btn btn-primary" type="submit" :disabled="loading">Localizar</button><button v-if="q" class="btn btn-secondary" type="button" @click="q='';search()">Limpar</button></form>
    <div class="table-container"><table class="data-table"><thead><tr><th>Código</th><th>Nome / Razão social</th><th>Contato</th><th>Telefone</th><th>Celular</th><th>Cidade / UF</th><th>Aniversário</th><th class="align-right">Ações</th></tr></thead>
      <tbody>
        <tr v-if="loading"><td colspan="8" class="empty-state">Carregando clientes...</td></tr>
        <tr v-else-if="!rows.length"><td colspan="8" class="empty-state"><Users :size="24"/><strong>Nenhum cliente encontrado.</strong><span>Experimente alterar os termos da pesquisa.</span></td></tr>
        <tr v-for="cliente in rows" :key="cliente.codigo"><td class="code">{{ cliente.codigo }}</td><td><strong>{{ cliente.nome || '—' }}</strong></td><td>{{ cliente.contato || '—' }}</td><td>{{ cliente.fone || '—' }}</td><td>{{ cliente.celular || '—' }}</td><td>{{ cliente.cidade || '—' }}<template v-if="cliente.estado">/{{ cliente.estado }}</template></td><td>{{ cliente.diaaniversario && cliente.mesaniversario ? `${String(cliente.diaaniversario).padStart(2,'0')}/${String(cliente.mesaniversario).padStart(2,'0')}` : '—' }}</td><td class="row-actions"><button class="icon-button" title="Editar cliente" @click="edit(cliente.codigo)"><Pencil :size="16"/></button><button class="icon-button danger" title="Excluir cliente" @click="remove(cliente)"><Trash2 :size="16"/></button></td></tr>
      </tbody></table></div>
    <div class="table-footer"><span>Página {{ page }} de {{ totalPages }}</span><div class="pagination"><button class="btn btn-secondary btn-small" :disabled="page<=1 || loading" @click="load(page-1)"><ChevronLeft :size="16"/> Anterior</button><button class="btn btn-secondary btn-small" :disabled="page>=totalPages || loading" @click="load(page+1)">Próxima <ChevronRight :size="16"/></button></div></div>
  </section>
</template>
