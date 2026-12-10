<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { alunosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.codigo));
const originalCode = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const escolas = ref([]);
const veiculos = ref([]);
const form = reactive({
  codigo: '', datacadastro: localDate(), situacao: 'ATIVO',
  matricula01: '', nome: '', nome_guerra01: '', serie: '', nascimento: '',
  matricula02: '', aluno2: '', nome_guerra02: '', serie2: '', nascimento2: '',
  matricula03: '', aluno3: '', nome_guerra03: '', serie3: '', nascimento3: '',
  rua: '', complemento: '', bairro: '', cidade: '', uf: '', cep: '',
  fone1: '', fone2: '', celular: '', celular2: '',
  painome: '', pacpf: '', maenome: '', maecpf: '', email: '',
  diadevencimento: '', valor_contrato: '', valor: '', obs: '',
  periodo: '', veiculocodigo: '', escolacodigo: '',
  cpf: '', rg: '', turno: '', diadevencimento2: '', diadevencimento3: '',
});
const days = Array.from({ length: 30 }, (_, index) => String(index + 1).padStart(2, '0'));
const metaRows = [{ class: 'row-meta', fields: [
  ['codigo', 'Código', 'number'], ['datacadastro', 'Data de cadastro', 'date'], ['situacao', 'Situação', 'select'],
] }];
const rows = [
  { class: 'row-student', fields: [
    ['matricula01', 'Matrícula', 'text'], ['nome', 'Nome', 'text', 'required'], ['nome_guerra01', 'Nome de guerra', 'text'], ['serie', 'Série'], ['nascimento', 'Nascimento', 'date'],
  ] },
  { class: 'row-student', fields: [
    ['matricula02', 'Matrícula', 'text'], ['aluno2', 'Nome', 'text'], ['nome_guerra02', 'Nome de guerra', 'text'], ['serie2', 'Série'], ['nascimento2', 'Nascimento', 'date'],
  ] },
  { class: 'row-student', fields: [
    ['matricula03', 'Matrícula', 'text'], ['aluno3', 'Nome', 'text'], ['nome_guerra03', 'Nome de guerra', 'text'], ['serie3', 'Série'], ['nascimento3', 'Nascimento', 'date'],
  ] },
  { class: 'row-address', fields: [['rua', 'Rua'], ['complemento', 'Complemento'], ['bairro', 'Bairro']] },
  { class: 'row-contact', fields: [
    ['cidade', 'Cidade'], ['uf', 'UF'], ['cep', 'CEP'], ['fone1', 'Fone 1'], ['fone2', 'Fone 2'], ['celular', 'Celular'], ['celular2', 'Celular 02'],
  ] },
  { class: 'row-parents', fields: [
    ['painome', 'Nome do pai'], ['pacpf', 'CPF do pai'], ['maenome', 'Nome da mãe'], ['maecpf', 'CPF da mãe'],
  ] },
  { class: 'row-financial', fields: [
    ['email', 'E-mails', 'text'], ['diadevencimento', 'Dia', 'day'], ['valor_contrato', 'Valor do contrato (R$)', 'number'], ['valor', 'Valor mensal (R$)', 'number'],
  ] },
  { class: 'row-service', fields: [
    ['periodo', 'Período'], ['veiculocodigo', 'Veículo', 'vehicle'], ['escolacodigo', 'Escola', 'school'],
  ] },
];
const dateFields = ['datacadastro', 'nascimento', 'nascimento2', 'nascimento3'];

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function dateValue(value) { return value ? String(value).slice(0, 10) : ''; }
function normalizeCurrency(value) {
  const input = String(value ?? '').trim();
  if (!input) return '';
  const compact = input.replace(/^R\$\s*/i, '').replace(/\s/g, '');
  const normalized = compact.includes(',')
    ? compact.replace(/\./g, '').replace(',', '.')
    : compact;
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, cents = ''] = normalized.split('.');
  return `${whole}.${cents.padEnd(2, '0')}`;
}
function formatCurrency(value) {
  const normalized = normalizeCurrency(value);
  if (normalized === '') return '';
  if (normalized === null) return String(value);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(normalized));
}

onMounted(async () => {
  loading.value = true; error.value = '';
  try {
    const options = await alunosApi.options(); escolas.value = options.escolas; veiculos.value = options.veiculos;
    if (editing.value) {
      const data = await alunosApi.get(originalCode.value);
      for (const key of Object.keys(form)) {
        if (key in data) {
          form[key] = dateFields.includes(key)
            ? dateValue(data[key])
            : (['valor_contrato', 'valor'].includes(key) ? formatCurrency(data[key]) : (data[key] ?? ''));
        }
      }
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

function focusNextField(event) {
  if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLButtonElement) return;
  const fields = [...event.currentTarget.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')];
  const next = fields[fields.indexOf(event.target) + 1];
  if (next) { event.preventDefault(); next.focus(); }
}

async function save() {
  error.value = '';
  if (!String(form.nome).trim()) { error.value = 'O nome do aluno é obrigatório.'; return; }
  const valorContrato = normalizeCurrency(form.valor_contrato);
  const valor = normalizeCurrency(form.valor);
  if (valorContrato === null || valor === null) {
    error.value = 'Informe os valores com no máximo duas casas decimais.';
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      codigo: Number(form.codigo),
      valor_contrato: valorContrato,
      valor,
      escolacodigo: form.escolacodigo || null,
      veiculocodigo: form.veiculocodigo || null,
    };
    if (!editing.value) delete payload.codigo;
    if (editing.value) await alunosApi.update(originalCode.value, payload); else await alunosApi.create(payload);
    router.push('/cadastros/alunos');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading"><div><div class="eyebrow">CADASTROS / ALUNOS</div><h1>{{ editing ? `Editar aluno · ${originalCode}` : 'Novo aluno' }}</h1><p>Dados do aluno e do transporte escolar.</p></div><button class="btn btn-secondary" @click="router.push('/cadastros/alunos')"><ArrowLeft :size="17"/> Voltar à lista</button></div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando cadastro...</div>
  <form v-else class="panel student-form aluno-form" @submit.prevent="save" @keydown.enter="focusNextField">
    <section class="form-section"><h2>Cadastro</h2>
      <div v-for="row in metaRows" :key="row.class" class="form-grid student-grid" :class="row.class">
        <div v-for="field in row.fields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[1] }}<span v-if="field[0] === 'codigo'"> *</span></label>
          <input v-if="field[2] !== 'select'" :id="field[0]" v-model="form[field[0]]" :type="field[2]" :disabled="field[0] === 'codigo'" :placeholder="field[0] === 'codigo' && !editing ? 'Gerado ao salvar' : ''"/>
          <select v-else :id="field[0]" v-model="form.situacao"><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option></select>
        </div>
      </div>
    </section>
    <section class="form-section"><h2>DADOS DOS ALUNOS</h2>
      <div v-for="(row, rowIndex) in rows.slice(0, 3)" :key="rowIndex" class="form-grid student-grid" :class="row.class">
        <div v-for="field in row.fields" :key="field[0]" class="form-field">
          <label v-if="rowIndex === 0" :for="field[0]">{{ field[1] }}<span v-if="field[3] === 'required'"> *</span></label>
          <input :id="field[0]" v-model="form[field[0]]" :type="field[2] === 'date' ? 'date' : (field[2] || 'text')" :maxlength="field[0].startsWith('matricula') ? 6 : undefined" :required="field[3] === 'required'" :aria-label="rowIndex > 0 ? field[1] : undefined"/>
        </div>
      </div>
    </section>
    <section class="form-section"><h2>Endereço e contato</h2>
      <div v-for="row in rows.slice(3, 5)" :key="row.class" class="form-grid student-grid" :class="row.class">
        <div v-for="field in row.fields" :key="field[0]" class="form-field">
          <label :for="field[0]">{{ field[1] }}</label><input :id="field[0]" v-model="form[field[0]]" :type="field[2] || 'text'" :maxlength="field[0] === 'uf' ? 2 : undefined" :placeholder="field[0] === 'uf' ? 'Ex.: PE' : ''"/>
        </div>
      </div>
    </section>
    <section class="form-section"><h2>Responsáveis</h2>
      <div class="form-grid student-grid row-parents"><div v-for="field in rows[5].fields" :key="field[0]" class="form-field"><label :for="field[0]">{{ field[1] }}</label><input :id="field[0]" v-model="form[field[0]]"/></div></div>
    </section>
    <section class="form-section"><h2>Contrato</h2>
      <div class="form-grid student-grid row-financial">
        <div v-for="field in rows[6].fields" :key="field[0]" class="form-field"><label :for="field[0]">{{ field[1] }}</label>
          <select v-if="field[2] === 'day'" :id="field[0]" v-model="form[field[0]]"><option value="">Selecione</option><option v-for="day in days" :key="day" :value="day">{{ day }}</option></select>
          <template v-else-if="field[0] === 'email'">
            <input :id="field[0]" v-model="form[field[0]]" type="text" maxlength="255" inputmode="email" placeholder="email@exemplo.com; outro@exemplo.com"/>
            <small>Separe os e-mails por vírgula ou ponto e vírgula.</small>
          </template>
          <input v-else :id="field[0]" v-model="form[field[0]]" type="text" inputmode="decimal" placeholder="R$ 0,00" @blur="form[field[0]] = formatCurrency(form[field[0]])"/>
        </div>
      </div>
    </section>
    <section class="form-section"><h2>Observação</h2><textarea id="obs" v-model="form.obs" rows="4" maxlength="1000" placeholder="Informações adicionais sobre o aluno..."></textarea></section>
    <section class="form-section"><h2>Transporte</h2>
      <div class="form-grid student-grid row-service">
        <div v-for="field in rows[7].fields" :key="field[0]" class="form-field"><label :for="field[0]">{{ field[1] }}</label>
          <select v-if="field[2] === 'school'" :id="field[0]" v-model="form.escolacodigo"><option value="">Selecione uma escola</option><option v-for="school in escolas" :key="school.codigo" :value="school.codigo">{{ school.codigo }} — {{ school.nome }}</option></select>
          <select v-else-if="field[2] === 'vehicle'" :id="field[0]" v-model="form.veiculocodigo"><option value="">Selecione um veículo</option><option v-for="vehicle in veiculos" :key="vehicle.codigo" :value="vehicle.codigo">{{ vehicle.codigo }} — {{ vehicle.nome }}</option></select>
          <input v-else :id="field[0]" v-model="form[field[0]]"/>
        </div>
      </div>
    </section>
    <div class="form-actions"><button type="button" class="btn btn-secondary" @click="router.push('/cadastros/alunos')">Cancelar</button><button type="submit" class="btn btn-primary" :disabled="saving"><Save :size="17"/> {{ saving ? 'Salvando...' : 'Salvar cadastro' }}</button></div>
  </form>
</template>

<style scoped>
.aluno-form {
  --input-border-width: 3px;
}

.aluno-form .form-field label {
  font-size: 13px;
  font-weight: 700;
}

.aluno-form .form-field input,
.aluno-form .form-field select,
.aluno-form .form-section textarea {
  border: 3px solid #8798ad;
  font-size: 15px;
  font-weight: 600;
}
</style>