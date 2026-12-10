<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { clientesApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.codigo));
const originalCode = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const form = reactive({
  codigo: '', nome: '', tipo: '', cpf_cnpj: '', cadastro: localDate(),
  rua: '', bairro: '', cidade: '', estado: '',
  fone: '', celular: '', contato: '', obs: '',
});
const identificationFields = [
  ['codigo', 'Código', 'number'],
  ['nome', 'Nome / Razão social'],
  ['tipo', 'Tipo'],
  ['cpf_cnpj', 'CPF/CNPJ'],
  ['cadastro', 'Cadastro'],
];
const addressFields = [
  ['rua', 'Rua'],
  ['bairro', 'Bairro'],
  ['cidade', 'Cidade'],
  ['estado', 'UF'],
];
const contactFields = [
  ['fone', 'Fone 1'],
  ['celular', 'Celular'],
  ['contato', 'Contato'],
];
const dateValue = value => value ? String(value).slice(0, 10) : '';

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true; error.value = '';
  try {
    const data = await clientesApi.get(originalCode.value);
    for (const key of Object.keys(form)) {
      form[key] = key === 'cadastro' ? (dateValue(data[key]) || '') : (data[key] ?? '');
    }
    if (!form.tipo) {
      form.tipo = String(form.cpf_cnpj || '').replace(/\D/g, '').length === 14 ? 'PJ' : 'PF';
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

function setTipo(tipo) {
  if (form.tipo !== tipo) form.cpf_cnpj = '';
  form.tipo = tipo;
}

function navigateFields(event) {
  const formElement = event.currentTarget;
  const fields = [...formElement.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')];
  const currentIndex = fields.indexOf(event.target);
  if (currentIndex < 0) return;

  if (event.key === 'Enter' && !(event.target instanceof HTMLTextAreaElement)) {
    event.preventDefault();
    const nextField = fields[currentIndex + 1];
    if (nextField) nextField.focus();
    else formElement.querySelector('button[type="submit"]')?.focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    fields[currentIndex - 1]?.focus();
  }
}

async function save() {
  error.value = '';
  if (!String(form.nome).trim()) {
    error.value = 'O nome / razão social é obrigatório.';
    return;
  }
  if (!form.tipo) {
    error.value = 'Selecione o tipo de cliente: PF ou PJ.';
    return;
  }
  const digits = String(form.cpf_cnpj).replace(/\D/g, '');
  const expectedLength = form.tipo === 'PF' ? 11 : 14;
  if (digits && digits.length !== expectedLength) {
    error.value = `Informe ${form.tipo === 'PF' ? 'um CPF com 11' : 'um CNPJ com 14'} dígitos.`;
    return;
  }

  saving.value = true;
  try {
    const payload = {
      nome: form.nome,
      tipo: form.tipo,
      cpf_cnpj: digits,
      rua: form.rua,
      bairro: form.bairro,
      cidade: form.cidade,
      estado: form.estado,
      fone: form.fone,
      celular: form.celular,
      contato: form.contato,
      obs: form.obs,
    };
    if (editing.value) await clientesApi.update(originalCode.value, payload);
    else await clientesApi.create(payload);
    router.push('/cadastros/clientes');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS / CLIENTES</div><h1>{{ editing ? `Editar cliente · ${originalCode}` : 'Novo cliente' }}</h1><p>Dados cadastrais e de contato.</p></div>
    <button class="btn btn-secondary" @click="router.push('/cadastros/clientes')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form client-form" @submit.prevent="save" @keydown="navigateFields">
    <section class="form-section">
      <h2>Dados do cliente</h2>
      <div class="form-grid client-fields client-identification">
        <div v-for="field in identificationFields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[0] === 'codigo' && !editing ? 'Código (automático)' : field[1] }}<span v-if="['nome', 'tipo'].includes(field[0])"> *</span></label>
          <input v-if="field[0] === 'codigo'" :id="field[0]" :value="editing ? originalCode : 'Gerado ao salvar'" type="text" readonly>
          <input v-else-if="field[0] === 'nome'" :id="field[0]" v-model="form.nome" maxlength="40" required>
          <select v-else-if="field[0] === 'tipo'" :id="field[0]" :value="form.tipo" required @change="setTipo($event.target.value)">
            <option value="">Selecione</option>
            <option value="PF">PF</option>
            <option value="PJ">PJ</option>
          </select>
          <input
            v-else-if="field[0] === 'cpf_cnpj'"
            :id="field[0]"
            v-model="form.cpf_cnpj"
            type="text"
            inputmode="numeric"
            :maxlength="form.tipo === 'PJ' ? 14 : 11"
            :placeholder="form.tipo === 'PJ' ? '14 dígitos' : '11 dígitos'"
            @input="form.cpf_cnpj = form.cpf_cnpj.replace(/\D/g, '').slice(0, 14)"
          >
          <input v-else :id="field[0]" :value="form.cadastro" type="date" disabled>
        </div>
      </div>

      <div class="form-grid client-fields client-address">
        <div v-for="field in addressFields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[1] }}</label>
          <input :id="field[0]" v-model="form[field[0]]" :maxlength="field[0] === 'estado' ? 2 : field[0] === 'rua' ? 60 : 20" :placeholder="field[0] === 'estado' ? 'Ex.: PE' : ''">
        </div>
      </div>

      <div class="form-grid client-fields client-contact">
        <div v-for="field in contactFields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[1] }}</label>
          <input :id="field[0]" v-model="form[field[0]]" :maxlength="field[0] === 'contato' ? 20 : 14">
        </div>
      </div>

      <div class="form-field client-observation">
        <label for="obs">Observação</label>
        <textarea id="obs" v-model="form.obs" rows="3" maxlength="200"></textarea>
      </div>
    </section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/clientes')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar cliente' }}</button></div>
  </form>
</template>

<style scoped>
.client-fields { margin-bottom: 5px; }
.client-identification { grid-template-columns: 1fr 2.5fr .8fr 1.2fr 1fr; }
.client-address { grid-template-columns: 2.5fr 1.2fr 1.2fr .5fr; }
.client-contact { grid-template-columns: 1fr 1fr 2fr; }
.client-observation { margin-top: 3px; }
.client-form .form-field label {
  color: #334155;
  font-size: 12px;
  font-weight: 700;
}

.client-form .form-field input,
.client-form .form-field select,
.client-form .form-section textarea {
  min-height: 40px;
  padding: 8px 10px;
  font-size: 14px;
  border: 2px solid #aab7c8;
}

.client-form .form-field input:focus,
.client-form .form-field select:focus,
.client-form .form-section textarea:focus {
  border-color: #3478cc;
  box-shadow: 0 0 0 3px #2465c51a;
  outline: none;
}

.client-form .form-section textarea {
  min-height: 78px;
}

@media (max-width: 760px) {
  .client-identification,
  .client-address,
  .client-contact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 480px) {
  .client-identification,
  .client-address,
  .client-contact { grid-template-columns: minmax(0, 1fr); }
}
</style>
