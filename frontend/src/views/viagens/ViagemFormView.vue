<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Save } from 'lucide-vue-next';
import { viagensApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const editing = computed(() => route.params.codigo !== undefined);
const codigoOriginal = computed(() => route.params.codigo ? Number(route.params.codigo) : null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const options = reactive({ clientes: [], veiculos: [], motoristas: [] });
const form = reactive({
  clienteCodigo: '', data: '', nome: '', origem: '', destino: '', data_saida: '', data_chegada: '',
  hora_saida: '', hora_chegada: '', obs: '', forma: '', valor: '', roteiro: '', valor_pago: '',
  km_inicial: '', km_final: '', veiculo_codigo: '', motorista_id: '',
});
function normalizeCurrency(value) {
  const input = String(value ?? '').trim();
  if (!input) return '';
  const compact = input.replace(/^R\$\s*/i, '').replace(/\s/g, '');
  const normalized = compact.includes(',')
    ? compact.replace(/\./g, '').replace(',', '.')
    : compact;
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const negative = normalized.startsWith('-');
  const [whole, cents = ''] = normalized.replace(/^-/, '').split('.');
  return `${negative ? '-' : ''}${whole}.${cents.padEnd(2, '0')}`;
}
function formatCurrency(value) {
  const normalized = normalizeCurrency(value);
  if (normalized === '') return '';
  if (normalized === null) return String(value);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(normalized));
}
function toCents(value) {
  const normalized = normalizeCurrency(value);
  if (!normalized) return 0n;
  const negative = normalized.startsWith('-');
  const [whole, cents] = normalized.replace(/^-/, '').split('.');
  const result = BigInt(whole) * 100n + BigInt(cents);
  return negative ? -result : result;
}
function fromCents(cents) {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}
const selectedClient = computed(() => options.clientes.find(
  (cliente) => String(cliente.codigo) === String(form.clienteCodigo),
));
const remaining = computed(() => {
  return formatCurrency(fromCents(toCents(form.valor) - toCents(form.valor_pago)));
});
const totalKilometers = computed(() => {
  const initial = form.km_inicial === '' ? null : Number(form.km_inicial);
  const final = form.km_final === '' ? null : Number(form.km_final);
  return initial != null && final != null && final >= initial ? String(final - initial) : '';
});
function dateOnly(value) { return value ? String(value).slice(0, 10) : ''; }
function recifeToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
const clientTripsUrl = computed(() => {
  const codigo = typeof route.query.listaCliente === 'string' ? route.query.listaCliente : '';
  return /^\d+$/.test(codigo) ? `/cadastros/clientes/${codigo}/viagens` : '/operacional/viagens';
});
function handleFormKeydown(event) {
  const isTextArea = event.target instanceof HTMLTextAreaElement;
  if (event.key === 'Enter' && isTextArea) return;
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

onMounted(async () => {
  loading.value = true;
  try {
    const data = await viagensApi.options();
    options.clientes = data.clientes;
    options.veiculos = data.veiculos;
    options.motoristas = data.motoristas;
    if (!editing.value) {
      form.data = recifeToday();
      const selectedClient = typeof route.query.cliente === 'string' ? route.query.cliente : '';
      const client = options.clientes.find(cliente => String(cliente.codigo) === selectedClient);
      if (client) {
        form.clienteCodigo = selectedClient;
        form.nome = client.nome ?? '';
      }
      return;
    }
    const item = await viagensApi.get(codigoOriginal.value);
    form.clienteCodigo = String(item.clienteCodigo);
    for (const field of ['nome', 'origem', 'destino', 'hora_saida', 'hora_chegada', 'obs', 'forma', 'roteiro']) form[field] = item[field] ?? '';
    for (const field of ['data', 'data_saida', 'data_chegada']) form[field] = dateOnly(item[field]);
    form.valor = formatCurrency(item.valor);
    form.valor_pago = formatCurrency(item.valor_pago);
    form.km_inicial = item.km_inicial ?? '';
    form.km_final = item.km_final ?? '';
    const selectedVehicle = options.veiculos.find((v) => v.nome === item.veiculo);
    const selectedDriver = options.motoristas.find((m) => m.nome === item.motorista);
    form.veiculo_codigo = selectedVehicle ? String(selectedVehicle.codigo) : '';
    form.motorista_id = selectedDriver ? String(selectedDriver.id) : '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

async function save() {
  error.value = '';
  if (!form.clienteCodigo) { error.value = 'Selecione o cliente contratante.'; return; }
  if (form.data_saida && form.data_chegada && form.data_chegada < form.data_saida) {
    error.value = 'A data de retorno não pode ser anterior à data de saída.';
    return;
  }
  const valor = normalizeCurrency(form.valor);
  const valorPago = normalizeCurrency(form.valor_pago);
  if (valor === null || valorPago === null) {
    error.value = 'Informe Total e Pago como valores monetários com até duas casas decimais.';
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      valor,
      valor_pago: valorPago,
      clienteCodigo: Number(form.clienteCodigo),
      veiculo_codigo: form.veiculo_codigo ? Number(form.veiculo_codigo) : null,
      motorista_id: form.motorista_id ? Number(form.motorista_id) : null,
    };
    if (editing.value) await viagensApi.update(codigoOriginal.value, payload);
    else await viagensApi.create(payload);
    router.push(clientTripsUrl.value);
  } catch (err) { error.value = err.message; }
  finally { saving.value = false; }
}

function syncClientName() {
  form.nome = selectedClient.value?.nome ?? '';
}
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">OPERACIONAL / VIAGENS</div><h1>{{ editing ? `Editar viagem · ${codigoOriginal}` : 'Nova viagem' }}</h1><p>Preencha os dados da viagem e do contrato.</p></div>
    <button class="btn btn-secondary" @click="router.push(clientTripsUrl)"><ArrowLeft :size="17"/> Voltar à lista</button>
  </div>
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="loading" class="panel loading-panel">Carregando dados da viagem...</div>
  <form v-else class="panel student-form trip-form" @submit.prevent="save" @keydown="handleFormKeydown">
    <section class="form-section">
      <h2>Identificação e itinerário</h2>
      <div class="trip-grid trip-grid-three">
        <div class="form-field"><label for="data">Data</label><input id="data" v-model="form.data" type="date" :disabled="!editing"/></div>
        <div class="form-field"><label for="codigo_cliente">Código do cliente</label><input id="codigo_cliente" :value="selectedClient?.codigo ?? ''" type="text" readonly/></div>
        <div class="form-field"><label for="nome_cliente">Nome do cliente</label><input id="nome_cliente" v-model="form.nome" maxlength="40" type="text"/></div>
      </div>
      <div class="trip-grid trip-grid-two">
        <div class="form-field"><label for="origem">Origem</label><input id="origem" v-model="form.origem" maxlength="40" type="text"/></div>
        <div class="form-field"><label for="destino">Destino</label><input id="destino" v-model="form.destino" maxlength="40" type="text"/></div>
      </div>
      <div class="trip-grid trip-grid-five">
        <div class="form-field"><label for="data_saida">Data da saída</label><input id="data_saida" v-model="form.data_saida" type="date"/></div>
        <div class="form-field"><label for="hora_saida">Hora da saída</label><input id="hora_saida" v-model="form.hora_saida" type="time"/></div>
        <div class="form-field"><label for="data_chegada">Data do retorno</label><input id="data_chegada" v-model="form.data_chegada" type="date" :min="form.data_saida || undefined"/></div>
        <div class="form-field"><label for="hora_chegada">Hora do retorno</label><input id="hora_chegada" v-model="form.hora_chegada" type="time"/></div>
        <div class="form-field"><label for="veiculo">Veículo</label><select id="veiculo" v-model="form.veiculo_codigo"><option value="">Selecione um veículo</option><option v-for="veiculo in options.veiculos" :key="veiculo.codigo" :value="String(veiculo.codigo)">{{ veiculo.nome }}</option></select></div>
      </div>
      <div class="trip-grid trip-grid-two">
        <div class="form-field"><label for="motorista">Motorista</label><select id="motorista" v-model="form.motorista_id"><option value="">Selecione um motorista</option><option v-for="motorista in options.motoristas" :key="motorista.id" :value="String(motorista.id)">{{ motorista.nome }}</option></select></div>
        <div class="form-field"><label for="forma">Forma de pagamento</label><input id="forma" v-model="form.forma" maxlength="30" type="text"/></div>
      </div>
      <div class="trip-grid trip-grid-one">
        <div class="form-field"><label for="cliente">Responsável (cliente contratante) *</label><select id="cliente" v-model="form.clienteCodigo" required @change="syncClientName"><option value="">Selecione um cliente</option><option v-for="cliente in options.clientes" :key="cliente.codigo" :value="String(cliente.codigo)">{{ cliente.codigo }} — {{ cliente.nome || 'Sem nome' }}</option></select></div>
      </div>
      <div class="trip-grid trip-grid-two">
        <div class="form-field"><label for="obs">Observação</label><textarea id="obs" v-model="form.obs" rows="3" maxlength="200"></textarea></div>
        <div class="form-field"><label for="roteiro">Roteiro da viagem</label><textarea id="roteiro" v-model="form.roteiro" rows="3" maxlength="500"></textarea></div>
      </div>
      <div class="trip-grid trip-grid-six">
        <div class="form-field"><label for="valor">Total (R$)</label><input id="valor" v-model="form.valor" type="text" inputmode="decimal" placeholder="R$ 0,00" @blur="form.valor = formatCurrency(form.valor)"/></div>
        <div class="form-field"><label for="valor_pago">Pago (R$)</label><input id="valor_pago" v-model="form.valor_pago" type="text" inputmode="decimal" placeholder="R$ 0,00" @blur="form.valor_pago = formatCurrency(form.valor_pago)"/></div>
        <div class="form-field"><label for="valor_restante">Restante (R$)</label><input id="valor_restante" :value="remaining" type="text" readonly/></div>
        <div class="form-field"><label for="km_inicial">Km inicial</label><input id="km_inicial" v-model="form.km_inicial" type="number" min="0" step="1" inputmode="numeric"/></div>
        <div class="form-field"><label for="km_final">Km final</label><input id="km_final" v-model="form.km_final" type="number" min="0" step="1" inputmode="numeric" :min="form.km_inicial || 0"/></div>
        <div class="form-field"><label for="km_total">Km total</label><input id="km_total" :value="totalKilometers" type="text" readonly/></div>
      </div>
    </section>
    <p class="form-help trip-form-help">Restante = total − pago. Km total = km final − km inicial. O cálculo da quilometragem aparece quando ambos os campos são preenchidos.</p>
    <div class="form-actions"><button class="btn btn-secondary" type="button" @click="router.push(clientTripsUrl)">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar viagem' }}</button></div>
  </form>
</template>

<style scoped>
.trip-form {
  --input-border-width: 3px;
}

.trip-grid {
  display: grid;
  gap: 12px;
  margin-bottom: 12px;
}

.trip-grid-three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.trip-grid-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.trip-grid-five {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.trip-grid-six {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.trip-grid-one {
  grid-template-columns: minmax(0, 1fr);
}

.trip-form .form-field label {
  font-size: 13px;
  font-weight: 700;
}

.trip-form .form-field input,
.trip-form .form-field select,
.trip-form .form-field textarea {
  font-size: 15px;
  font-weight: 600;
  border: 3px solid #8798ad;
}

.trip-form .form-field input,
.trip-form .form-field select {
  min-height: 42px;
}

.trip-form-help {
  margin: 0;
  padding: 10px 22px 0;
}

@media (max-width: 900px) {
  .trip-grid-five,
  .trip-grid-six {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .trip-grid-three,
  .trip-grid-two,
  .trip-grid-five,
  .trip-grid-six {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .trip-grid-three,
  .trip-grid-two,
  .trip-grid-five,
  .trip-grid-six {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
