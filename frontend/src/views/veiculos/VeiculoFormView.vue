<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { veiculosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.codigo !== undefined);
const originalCodigo = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({ codigo: '', nome: '' });

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true;
  try {
    const data = await veiculosApi.get(originalCodigo.value);
    form.codigo = data.codigo;
    form.nome = data.nome ?? '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (String(form.codigo).trim() === '') { error.value = 'O código do veículo é obrigatório.'; return; }
  if (!String(form.nome).trim()) { error.value = 'O nome do veículo é obrigatório.'; return; }
  saving.value = true;
  try {
    const payload = { codigo: Number(form.codigo), nome: form.nome.trim() };
    if (editing.value) await veiculosApi.update(originalCodigo.value, payload);
    else await veiculosApi.create(payload);
    router.push('/cadastros/veiculos');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / VEÍCULOS</div><h1>{{ editing ? `Editar veículo · ${originalCodigo}` : 'Novo veículo' }}</h1><p>Informe o código e o nome do veículo.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/veiculos')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2>Dados do veículo</h2>
      <div class="form-grid">
        <div class="form-field"><label for="codigo">Código *</label><input id="codigo" v-model="form.codigo" type="number" step="1" required/></div>
        <div class="form-field"><label for="nome">Nome do veículo *</label><input id="nome" v-model="form.nome" type="text" maxlength="20" required/></div>
      </div>
      <p class="form-help">O nome aceita até 20 caracteres. O código deve ser único.</p>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/veiculos')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar veículo' }}</button></div>
  </form>
</template>
