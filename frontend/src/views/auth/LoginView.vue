<script setup>
import { ref } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import { Bus, LockKeyhole, UserRound, Palette } from 'lucide-vue-next';
import { useAuthStore } from '../../stores/auth.js';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const username = ref('');
const password = ref('');
const error = ref('');

async function submit() {
  error.value = '';
  try {
    await auth.login(username.value, password.value);
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') && !route.query.next.startsWith('//') ? route.query.next : '/';
    await router.replace(next);
  } catch (err) {
    error.value = err.message || 'Não foi possível entrar no sistema.';
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card">
      <div class="login-brand">
        <span class="login-brand-icon"><Bus :size="25" /></span>
        <div><strong>TRANSPORTE</strong><small>WEB · GESTÃO INTEGRADA</small></div>
      </div>
      <div class="login-intro">
        <span class="login-kicker">ACESSO AO SISTEMA</span>
        <h1>Acesse sua conta</h1>
        <p>Entre com o mesmo usuário e senha utilizados no sistema Django.</p>
      </div>
      <div v-if="error" class="alert alert-error" role="alert">{{ error }}</div>
      <form class="login-form" @submit.prevent="submit">
        <label for="username">Usuário</label>
        <div class="login-input"><UserRound :size="17" /><input id="username" v-model.trim="username" autocomplete="username" maxlength="150" required autofocus /></div>
        <label for="password">Senha</label>
        <div class="login-input"><LockKeyhole :size="17" /><input id="password" v-model="password" type="password" autocomplete="current-password" required /></div>
        <button class="btn btn-primary login-submit" type="submit" :disabled="auth.busy">
          {{ auth.busy ? 'Verificando...' : 'Entrar no sistema' }}
        </button>
      </form>
      <div class="login-foot">
        <p>Acesso restrito a usuários autorizados.</p>
        <RouterLink class="login-personalization" to="/sistema/personalizacao"><Palette :size="14" /> Personalizar cores</RouterLink>
      </div>
    </section>
  </main>
</template>
