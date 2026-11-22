<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save, Link2 } from 'lucide-vue-next';
import { contasReceberApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => Boolean(route.params.id));
const id = computed(() => String(route.params.id || ''));
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const options = ref({ alunos: [], clientes: [], viagens: [] });
const form = reactive({ tipo: 'C', aluno: '', nome: '', ano: '', mes: '', vencimento: '', pagamento: '', valor_real: '', valor_pago: '', doc: '', viagem: '' });
const codeLabel = computed(() => form.tipo === 'A' ? 'Código do aluno' : 'Código do cliente');
const people = computed(() => form.tipo === 'A' ? options.value.alunos : options.value.clientes);
const datalistId = computed(() => form.tipo === 'A' ? 'alunos-cadastrados' : 'clientes-cadastrados');
const money = (value) => value === '' || value == null ? '0,00' : Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function dateInput(value) { return value ? String(value).slice(0, 10) : ''; }
function onDueDateChange() {
  if (!form.vencimento) return;
  const [year, month] = form.vencimento.split('-');
  form.ano = String(Number(year));
  form.mes = String(Number(month));
}
function selectTrip() {
  if (!form.viagem) return;
  const trip = options.value.viagens.find((item) => String(item.codigo_viagem) === String(form.viagem));
  if (!trip) return;
  form.tipo = 'C';
  form.aluno = String(trip.cliente?.codigo ?? trip.clienteCodigo ?? '');
  form.nome = String(trip.cliente?.nome ?? '').slice(0, 40);
}
watch(() => form.vencimento, onDueDateChange);

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    options.value = await contasReceberApi.options();
    if (editing.value) {
      const data = await contasReceberApi.get(id.value);
      for (const key of ['tipo', 'aluno', 'nome', 'ano', 'mes', 'valor_real', 'valor_pago', 'doc', 'codigo_viagem']) {
        if (key === 'codigo_viagem') form.viagem = data[key] == null ? '' : String(data[key]);
        else form[key] = data[key] == null ? '' : String(data[key]);
      }
      form.vencimento = dateInput(data.vencimento);
      form.pagamento = dateInput(data.pagamento);
    }
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  saving.value = true;
  try {
    const payload = { ...form, aluno: Number(form.aluno), ano: form.ano ? Number(form.ano) : null, mes: form.mes ? Number(form.mes) : null };
    if (editing.value) await contasReceberApi.update(id.value, payload);
    else await contasReceberApi.create(payload);
    router.push('/financeiro/contas-a-receber');
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">FINANCEIRO / CONTAS A RECEBER</div><h1>{{ editing ? `Editar título · ${id}` : 'Novo título a receber' }}</h1><p>O tipo A representa títulos de alunos; o tipo C representa títulos de clientes.</p></div>
    <button class="btn btn-secondary" @click="router.push('/financeiro/contas-a-receber')"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando dados do título...</div>
  <form v-else class="panel student-form" @submit.prevent="save">
    <section class="form-section">
      <h2>Identificação do título</h2>
      <div class="form-grid">
        <div class="form-field">
          <label for="tipo">Origem do título *</label>
          <select id="tipo" v-model="form.tipo" required>
            <option value="A">Aluno</option><option value="C">Cliente / viagem</option>
          </select>
        </div>
        <div class="form-field">
          <label for="aluno">{{ codeLabel }} *</label>
          <input id="aluno" v-model="form.aluno" type="number" step="1" required :list="datalistId" placeholder="Informe o código"/>
          <datalist :id="datalistId"><option v-for="person in people" :key="person.codigo" :value="person.codigo">{{ person.nome }}</option></datalist>
          <small class="form-help">O código é armazenado no campo ALUNO da tabela TITULOR.</small>
        </div>
        <div class="form-field span-2">
          <label for="nome">Nome do responsável *</label>
          <input id="nome" v-model="form.nome" maxlength="40" required/>
        </div>
        <div class="form-field">
          <label for="viagem">Viagem relacionada</label>
          <select id="viagem" v-model="form.viagem" @change="selectTrip">
            <option value="">Não vincular a uma viagem</option>
            <option v-for="trip in options.viagens" :key="trip.codigo_viagem" :value="String(trip.codigo_viagem)">
              #{{ trip.codigo_viagem }} · {{ trip.cliente?.nome || `Cliente ${trip.clienteCodigo}` }} · {{ trip.origem || 'Origem não informada' }} → {{ trip.destino || 'Destino não informado' }}
            </option>
          </select>
          <small class="form-help"><Link2 :size="13"/> Ao selecionar uma viagem, o código e o nome do cliente são preenchidos automaticamente.</small>
        </div>
        <div class="form-field">
          <label for="doc">Documento / referência</label>
          <input id="doc" v-model="form.doc" maxlength="30"/>
        </div>
      </div>
    </section>
    <section class="form-section">
      <h2>Referência e vencimento</h2>
      <div class="form-grid">
        <div class="form-field"><label for="vencimento">Vencimento *</label><input id="vencimento" v-model="form.vencimento" type="date" required/></div>
        <div class="form-field"><label for="pagamento">Data do pagamento</label><input id="pagamento" v-model="form.pagamento" type="date"/></div>
        <div class="form-field"><label for="ano">Ano de referência</label><input id="ano" :value="form.ano" type="number" readonly/></div>
        <div class="form-field"><label for="mes">Mês de referência</label><input id="mes" :value="form.mes" type="number" readonly/></div>
      </div>
    </section>
    <section class="form-section">
      <h2>Valores</h2>
      <div class="form-grid">
        <div class="form-field"><label for="valor_real">Valor do título *</label><input id="valor_real" v-model="form.valor_real" type="number" min="0" step="0.01" required/></div>
        <div class="form-field"><label for="valor_pago">Valor recebido</label><input id="valor_pago" v-model="form.valor_pago" type="number" min="0" step="0.01"/></div>
        <div class="form-field"><label>Saldo calculado</label><input :value="money(Math.max(0, Number(form.valor_real || 0) - Number(form.valor_pago || 0)) )" readonly/></div>
      </div>
    </section>
    <p class="form-help" style="padding: 0 22px">O ano e o mês são derivados automaticamente da data de vencimento. O valor recebido não pode superar o valor do título.</p>
    <div class="form-actions">
      <button class="btn btn-secondary" type="button" @click="router.push('/financeiro/contas-a-receber')">Cancelar</button>
      <button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar título' }}</button>
    </div>
  </form>
</template>
