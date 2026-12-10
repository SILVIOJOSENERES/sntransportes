<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { escolasApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.codigo));
const originalCode = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({
  codigo: '', nome: '', rua: '', bairro: '', cidade: '', uf: 'PE',
  fone1: '', fone2: '', contato: '', cargocontato: '',
});
const states = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const groups = [
  { title: 'Identificação', fields: [
    ['codigo', 'Código', 'number'], ['nome', 'Nome da escola', 'text', 'wide'],
  ]},
  { title: 'Endereço', gridClass: 'school-four-column-grid', fields: [
    ['rua', 'Rua'], ['bairro', 'Bairro'], ['cidade', 'Cidade'], ['uf', 'UF'],
  ]},
  { title: 'Telefones e contato', gridClass: 'school-four-column-grid', fields: [
    ['fone1', 'Telefone 1'], ['fone2', 'Telefone 2'], ['contato', 'Contato'], ['cargocontato', 'Cargo do contato'],
  ]},
];
const maxLengths = { nome: 40, rua: 40, bairro: 20, cidade: 20, fone1: 14, fone2: 14, contato: 14, cargocontato: 20 };

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true;
  error.value = '';
  try {
    const data = await escolasApi.get(originalCode.value);
    for (const key of Object.keys(form)) {
      const value = data[key];
      form[key] = key === 'uf' && !String(value ?? '').trim() ? 'PE' : (value ?? '');
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});

function handleFormKeydown(event) {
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

async function save() {
  error.value = '';
  if (String(form.codigo).trim() === '' || !String(form.nome).trim()) {
    error.value = 'Código e nome da escola são obrigatórios.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, codigo: Number(form.codigo) };
    if (editing.value) await escolasApi.update(originalCode.value, payload);
    else await escolasApi.create(payload);
    router.push('/cadastros/escolas');
  } catch (err) {
    error.value = err.message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / ESCOLAS</div><h1>{{ editing ? `Editar escola · ${originalCode}` : 'Nova escola' }}</h1><p>Preencha os dados da escola.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/escolas')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save" @keydown="handleFormKeydown">
    <section v-for="group in groups" :key="group.title" class="form-section">
      <h2>{{ group.title }}</h2>
      <div class="form-grid" :class="group.gridClass">
        <div v-for="field in group.fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[3] === 'wide' }">
          <label :for="field[0]">{{ field[1] }}<span v-if="['codigo','nome'].includes(field[0])"> *</span></label>
          <select v-if="field[0] === 'uf'" :id="field[0]" v-model="form.uf">
            <option v-for="state in states" :key="state" :value="state">{{ state }}</option>
          </select>
          <input v-else :id="field[0]" v-model="form[field[0]]" :type="field[2] || 'text'" :required="['codigo','nome'].includes(field[0])" :maxlength="maxLengths[field[0]]" :step="field[0] === 'codigo' ? 1 : undefined"/>
        </div>
      </div>
    </section>
    <div class="form-actions">
      <button class="btn btn-secondary" type="button" @click="router.push('/cadastros/escolas')">Cancelar</button>
      <button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar escola' }}</button>
    </div>
  </form>
</template>

<style scoped>
.school-four-column-grid {
  grid-template-columns: 2fr 1fr 1.25fr 0.6fr;
}

@media (max-width: 900px) {
  .school-four-column-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .school-four-column-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
