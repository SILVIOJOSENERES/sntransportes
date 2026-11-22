<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { produtosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.codigo !== undefined);
const codigoOriginal = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({ codigo: '', nome: '', referencia: '', fornecedor: '', valor: '', obs: '', marca: '', tipo: ['P', 'S'].includes(String(route.query.tipo || 'P').toUpperCase()) ? String(route.query.tipo || 'P').toUpperCase() : 'P' });

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true;
  try {
    const data = await produtosApi.get(codigoOriginal.value);
    for (const field of Object.keys(form)) form[field] = data[field] ?? '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (String(form.codigo).trim() === '') { error.value = 'O código é obrigatório.'; return; }
  if (!String(form.nome).trim()) { error.value = 'O nome é obrigatório.'; return; }
  if (!['P', 'S'].includes(form.tipo)) { error.value = 'Selecione a categoria do cadastro.'; return; }
  saving.value = true;
  try {
    const payload = { ...form, codigo: Number(form.codigo), nome: form.nome.trim().toUpperCase() };
    if (editing.value) await produtosApi.update(codigoOriginal.value, payload);
    else await produtosApi.create(payload);
    router.push({ path: '/cadastros/produtos', query: { tipo: form.tipo } });
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / PRODUTOS E SERVIÇOS</div><h1>{{ editing ? `Editar cadastro · ${codigoOriginal}` : 'Novo cadastro' }}</h1><p>Cadastro baseado nos campos definidos no formulário original do Django.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/produtos')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2>Identificação</h2>
      <div class="form-grid">
        <div class="form-field"><label for="codigo">Código *</label><input id="codigo" v-model="form.codigo" type="number" step="1" required :disabled="editing"/></div>
        <div class="form-field"><label for="nome">Nome *</label><input id="nome" v-model="form.nome" type="text" maxlength="40" required autocomplete="off"/></div>
        <div class="form-field"><label for="referencia">Referência</label><input id="referencia" v-model="form.referencia" type="text" maxlength="20"/></div>
        <div class="form-field"><label for="marca">Marca</label><input id="marca" v-model="form.marca" type="text" maxlength="20"/></div>
        <div class="form-field"><label for="fornecedor">Fornecedor / Oficina</label><input id="fornecedor" v-model="form.fornecedor" type="text" maxlength="40"/></div>
        <div class="form-field"><label for="valor">Valor (R$)</label><input id="valor" v-model="form.valor" type="number" step="0.01" min="0" inputmode="decimal"/></div>
        <div class="form-field"><label for="tipo">Categoria *</label><select id="tipo" v-model="form.tipo" required><option value="P">Produto</option><option value="S">Serviço / Oficina</option></select></div>
        <div class="form-field form-field-wide"><label for="obs">Observações</label><textarea id="obs" v-model="form.obs" rows="4" maxlength="500"></textarea><small class="form-help">Até 500 caracteres.</small></div>
      </div>
      <p class="form-help">O nome é salvo em letras maiúsculas. Código, nome e categoria são obrigatórios. O código deve ser único.</p>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/produtos')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar cadastro' }}</button></div>
  </form>
</template>
