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
const form = reactive({
  codigo: '', nome: '', rua: '', bairro: '', cidade: '', estado: '',
  fone: '', celular: '', contato: '', cpf: '', rg: '', nascimento: '',
  diaaniversario: '', mesaniversario: '', tipo: '', email: '', obs: '',
});
const days = Array.from({ length: 30 }, (_, i) => i + 1);
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const groups = [
  { title: 'Identificação', fields: [
    ['codigo','Código','number'], ['nome','Nome / Razão social','text','wide'], ['tipo','Tipo'], ['cpf','CPF / CNPJ'], ['rg','RG / Inscrição'], ['nascimento','Nascimento','date'],
  ]},
  { title: 'Endereço', fields: [
    ['rua','Rua','text','wide'], ['bairro','Bairro'], ['cidade','Cidade'], ['estado','UF'],
  ]},
  { title: 'Contato', fields: [
    ['fone','Telefone'], ['celular','Celular'], ['contato','Pessoa de contato'], ['email','E-mail','email','wide'],
  ]},
  { title: 'Aniversário', fields: [
    ['diaaniversario','Dia do aniversário','day'], ['mesaniversario','Mês do aniversário','month'],
  ]},
];
const dateValue = value => value ? String(value).slice(0, 10) : '';

onMounted(async () => {
  if (!editing.value) return;
  loading.value = true; error.value = '';
  try {
    const data = await clientesApi.get(originalCode.value);
    for (const key of Object.keys(form)) form[key] = key === 'nascimento' ? dateValue(data[key]) : (data[key] ?? '');
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!String(form.codigo).trim() || !String(form.nome).trim()) {
    error.value = 'Código e nome / razão social são obrigatórios.';
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      codigo: Number(form.codigo),
      diaaniversario: form.diaaniversario === '' ? null : Number(form.diaaniversario),
      mesaniversario: form.mesaniversario === '' ? null : Number(form.mesaniversario),
    };
    if (editing.value) await clientesApi.update(originalCode.value, payload);
    else await clientesApi.create(payload);
    router.push('/cadastros/clientes');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">CADASTROS / CLIENTES</div><h1>{{ editing ? `Editar cliente · ${originalCode}` : 'Novo cliente' }}</h1><p>Dados e campos conforme o formulário original do TRANSPORTE.</p></div><button class="btn btn-secondary" @click="router.push('/cadastros/clientes')"><ArrowLeft :size="17"/> Voltar à lista</button></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section v-for="group in groups" :key="group.title" class="form-section"><h2>{{ group.title }}</h2><div class="form-grid">
      <div v-for="field in group.fields" :key="field[0]" class="form-field" :class="{ 'span-2': field[3]==='wide' }"><label :for="field[0]">{{ field[1] }}<span v-if="['codigo','nome'].includes(field[0])"> *</span></label>
        <input v-if="!['day','month'].includes(field[2])" :id="field[0]" v-model="form[field[0]]" :type="field[2] || 'text'" :required="['codigo','nome'].includes(field[0])" :maxlength="field[0]==='estado' ? 2 : field[0]==='tipo' ? 1 : undefined" :placeholder="field[0]==='estado' ? 'Ex.: PE' : ''"/>
        <select v-else-if="field[2]==='day'" :id="field[0]" v-model="form[field[0]]"><option value="">Selecione</option><option v-for="day in days" :key="day" :value="day">{{ String(day).padStart(2,'0') }}</option></select>
        <select v-else :id="field[0]" v-model="form[field[0]]"><option value="">Selecione</option><option v-for="month in months" :key="month" :value="month">{{ String(month).padStart(2,'0') }}</option></select>
      </div>
    </div></section>
    <section class="form-section"><h2>Observações</h2><div class="form-field"><label for="obs">Observações</label><textarea id="obs" v-model="form.obs" rows="4" maxlength="200"></textarea></div></section>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push('/cadastros/clientes')">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar cliente' }}</button></div>
  </form>
</template>
