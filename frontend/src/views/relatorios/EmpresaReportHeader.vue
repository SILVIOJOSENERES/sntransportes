<script setup>
defineProps({
  lines: { type: Array, default: () => [] },
});
</script>

<template>
  <header v-if="lines.length" class="company-report-address" aria-label="Endereço da empresa">
    <div v-for="(line, index) in lines" v-if="line" :key="index" :class="`company-report-address-line-${index + 1}`">{{ line }}</div>
  </header>
</template>

<style scoped>
.company-report-address {
  display: grid;
  justify-items: center;
  gap: 0;
  margin: 0 auto 3mm;
  color: #111;
  font-size: 8pt;
  line-height: 1.05;
  text-align: center;
}
.company-report-address-line-1 { font-size: 13pt; font-weight: 700; }
.company-report-address-line-2 { font-size: 10pt; }
.company-report-address-line-3 { font-size: 9pt; }
.company-report-address-line-4 { font-size: 8pt; }
</style>