<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Building2, Save, RefreshCw, AlertTriangle, MapPin } from 'lucide-vue-next';
import { empresaApi } from '../../services/api.js';

const loading = ref(false);
const saving = ref(false);
const error = ref('');
const success = ref('');
const total = ref(0);
const multiplosRegistros = ref(false);
const form = reactive({
  nome: '', endereco1: '', endereco2: '', endereco3: '', endereco4: '',
  bairro: '', cidade: '', estado: '', cep: '', cnpj: '', inscricao: '',
});
const sections = [
  { title: 'Identificação da empresa', icon: Building2, gridClass: 'company-identity-grid', fields: [
    ['nome', 'Nome da empresa'], ['cnpj', 'CNPJ'], ['inscricao', 'Inscrição'],
  ]},
  { title: 'Endereços', icon: MapPin, fields: [
    ['endereco1', 'Endereço 1'], ['endereco2', 'Endereço 2'],
    ['endereco3', 'Endereço 3'], ['endereco4', 'Endereço 4'],
  ]},
];

async function load() {
  loading.value = true;
  error.value = '';
  success.value = '';
  try {
    const result = await empresaApi.get();
    total.value = result.total ?? 0;
    multiplosRegistros.value = Boolean(result.multiplosRegistros);
    for (const key of Object.keys(form)) form[key] = result.item?.[key] ?? '';
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function save() {
  error.value = '';
  success.value = '';
  if (!String(form.nome).trim()) {
    error.value = 'O nome da empresa é obrigatório.';
    return;
  }
  saving.value = true;
  try {
    const result = await empresaApi.save({ ...form });
    total.value = result.total ?? total.value;
    multiplosRegistros.value = Boolean(result.multiplosRegistros);
    for (const key of Object.keys(form)) form[key] = result.item?.[key] ?? form[key];
    success.value = 'Dados da empresa gravados com sucesso.';
  } catch (err) {
    error.value = err.message;
  } finally {
    saving.value = false;
  }
}

function navigateFields(event) {
  if (event.key !== 'Enter' && event.key !== 'Escape') return;
  const fields = [...event.currentTarget.querySelectorAll(
    'input:not([type="hidden"]):not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])',
  )].filter((field) => field.getClientRects().length > 0);
  const currentIndex = fields.indexOf(event.target);
  if (currentIndex < 0) return;

  event.preventDefault();
  const nextIndex = event.key === 'Enter' ? currentIndex + 1 : currentIndex - 1;
  fields[nextIndex]?.focus();
}

onMounted(load);
</script>

<template>
  <div class="page-heading">
    <div>
      <div class="eyebrow">SISTEMA / CONFIGURAÇÕES</div>
      <h1>Cadastro da empresa</h1>
      <p>Identificação e endereço utilizados nos documentos do sistema.</p>
    </div>
    <button class="btn btn-secondary" :disabled="loading" @click="load"><RefreshCw :size="16"/> Atualizar</button>
  </div>

  <div v-if="error" class="alert alert-error" role="alert">{{ error }}</div>
  <div v-if="success" class="alert alert-success" role="status">{{ success }}</div>
  <div v-if="multiplosRegistros" class="alert alert-warning" role="alert">
    <AlertTriangle :size="18"/> A tabela EMPRESA possui {{ total }} registros. O Django e esta interface editam somente o primeiro registro, conforme a implementação original. Os demais não serão alterados.
  </div>

  <div v-if="loading" class="panel loading-panel">Carregando dados da empresa...</div>
  <form v-else class="panel student-form" @submit.prevent="save" @keydown="navigateFields">
    <section v-for="section in sections" :key="section.title" class="form-section">
      <h2><component :is="section.icon" :size="18"/> {{ section.title }}</h2>
      <div class="form-grid" :class="section.gridClass">
        <div v-for="field in section.fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[0].startsWith('endereco') }">
          <label :for="field[0]">{{ field[1] }}<span v-if="field[0] === 'nome'"> *</span></label>
          <input :id="field[0]" v-model="form[field[0]]" type="text" maxlength="40" :required="field[0] === 'nome'" autocomplete="off"/>
        </div>
      </div>
    </section>
    <p class="form-help" style="padding: 0 22px">Somente o Nome é obrigatório. Todos os campos possuem limite de 40 caracteres, conforme o EmpresaForm do Django.</p>
    <div class="form-actions">
      <button class="btn btn-secondary" type="button" @click="load" :disabled="saving">Descartar alterações</button>
      <button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar dados da empresa' }}</button>
    </div>
  </form>
</template>

<style scoped>
.company-identity-grid {
  grid-template-columns: 2fr 1fr 1fr;
}

@media (max-width: 900px) {
  .company-identity-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .company-identity-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
