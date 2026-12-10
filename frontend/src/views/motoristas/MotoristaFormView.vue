<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { motoristasApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.id));
const originalId = computed(() => route.params.id ? Number(route.params.id) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const form = reactive({
  nome: '', rua: '', bairro: '', cidade: '', estado: 'PE', cep: '', referencia: '',
  cpf: '', rg: '', telefone: '', cnh: '', fones: '', observacao: '',
});
const states = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const rows = [
  { class: 'motorist-identity', fields: [['codigo', 'Código'], ['nome', 'Nome', 40]] },
  { class: 'motorist-address', fields: [
    ['rua', 'Rua', 100], ['bairro', 'Bairro', 20], ['cidade', 'Cidade', 60],
    ['estado', 'Estado', 2], ['cep', 'CEP', 10],
  ] },
  { class: 'motorist-reference-row', fields: [['referencia', 'Referência', 100]] },
  { class: 'motorist-documents', fields: [
    ['cpf', 'CPF', 14], ['rg', 'RG', 20], ['telefone', 'Fone', 20], ['cnh', 'CNH', 20],
  ] },
];

function navigateFields(event) {
  const formElement = event.currentTarget;
  const fieldsInForm = [...formElement.querySelectorAll(
    'input:not([type="hidden"]):not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])',
  )].filter((field) => field.getClientRects().length > 0);
  const currentIndex = fieldsInForm.indexOf(event.target);
  if (currentIndex < 0) return;

  if (event.key === 'Enter' && !(event.target instanceof HTMLTextAreaElement)) {
    event.preventDefault();
    fieldsInForm[currentIndex + 1]?.focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    fieldsInForm[currentIndex - 1]?.focus();
  }
}

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true;
  try {
    const data = await motoristasApi.get(originalId.value);
    for (const key of Object.keys(form)) {
      const value = data[key];
      form[key] = key === 'estado' && !String(value ?? '').trim() ? 'PE' : (value ?? '');
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!String(form.nome).trim()) {
    error.value = 'O nome do motorista é obrigatório.';
    return;
  }
  saving.value = true;
  try {
    const payload = { ...form, nome: form.nome.trim().toUpperCase(), cpf: form.cpf.trim() };
    if (editing.value) await motoristasApi.update(originalId.value, payload);
    else await motoristasApi.create(payload);
    router.push('/cadastros/motoristas');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / MOTORISTAS</div><h1>{{ editing ? `Editar motorista · ${originalId}` : 'Novo motorista' }}</h1><p>Preencha os dados pessoais e de contato do motorista.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/motoristas')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form motorist-form" @submit.prevent="save" @keydown="navigateFields">
    <section class="form-section">
      <h2>Dados do motorista</h2>
      <div v-for="row in rows" :key="row.class" class="form-grid motorist-grid" :class="row.class">
        <div v-for="field in row.fields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[1] }}<span v-if="field[0] === 'nome'"> *</span></label>
          <input v-if="field[0] === 'codigo'" id="codigo" :value="editing ? originalId : 'Gerado ao salvar'" type="text" readonly/>
          <select v-else-if="field[0] === 'estado'" :id="field[0]" v-model="form.estado">
            <option v-for="state in states" :key="state" :value="state">{{ state }}</option>
          </select>
          <input v-else :id="field[0]" v-model="form[field[0]]" type="text" :maxlength="field[2]" :required="field[0] === 'nome'" :autocomplete="field[0] === 'nome' ? 'off' : 'on'" :style="field[0] === 'nome' ? 'text-transform:uppercase' : undefined"/>
        </div>
      </div>
    </section>
    <section class="form-section">
      <h2>Observações</h2>
      <div class="form-field"><label for="observacao">Observação</label><textarea id="observacao" v-model="form.observacao" rows="4"></textarea></div>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/motoristas')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar motorista' }}</button></div>
  </form>
</template>

<style scoped>
.motorist-identity {
  grid-template-columns: minmax(100px, 1fr) minmax(0, 4fr);
}

.motorist-address {
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1.3fr) minmax(72px, 0.6fr) minmax(0, 1fr);
}

.motorist-reference-row {
  grid-template-columns: minmax(0, 1fr);
}

.motorist-documents {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.motorist-form .form-field label {
  font-size: 13px;
  font-weight: 700;
}

.motorist-form .form-field input,
.motorist-form .form-field select,
.motorist-form .form-field textarea {
  min-height: 42px;
  border: 3px solid #8798ad;
  font-size: 15px;
  font-weight: 600;
}

.motorist-form .form-field textarea {
  width: 100%;
}

@media (max-width: 900px) {
  .motorist-address,
  .motorist-documents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .motorist-identity,
  .motorist-address,
  .motorist-reference-row,
  .motorist-documents {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
