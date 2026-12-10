<script setup>
import { ref } from "vue";
import { Check, Palette } from "lucide-vue-next";
import { themes, useThemeStore } from "../../stores/theme.js";

const themeStore = useThemeStore();
const errorMessage = ref("");

function chooseTheme(themeId) {
  errorMessage.value = "";
  try {
    themeStore.setTheme(themeId);
  } catch (error) {
    console.error("Falha ao salvar o tema selecionado:", error);
    errorMessage.value = "Não foi possível salvar a preferência neste navegador. Tente novamente.";
  }
}
</script>

<template>
  <div class="page-heading personalization-heading">
    <div>
      <span class="eyebrow">SISTEMA / APARÊNCIA</span>
      <h1>Personalização de cores</h1>
      <p>Escolha um tema para aplicar às telas, formulários e menus do sistema.</p>
    </div>
    <span class="personalization-badge"><Palette :size="16" /> 10 temas disponíveis</span>
  </div>

  <p v-if="themeStore.storageError || errorMessage" class="alert alert-error" role="alert">
    {{ errorMessage || themeStore.storageError }}
  </p>

  <section class="theme-grid" aria-label="Temas de cores">
    <button
      v-for="theme in themes"
      :key="theme.id"
      class="theme-card"
      :class="{ 'theme-card-selected': themeStore.currentTheme === theme.id }"
      :style="{
        '--swatch-primary': theme.colors.primary,
        '--swatch-sidebar': theme.colors.sidebar,
        '--swatch-soft': theme.colors.soft,
      }"
      type="button"
      :aria-pressed="themeStore.currentTheme === theme.id"
      @click="chooseTheme(theme.id)"
    >
      <span class="theme-preview" aria-hidden="true">
        <span class="theme-preview-sidebar"></span>
        <span class="theme-preview-content">
          <span class="theme-preview-topbar"></span>
          <span class="theme-preview-panel"></span>
          <span class="theme-preview-button"></span>
        </span>
      </span>
      <span class="theme-card-info">
        <span class="theme-card-title">{{ theme.name }}</span>
        <span class="theme-card-description">{{ theme.description }}</span>
      </span>
      <span class="theme-card-action">
        <Check v-if="themeStore.currentTheme === theme.id" :size="17" />
        <span v-else>Aplicar</span>
      </span>
    </button>
  </section>

  <p class="personalization-note">
    Sua escolha é salva neste navegador e será aplicada automaticamente nos próximos acessos.
  </p>
</template>
