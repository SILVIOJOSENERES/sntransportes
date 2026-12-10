import { onMounted, ref } from 'vue';
import { empresaApi } from './api.js';

export function useEmpresaReportAddress() {
  const addressLines = ref([]);
  let loading = null;

  async function loadAddress() {
    if (!loading) {
      loading = empresaApi.get()
        .then(({ item }) => {
          addressLines.value = [item?.endereco1, item?.endereco2, item?.endereco3, item?.endereco4]
            .map((line) => String(line ?? '').trim())
          return addressLines.value;
        })
        .catch(() => {
          loading = null;
          return addressLines.value;
        });
    }
    return loading;
  }

  onMounted(loadAddress);

  return { addressLines, loadAddress };
}