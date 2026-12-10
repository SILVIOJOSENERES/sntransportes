<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Printer } from 'lucide-vue-next';
import { empresaApi } from '../../services/api.js';

const form = reactive({ recebiDe: '', valor: '0,00', referente: '', observacao: '' });
const empresa = ref({});
const error = ref('');

const unidades = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
const dezADezenove = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const dezenas = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const centenas = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

function parseMoney(value) {
  const normalized = String(value ?? '').trim().replace(/\s/g, '').replace(/\.(?=.*[,])/g, '').replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : 0;
}

const cents = computed(() => parseMoney(form.valor));
const formattedValue = computed(() => (cents.value / 100).toLocaleString('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}));

function onAmountBlur() {
  form.valor = formattedValue.value;
}

function threeDigitsToWords(number) {
  if (number === 0) return 'zero';
  if (number === 100) return 'cem';
  const parts = [];
  const hundred = Math.floor(number / 100);
  const rest = number % 100;
  if (hundred) parts.push(centenas[hundred]);
  if (rest >= 10 && rest < 20) parts.push(dezADezenove[rest - 10]);
  else {
    const ten = Math.floor(rest / 10);
    const unit = rest % 10;
    if (ten) parts.push(dezenas[ten]);
    if (unit) parts.push(unidades[unit]);
  }
  return parts.join(' e ');
}

function integerToWords(number) {
  if (number === 0) return 'zero';
  const groups = [
    { value: Math.floor(number / 1_000_000_000), singular: 'bilhão', plural: 'bilhões' },
    { value: Math.floor(number / 1_000_000) % 1000, singular: 'milhão', plural: 'milhões' },
    { value: Math.floor(number / 1000) % 1000, singular: 'mil', plural: 'mil' },
    { value: number % 1000, singular: '', plural: '' },
  ].filter((group) => group.value > 0);

  return groups.map((group, index) => {
    if (index === 2 && group.value === 1) return 'mil';
    const words = threeDigitsToWords(group.value);
    if (!group.singular) return words;
    return `${words} ${group.value === 1 ? group.singular : group.plural}`;
  }).join(', ');
}

const amountInWords = computed(() => {
  const whole = Math.floor(cents.value / 100);
  const fraction = cents.value % 100;
  const words = whole === 1 ? 'um real' : `${integerToWords(whole)} reais`;
  if (!fraction) return words;
  const centsWords = fraction === 1 ? 'um centavo' : `${integerToWords(fraction)} centavos`;
  return `${words} e ${centsWords}`;
});

const today = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Recife',
  dateStyle: 'long',
}).format(new Date());

onMounted(async () => {
  try {
    const result = await empresaApi.get();
    empresa.value = result.item || {};
  } catch {
    empresa.value = {};
  }
});

function printReceipt() {
  error.value = '';
  if (!form.recebiDe.trim()) {
    error.value = 'Informe o nome de quem efetuou o pagamento.';
    return;
  }
  window.print();
}

function handleReceiptKeyboardNavigation(event) {
  if (event.key !== 'Enter' && event.key !== 'Escape') return;
  if (event.target.tagName === 'BUTTON' && event.key === 'Enter') return;
  if (event.key === 'Enter' && event.shiftKey) return;

  const controls = [...event.currentTarget.querySelectorAll('input:not([readonly]), textarea, button[type="submit"]')];
  const currentIndex = controls.indexOf(event.target);
  if (currentIndex < 0) return;

  event.preventDefault();
  const nextIndex = currentIndex + (event.key === 'Enter' ? 1 : -1);
  controls[nextIndex]?.focus();
}
</script>

<template>
  <div class="receipt-view">
    <header class="page-heading no-print">
      <div><span class="eyebrow">FINANCEIRO / DOCUMENTOS</span><h1>09. Recibo</h1><p>Preencha os dados do pagamento e imprima o comprovante.</p></div>
    </header>

    <div v-if="error" class="alert alert-error no-print" role="alert">{{ error }}</div>

    <div class="receipt-workspace">
      <form class="receipt-paper receipt-form" @submit.prevent="printReceipt" @keydown="handleReceiptKeyboardNavigation">
        <header class="receipt-company">
          <h2>{{ empresa.nome || 'TRANSPORTE WEB' }}</h2>
          <p v-for="(line, index) in [empresa.endereco1, empresa.endereco2, empresa.endereco3, empresa.endereco4]" :key="index" v-if="line">{{ line }}</p>
          <p v-if="empresa.cnpj">CNPJ: {{ empresa.cnpj }}</p>
        </header>
        <div class="receipt-title"><span>COMPROVANTE DE PAGAMENTO</span><h2>RECIBO</h2></div>
        <div class="receipt-number"><span>Data: {{ today }}</span><strong>{{ empresa.cidade }}</strong></div>
        <div class="receipt-lines">
          <div class="receipt-line">
            <label for="receipt-payer">Recebi de</label>
            <input id="receipt-payer" v-model="form.recebiDe" type="text" autocomplete="name" required placeholder="Nome de quem efetuou o pagamento"/>
          </div>
          <div class="receipt-line receipt-line-amount">
            <label for="receipt-amount">O valor de</label>
            <div class="money-input"><span>R$</span><input id="receipt-amount" v-model="form.valor" type="text" inputmode="decimal" aria-label="Valor numérico em reais" autocomplete="off" @blur="onAmountBlur"/></div>
            <label for="receipt-amount-words">Por extenso</label>
            <input id="receipt-amount-words" :value="amountInWords" type="text" readonly aria-live="polite"/>
          </div>
          <div class="receipt-line">
            <label for="receipt-reference">Referente a</label>
            <input id="receipt-reference" v-model="form.referente" type="text" maxlength="60" placeholder="Descrição ou motivo do pagamento"/>
            <small>{{ form.referente.length }}/60</small>
          </div>
          <div class="receipt-line receipt-line-observation">
            <label for="receipt-observation">Observação</label>
            <textarea id="receipt-observation" v-model="form.observacao" rows="3" placeholder="Observações adicionais"></textarea>
          </div>
        </div>
        <p class="receipt-confirmation">Declaro, para os devidos fins, que recebi o valor acima e dou plena quitação do pagamento descrito neste recibo.</p>
        <footer class="receipt-signature"><span></span><strong>{{ empresa.nome || 'Responsável pelo recebimento' }}</strong><small>Assinatura e carimbo</small></footer>
        <div class="receipt-footer">RECIBO DE QUITAÇÃO · VIA DO PAGADOR</div>
        <button class="btn btn-primary receipt-print-button no-print" type="submit"><Printer :size="17"/> Imprimir recibo</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.receipt-view{display:flex;flex-direction:column;gap:14px}.page-heading{margin-bottom:0}.page-heading h1{margin:5px 0;font:800 24px Manrope,sans-serif;color:#17263c}.page-heading p{margin:0;color:#718096;font-size:12px}.receipt-workspace{display:grid;grid-template-columns:minmax(320px, .9fr) minmax(390px, 1fr);align-items:start;gap:18px}.receipt-form{display:grid;gap:15px;padding:22px;border-radius:8px}.receipt-form-heading{display:grid;gap:4px;padding-bottom:12px;border-bottom:1px solid #e8edf3}.receipt-form-heading span{font-size:9px;letter-spacing:.13em;font-weight:800;color:#b25132}.receipt-form-heading strong{font:700 16px Manrope,sans-serif;color:#293a51}.receipt-field{display:grid;gap:6px;color:#53647a;font-size:12px;font-weight:700}.receipt-field input,.receipt-field textarea{width:100%;min-height:40px;border:1px solid #dce3ec;border-radius:6px;padding:9px 11px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.receipt-field textarea{min-height:94px;resize:vertical}.receipt-field input:focus,.receipt-field textarea:focus{outline:2px solid #d9e8fa;border-color:#6595d2}.receipt-field input[readonly]{background:#f6f8fa;color:#57677b}.receipt-field small{justify-self:end;color:#8794a5;font-size:10px;font-weight:500}.money-input{display:flex;align-items:center;min-height:42px;border:1px solid #dce3ec;border-radius:6px;background:#fff}.money-input:focus-within{outline:2px solid #d9e8fa;border-color:#6595d2}.money-input>span{padding:0 10px;color:#64748b;font-size:12px;border-right:1px solid #e7ebf0}.money-input input{border:0;outline:0;min-height:40px;font-weight:700;font-size:15px}.receipt-print-button{justify-self:end;min-height:42px;border:0;border-radius:6px;padding:10px 15px;background:#a3462e;color:#fff;font:700 12px 'DM Sans',sans-serif;cursor:pointer}.receipt-print-button:hover{background:#863a27}.receipt-paper{position:relative;width:min(100%,148mm);min-height:210mm;margin:0 auto;padding:13mm 12mm 11mm;border:1px solid #d5d9de;background:#fff;color:#253044;box-shadow:0 8px 26px #1b355114;font-family:Georgia,'Times New Roman',serif}.receipt-company{text-align:center;padding-bottom:5mm;border-bottom:1px solid #aeb6bf}.receipt-company h2{margin:0 0 2mm;font:700 15pt 'DM Sans',sans-serif;letter-spacing:0;color:#1c2a3b}.receipt-company p{margin:1px 0;font:9pt 'DM Sans',sans-serif;color:#455365}.receipt-title{margin:8mm 0 5mm;text-align:center}.receipt-title span{font:700 7.5pt 'DM Sans',sans-serif;letter-spacing:.13em;color:#a3462e}.receipt-title h1{margin:1.5mm 0 0;font:bold 24pt Georgia,serif;letter-spacing:0;color:#17263c}.receipt-number{display:flex;justify-content:flex-end;align-items:center;gap:3mm;margin-top:-3mm;font:10pt 'DM Sans',sans-serif}.receipt-number span{color:#657286;font-size:8pt;text-transform:uppercase}.receipt-content{margin-top:8mm;font:12pt/1.75 Georgia,serif}.receipt-content>p{margin:0 0 3mm}.receipt-content strong{font-weight:700;color:#17263c}.receipt-amount{display:inline-block;margin:2mm 0 0;padding:2mm 5mm;border:1px solid #ccd3db;border-radius:2px;font:bold 16pt 'DM Sans',sans-serif;color:#17263c}.receipt-content .receipt-words{margin:1mm 0 5mm;font:italic 10pt/1.5 Georgia,serif;color:#465469}.receipt-reference{margin-top:5mm!important}.receipt-observation{margin-top:7mm;padding:3mm 0 0;border-top:1px solid #dce1e6;font:10pt/1.5 'DM Sans',sans-serif;overflow-wrap:anywhere}.receipt-observation span{display:block;font-size:7.5pt;text-transform:uppercase;letter-spacing:.08em;font-weight:700;color:#718096}.receipt-observation p{min-height:12mm;margin:1mm 0 0;white-space:pre-wrap}.empty-observation i{display:block;height:12mm}.receipt-confirmation{margin:8mm 0 0;font:10pt/1.5 Georgia,serif}.receipt-date{margin:6mm 0 0;text-align:right;font:10pt 'DM Sans',sans-serif}.receipt-signature{display:grid;justify-items:center;gap:1mm;margin:17mm auto 0;width:75%;text-align:center;font-family:'DM Sans',sans-serif}.receipt-signature>span{width:100%;border-top:1px solid #526071}.receipt-signature strong{font-size:9pt;color:#293a51}.receipt-signature small{font-size:7.5pt;color:#718096}.receipt-footer{position:absolute;right:12mm;bottom:6mm;left:12mm;padding-top:2mm;border-top:1px solid #e0e4e9;text-align:center;color:#8a95a3;font:700 6.5pt 'DM Sans',sans-serif;letter-spacing:.09em}
@page receipt-page{size:148mm 210mm;margin:0}
@media(max-width:980px){.receipt-workspace{grid-template-columns:minmax(0,1fr)}.receipt-paper{grid-row:1;width:min(100%,148mm)}}
@media(max-width:520px){.receipt-workspace{gap:12px}.receipt-form{padding:16px}.receipt-paper{min-height:0;padding:9mm 8mm 13mm}.receipt-title{margin:6mm 0 4mm}.receipt-content{margin-top:6mm;font-size:11pt}.receipt-signature{margin-top:12mm}.receipt-footer{right:8mm;left:8mm}}
@media print{
  @page receipt-page{size:148mm 210mm;margin:0}
  :global(html:has(.receipt-paper)),:global(body:has(.receipt-paper)){width:148mm!important;min-width:0!important;margin:0!important;background:#fff!important}
  :global(.shell:has(.receipt-paper) .sidebar),:global(.shell:has(.receipt-paper) .topbar),:global(.shell:has(.receipt-paper) .scrim){display:none!important}
  :global(.shell:has(.receipt-paper)),:global(.shell:has(.receipt-paper) .main){min-height:0!important;margin:0!important}
  :global(.content:has(.receipt-paper)){max-width:none!important;margin:0!important;padding:0!important}
  .receipt-view{display:block!important}.no-print{display:none!important}.receipt-workspace{display:block!important}.receipt-paper{page:receipt-page;width:148mm;height:210mm;min-height:210mm;margin:0;padding:13mm 12mm 11mm;border:0;box-shadow:none;break-inside:avoid}
}
.receipt-workspace{display:block}.receipt-paper{display:flex;flex-direction:column;gap:12px;max-width:760px;min-height:0;padding:24px;border:2px solid #6f7782;border-radius:4px;box-shadow:0 2px 8px #17263c12}.receipt-company{padding-bottom:10px;border-bottom:2px solid #293a51;text-align:center}.receipt-title{margin:0;text-align:center}.receipt-title h2{margin:3px 0 0;font-size:21px;letter-spacing:0;color:#17263c}.receipt-number{display:flex;justify-content:space-between;gap:12px;margin:0;font-size:11px}.receipt-lines{display:grid;gap:6px}.receipt-line{display:flex;align-items:center;gap:8px;min-height:49px;padding:7px 9px;border:2px solid #8a929c;border-radius:3px;color:#293a51;font-size:12px}.receipt-line>label{flex:0 0 auto;font-weight:800;white-space:nowrap}.receipt-line>input,.receipt-line textarea{flex:1;min-width:0;min-height:32px;padding:5px 7px;border:1px solid #cbd1d8;border-radius:2px;background:#fff;color:#26364b;font:13px 'DM Sans',sans-serif}.receipt-line input:focus,.receipt-line textarea:focus{outline:2px solid #d9e8fa;border-color:#6595d2}.receipt-line input[readonly]{background:#f6f8fa}.receipt-line small{flex:0 0 auto;color:#718096;font-size:10px;font-weight:500}.receipt-line-amount{flex-wrap:wrap}.receipt-line-amount>.money-input{flex:0 0 145px;min-width:120px}.receipt-line-amount>.money-input input{min-width:0;min-height:31px;padding:4px 6px;border:0;font-size:14px}.receipt-line-amount>input[readonly]{flex:1 1 190px}.receipt-line-observation{align-items:flex-start}.receipt-line-observation textarea{min-height:66px;resize:vertical}.receipt-confirmation{margin:2px 0 0;color:#293a51;font-size:12px;line-height:1.55}.receipt-signature{display:grid;justify-items:center;gap:4px;margin:auto auto 0;padding-top:24px;text-align:center}.receipt-signature>span{width:72%;border-top:1px solid #293a51}.receipt-signature strong{font-size:12px}.receipt-signature small{font-size:10px;color:#718096}.receipt-footer{margin-top:5px;padding-top:7px;border-top:1px solid #cbd1d8;text-align:center;font-size:9px;font-weight:800;letter-spacing:.08em;color:#53647a}.receipt-print-button{align-self:flex-end;margin-top:4px}.page-heading h1{letter-spacing:0}
@media(max-width:600px){.receipt-paper{padding:16px}.receipt-line{flex-wrap:wrap}.receipt-line-amount>.money-input{flex:1 1 130px}.receipt-line-amount>label:nth-of-type(2){flex:0 0 auto}}
@media print{.receipt-paper{gap:8px;max-width:none;padding:11mm 10mm!important;border:1.5px solid #333!important;border-radius:0;box-shadow:none}.receipt-company{padding-bottom:7px}.receipt-lines{gap:4px}.receipt-line{min-height:39px;padding:5px 7px;border:1.5px solid #555}.receipt-line>input,.receipt-line textarea{border:0;background:transparent;color:#111}.receipt-line input[readonly]{background:transparent}.receipt-line-observation textarea{min-height:48px;resize:none}.receipt-confirmation{font-size:10pt}.receipt-signature{padding-top:15mm}.receipt-footer{color:#333}}
.receipt-footer{position:static}
@media print{.receipt-line-amount{gap:4px;flex-wrap:nowrap}.receipt-line-amount>.money-input{flex:0 0 100px;min-width:0}.receipt-line-amount>input[readonly]{flex:1 1 0;min-width:0}.receipt-line-amount>label{font-size:10px}}
@page receipt-page{size:A4 portrait;margin:0}
@media print{
  :global(html:has(.receipt-paper)),:global(body:has(.receipt-paper)){width:210mm!important;min-width:0!important}
  .receipt-paper{width:210mm!important;height:148.5mm!important;min-height:148.5mm!important;max-width:none!important;margin:0!important;padding:6mm 9mm!important;gap:4px!important;border:1.5px solid #333!important}
  .receipt-company{padding-bottom:2mm}.receipt-company p{margin:1px 0;font-size:8pt;line-height:1.15}.receipt-company h2{margin:0 0 2px;font-size:13pt}
  .receipt-title span{font-size:8pt}.receipt-title h2{margin:0;font-size:16pt}.receipt-number{font-size:9pt}
  .receipt-lines{gap:2px}.receipt-line{min-height:29px;padding:3px 6px;font-size:9pt}.receipt-line>input,.receipt-line textarea{min-height:21px;padding:2px 4px;font-size:9pt}.receipt-line-observation textarea{min-height:32px}.receipt-line-amount>.money-input{flex-basis:100px}.receipt-line-amount>.money-input input{min-height:21px;font-size:9pt}
  .receipt-confirmation{margin:0;font-size:9pt;line-height:1.2}.receipt-signature{padding-top:4mm}.receipt-signature>span{width:55%}.receipt-signature strong{font-size:9pt}.receipt-signature small{font-size:8pt}.receipt-footer{margin-top:0;padding-top:2px;font-size:7pt}
}
.receipt-paper{gap:20px}.receipt-title span{font-size:11px}.receipt-number{font-size:13px}.receipt-lines{gap:13px}.receipt-line{min-height:62px;gap:13px;padding:11px 13px;font-size:14px}.receipt-line:not(.receipt-line-amount)>label{flex-basis:110px}.receipt-line>input,.receipt-line textarea{min-height:40px;padding:8px 10px;font-size:15px}.receipt-line input[readonly]{font-size:14px}.receipt-line small{font-size:12px}.receipt-line-observation textarea{min-height:76px}.receipt-line-amount>.money-input{flex-basis:160px}.receipt-line-amount>.money-input input{min-height:40px;font-size:16px}.receipt-confirmation{font-size:14px}.receipt-signature strong{font-size:14px}.receipt-signature small{font-size:12px}
@media print{
  .receipt-paper{gap:4mm!important;justify-content:space-between;padding:8mm 12mm!important}
  .receipt-company{padding-bottom:3mm}.receipt-company p{font-size:9.5pt;line-height:1.25}.receipt-company h2{font-size:15pt}
  .receipt-title span{font-size:10pt}.receipt-title h2{font-size:19pt}.receipt-number{font-size:11pt}
  .receipt-lines{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2mm}.receipt-line{min-height:12mm;padding:2mm 3mm;font-size:11.5pt}.receipt-line>label{font-size:11pt}.receipt-line>input,.receipt-line textarea{min-height:8mm;padding:1mm 2mm;font-size:11.5pt}.receipt-line-observation textarea{min-height:12mm}.receipt-line-amount>.money-input{flex-basis:115px}.receipt-line-amount>.money-input input{min-height:8mm;font-size:11.5pt}.receipt-line-amount>input[readonly]{font-size:11pt}
  .receipt-confirmation{font-size:11pt;line-height:1.35}.receipt-signature{padding-top:3mm}.receipt-signature strong{font-size:11pt}.receipt-signature small{font-size:9.5pt}.receipt-footer{font-size:9pt}
}
@media screen{
  .receipt-view{gap:8px}.page-heading h1{margin:0 0 3px;font-size:22px}.page-heading p{font-size:12px}
  .receipt-paper{width:100%;max-width:none;gap:6px;padding:12px 18px;border-radius:4px}
  .receipt-company{padding-bottom:5px}.receipt-company h2{margin:0 0 2px;font-size:16px}.receipt-company p{margin:1px 0;font-size:11px}
  .receipt-title span{font-size:10px}.receipt-title h2{margin:0;font-size:19px}.receipt-number{font-size:12px}
  .receipt-lines{gap:5px}.receipt-line{min-height:44px;gap:10px;padding:6px 10px;font-size:14px}.receipt-line:not(.receipt-line-amount)>label{flex-basis:125px}.receipt-line>input,.receipt-line textarea{min-height:32px;padding:5px 8px;font-size:14px}.receipt-line-observation textarea{min-height:50px}.receipt-line-amount>.money-input{flex-basis:150px}.receipt-line-amount>.money-input input{min-height:32px;font-size:15px}
  .receipt-confirmation{margin:0;font-size:13px;line-height:1.35}.receipt-signature{margin:0 auto;padding-top:6px}.receipt-signature>span{width:55%}.receipt-signature strong{font-size:13px}.receipt-signature small{font-size:11px}.receipt-footer{margin:0;padding-top:4px}.receipt-print-button{min-height:38px;padding:8px 12px}
}
@media screen and (max-height:760px){
  .receipt-view{gap:5px}.page-heading h1{font-size:20px}.page-heading p{display:none}.receipt-paper{gap:4px;padding:9px 16px}.receipt-company{padding-bottom:3px}.receipt-company h2{font-size:14px}.receipt-company p{font-size:10px}.receipt-title h2{font-size:17px}.receipt-lines{gap:4px}.receipt-line{min-height:40px;padding:4px 8px}.receipt-line-observation textarea{min-height:42px}.receipt-confirmation{font-size:12px}.receipt-signature{padding-top:3px}.receipt-footer{padding-top:2px}.receipt-print-button{min-height:34px;padding:6px 10px}
}
</style>