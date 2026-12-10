<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Printer } from 'lucide-vue-next';
import { alunosApi } from '../../services/api.js';

const route = useRoute();
const router = useRouter();
const aluno = ref(null);
const loading = ref(false);
const error = ref('');
const responsavel = computed(() => {
  if (!aluno.value) return { nome: '', cpf: '' };
  if (aluno.value.painome) return { nome: aluno.value.painome, cpf: aluno.value.pacpf };
  if (aluno.value.maenome) return { nome: aluno.value.maenome, cpf: aluno.value.maecpf };
  return { nome: aluno.value.nome, cpf: aluno.value.cpf };
});
const estudantes = computed(() => {
  if (!aluno.value) return [];
  return [
    { nome: aluno.value.nome, serie: aluno.value.serie, vencimento: aluno.value.diadevencimento },
    { nome: aluno.value.aluno2, serie: aluno.value.serie2, vencimento: aluno.value.diadevencimento2 },
    { nome: aluno.value.aluno3, serie: aluno.value.serie3, vencimento: aluno.value.diadevencimento3 },
  ];
});
const endereco = computed(() => [aluno.value?.rua, aluno.value?.complemento].filter(Boolean).join(', '));
const fones = computed(() => [aluno.value?.fone1, aluno.value?.fone2, aluno.value?.celular, aluno.value?.celular2].filter(Boolean).join(' / '));
const periodoContrato = computed(() => aluno.value?.periodo?.trim() || '________________');
const valorMensalContrato = computed(() => formatCurrency(aluno.value?.valor));

onMounted(async () => {
  loading.value = true;
  try {
    aluno.value = await alunosApi.get(route.params.codigo);
    if (!aluno.value) error.value = 'Aluno não encontrado.';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
});

function formatCurrency(value) {
  if (value == null || value === '') return '________________';
  return Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function printContract() { window.print(); }
</script>

<template>
  <div class="page-heading no-print"><div><div class="eyebrow">CADASTROS / ALUNOS</div><h1>Contrato de transporte escolar</h1><p>{{ aluno ? `Aluno ${aluno.codigo} · ${aluno.nome || ''}` : 'Documento para impressão' }}</p></div>
    <div class="contract-actions"><button class="btn btn-secondary" @click="router.push('/cadastros/alunos')"><ArrowLeft :size="17"/> Voltar à lista</button><button class="btn btn-primary" :disabled="!aluno" @click="printContract"><Printer :size="17"/> Imprimir contrato</button></div>
  </div>
  <div v-if="error" class="alert alert-error no-print">{{ error }}</div>
  <div v-else-if="loading" class="panel loading-panel no-print">Carregando dados do aluno...</div>
  <article v-else-if="aluno" class="student-contract">
    <section class="contract-fields" aria-label="Dados do contrato">
      <div class="contract-top">
        <header class="contract-brand">
          <strong>TRANS ESCOLAR</strong>
          <p>Av. Tiradentes, nº 385 IV Etapa – Rio Doce – Olinda-PE</p>
          <p>Fones (81) 3431-0027 / 8633-0027</p>
          <p>CNPJ: 08.781.937/0001-53</p>
        </header>
        <div class="contract-identification">
          <div class="contract-document-title">CONTRATO DE<br/>LOCAÇÃO</div>
          <div class="contract-number"><span>Nº</span><strong>{{ aluno.codigo }}</strong></div>
          <div class="contract-vehicle">
            <strong>VEÍCULO</strong>
            <span>{{ aluno.veiculonome || '________________' }}</span>
          </div>
        </div>
      </div>

      <div class="contract-field contract-tenant">
        <span class="contract-field-label">Locatário</span>
        <div class="contract-tenant-values">
          <span class="contract-field-value">{{ responsavel.nome || '________________' }}</span>
          <span class="contract-field-value contract-cpf">CPF - {{ responsavel.cpf || '________________' }}</span>
        </div>
      </div>
      <div class="contract-field">
        <span class="contract-field-label">Endereço</span>
        <span class="contract-field-value">{{ endereco || '________________' }}</span>
      </div>
      <div class="contract-address">
        <div class="contract-field">
          <span class="contract-field-label">Bairro</span>
          <span class="contract-field-value">{{ aluno.bairro || '________________' }}</span>
        </div>
        <div class="contract-field">
          <span class="contract-field-label">Cidade/Estado</span>
          <span class="contract-field-value">{{ aluno.cidade || '________________' }}/{{ aluno.uf || '____' }}</span>
        </div>
        <div class="contract-field">
          <span class="contract-field-label">CEP</span>
          <span class="contract-field-value">{{ aluno.cep || '________________' }}</span>
        </div>
      </div>
      <div class="contract-field contract-phones">
        <span class="contract-field-label">Fones</span>
        <span class="contract-field-value">{{ fones || '________________' }}</span>
      </div>

      <div class="contract-students">
        <h2>DADOS DO ALUNO</h2>
        <table class="student-contract-table">
          <thead><tr><th>NOME</th><th>SÉRIE</th><th>VENCIMENTO</th></tr></thead>
          <tbody>
            <tr v-for="(student, index) in estudantes" :key="index">
              <td>{{ student.nome || '________________' }}</td>
              <td>{{ student.serie || '________________' }}</td>
              <td>{{ student.vencimento || '________' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="contract-clauses">
      <p><strong>01. DAS RESPONSABILIDADES:</strong> Será de responsabilidade do LOCADOR o transporte do aluno(a) no local previamente acordado conforme o percurso residência, escola, residência, de segunda à sexta, e terças, quartas e quintas a tarde, quando as atividades for em sala de aula.</p>
      <p><strong>02. DO HORÁRIO:</strong> O(a) aluno(a) deverá estar pronto(a) a espera do transporte no horário previamente acordado evitando atrasos e conseqüentes prejuízos aos demais usuários, permitindo, desta forma, que os horários de entrada e saída do C M R sejam fielmente respeitados.</p>
      <p><strong>03. VEÍCULO:</strong> Em caso de pane de qualquer natureza do veículo com seu afastamento temporário para consertos, é de responsabilidade do locador as providências necessárias para substituí-lo temporariamente, sem prejuízo para os(as) alunos(as).</p>
      <p><strong>04. PERÍODO DE PROVAS:</strong> Etapa/bimestre, onde os alunos tem horários diferenciados, prevalecerá a decisão democrática do grupo, quanto à saída do transporte.</p>
      <p><strong>05. DANOS CAUSADOS AO VEÍCULO:</strong> Desde que devidamente configurados terem sido provocados por aluno(s) que o utiliza, serão atribuídos ao seu responsável.</p>
      <p><strong>06. DAS RESPONSABILIDADES:</strong> Não será de responsabilidade do LOCADOR a perda de utensílios do transportado durante o percurso, porém, qualquer objeto desde que devidamente identificado por ventura esquecido no interior do veículo será devolvido na primeira oportunidade.</p>
      <p><strong>07. DO TRANSPORTE:</strong> O transporte será no período de {{ periodoContrato }}, correspondente ao ano letivo.</p>
      <p><strong>08. DOS PAGAMENTOS:</strong> O valor da mensalidade é de R$ {{ valorMensalContrato }}. O pagamento deverá ser antecipado de acordo com o vencimento combinado.</p>
      <p><strong>09. DO ATRASO:</strong> O acúmulo de duas (02) mensalidades não pagas deverá incorrer o desligamento do aluno(a) ao veículo em cobranças permanentes ao LOCATÁRIO até solucionar o caso.</p>
      <p><strong>10. DO REAJUSTE:</strong> Novo reajuste poderá ser feito caso haja aumento de preço de combustível e derivados que causem diferenças sensíveis no curso operacional do transporte.</p>
      <p><strong>11. OBRIGAÇÕES GERAIS:</strong> Por se acharem assim justos e acordados firmam este instrumento particular em duas (02) vias de igual teor e finalidade, a fim de que se produzam efeitos legais.</p>
    </div>

    <p class="contract-signing-date">OLINDA, _____ DE ____________________ DE ________.</p>
    <footer class="contract-signatures">
      <div><span>S N TRANSPORTE-ME<br/>CNPJ: 08.781.937/0001-53</span></div>
      <div><span>{{ responsavel.nome || 'LOCATÁRIO' }}</span><small>LOCATÁRIO</small></div>
    </footer>
  </article>
</template>

<style scoped>
.contract-actions {
  display: flex;
  gap: 8px;
}

.student-contract {
  max-width: 900px;
  margin: 0 auto;
  padding: 38px 48px;
  border: 1px solid #e4e9ef;
  border-radius: 4px;
  background: #fff;
  color: #202020;
  font-family: Arial, sans-serif;
  font-size: 12px;
  line-height: 1.4;
}

.contract-fields {
  margin: 0 0 12px;
  border: 1px solid #333;
}

.contract-top {
  display: grid;
  grid-template-columns: 2fr 1fr;
}

.contract-brand,
.contract-identification,
.contract-field,
.contract-students {
  min-width: 0;
}

.contract-brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 8px;
  border-right: 1px solid #333;
  text-align: center;
}

.contract-brand strong {
  display: block;
  margin-bottom: 3px;
  font-size: 23px;
  letter-spacing: .04em;
}

.contract-brand p {
  margin: 1px 0;
  font-size: 11px;
}

.contract-identification {
  display: grid;
  grid-template-rows: auto auto 1fr;
  text-align: center;
}

.contract-document-title,
.contract-number,
.contract-vehicle {
  display: grid;
  place-content: center;
  padding: 4px 6px;
  overflow-wrap: anywhere;
}

.contract-document-title,
.contract-number {
  border-bottom: 1px solid #333;
  font-weight: 700;
}

.contract-document-title {
  font-size: 16px;
  line-height: 1.2;
}

.contract-number {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.contract-vehicle {
  gap: 2px;
}

.contract-field {
  display: grid;
  gap: 1px;
  padding: 5px 8px;
  border-top: 1px solid #333;
}

.contract-field-label {
  font-size: 11px;
}

.contract-field-value,
.contract-vehicle span,
.student-contract-table td {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: normal;
}

.contract-field-value {
  font-weight: 700;
}

.contract-tenant-values {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
}

.contract-address {
  display: grid;
  grid-template-columns: 1fr 1.1fr .55fr;
}

.contract-address .contract-field {
  border-right: 1px solid #333;
}

.contract-address .contract-field:last-child {
  border-right: 0;
}

.contract-phones {
  grid-template-columns: auto 1fr;
  align-items: baseline;
  gap: 8px;
}

.contract-students h2 {
  margin: 0;
  padding: 5px 7px;
  border-top: 1px solid #333;
  text-align: center;
}

.student-contract-table {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  table-layout: fixed;
}

.student-contract-table th,
.student-contract-table td {
  padding: 5px 7px;
  border: 1px solid #333;
  text-align: left;
}

.student-contract-table th:first-child,
.student-contract-table td:first-child {
  width: 56%;
}

.student-contract-table th:nth-child(2),
.student-contract-table td:nth-child(2) {
  width: 22%;
}

.student-contract-table th {
  font-weight: 700;
}

.contract-clauses p {
  margin: 7px 0;
  text-align: justify;
}

.contract-signing-date {
  margin: 16px 0 28px;
  text-align: center;
}

.contract-signatures {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 50px;
  text-align: center;
}

.contract-signatures div {
  padding-top: 5px;
  border-top: 1px solid #333;
}

.contract-signatures small {
  display: block;
  margin-top: 2px;
}

@page {
  size: A4;
  margin: 14mm 16mm;
}

@media print {
  :global(body:has(.student-contract)) {
    background: #fff !important;
  }

  .no-print,
  :global(.shell:has(.student-contract) .sidebar),
  :global(.shell:has(.student-contract) .topbar),
  :global(.shell:has(.student-contract) .scrim) {
    display: none !important;
  }

  :global(.shell:has(.student-contract) .main) {
    min-height: 0 !important;
    margin: 0 !important;
  }

  :global(.shell:has(.student-contract) .content) {
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .student-contract {
    max-width: none;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    font-size: 11.5px;
    line-height: 1.35;
  }

  .contract-fields {
    margin-bottom: 8px;
  }

  .contract-brand {
    padding: 7px;
  }

  .contract-brand strong {
    font-size: 20px;
  }

  .contract-brand p {
    font-size: 10.5px;
  }

  .contract-field {
    padding-top: 6px;
    padding-bottom: 6px;
  }

  .contract-document-title {
    font-size: 17px;
  }

  .contract-clauses p {
    margin: 6px 0;
  }

  .contract-signing-date {
    margin: 13px 0 24px;
  }

  .contract-fields,
  .student-contract-table tr {
    break-inside: avoid;
  }

  .contract-signatures {
    break-inside: avoid;
  }
}

@media (max-width: 640px) {
  .student-contract {
    padding: 24px 18px;
  }

  .contract-address {
    grid-template-columns: 1fr;
  }

  .contract-address .contract-field {
    border-right: 0;
  }

  .contract-top {
    grid-template-columns: 1.4fr 1fr;
  }

  .contract-signatures {
    gap: 24px;
  }
}
</style>