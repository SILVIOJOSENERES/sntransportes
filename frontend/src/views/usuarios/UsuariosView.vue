<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { KeyRound, Plus, RefreshCw, Pencil, Save, Trash2, Users, X } from 'lucide-vue-next';
import { authApi, usuariosApi } from '../../services/api.js';
import { useAuthStore } from '../../stores/auth.js';

const auth = useAuthStore();
const users = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const formError = ref('');
const notice = ref('');
const dialogOpen = ref(false);
const passwordDialog = ref(false);
const passwordSaving = ref(false);
const passwordError = ref('');
const editingId = ref(null);
const form = reactive({ username: '', firstName: '', lastName: '', email: '', password: '', isActive: true, profile: 'usuario' });
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' });
const canManageUsers = computed(() => Boolean(auth.user?.isSuperuser));
const profileOptions = computed(() => {
  const options = [
    { value: 'usuario', label: 'Usuário' },
    { value: 'equipe', label: 'Equipe autorizada' },
    { value: 'superusuario', label: 'Superusuário' },
  ];
  return auth.user?.isSuperuser ? options : options.filter((option) => option.value === form.profile);
});

function resetForm() {
  Object.assign(form, { username: '', firstName: '', lastName: '', email: '', password: '', isActive: true, profile: 'usuario' });
}

async function loadUsers() {
  loading.value = true;
  error.value = '';
  try { users.value = await usuariosApi.list(); }
  catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}

function openCreate() {
  editingId.value = null;
  resetForm();
  formError.value = '';
  dialogOpen.value = true;
}

function openEdit(user) {
  editingId.value = user.id;
  Object.assign(form, {
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    password: '',
    isActive: user.isActive,
    profile: user.profile,
  });
  formError.value = '';
  dialogOpen.value = true;
}

async function save() {
  formError.value = '';
  const password = form.password;
  if (!editingId.value && password.length < 8) {
    formError.value = 'A senha deve ter pelo menos 8 caracteres.';
    return;
  }
  if (password && password.length < 8) {
    formError.value = 'A nova senha deve ter pelo menos 8 caracteres.';
    return;
  }

  saving.value = true;
  try {
    const payload = {
      username: form.username,
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      isActive: form.isActive,
      profile: form.profile,
      ...(password ? { password } : {}),
    };
    if (editingId.value) {
      await usuariosApi.update(editingId.value, payload);
      notice.value = 'Usuário atualizado.';
    } else {
      await usuariosApi.create(payload);
      notice.value = 'Usuário criado.';
    }
    dialogOpen.value = false;
    await loadUsers();
  } catch (err) { formError.value = err.message; }
  finally { saving.value = false; }
}

async function removeUser(user) {
  if (!window.confirm(`Excluir o usuário ${user.username}? Esta ação não pode ser desfeita.`)) return;
  error.value = '';
  notice.value = '';
  try {
    await usuariosApi.remove(user.id);
    notice.value = 'Usuário excluído.';
    await loadUsers();
  } catch (err) { error.value = err.message; }
}

function openPasswordDialog() {
  Object.assign(passwordForm, { currentPassword: '', newPassword: '', confirmPassword: '' });
  passwordError.value = '';
  passwordDialog.value = true;
}

async function changeOwnPassword() {
  passwordError.value = '';
  if (!passwordForm.currentPassword) {
    passwordError.value = 'Informe a senha atual.';
    return;
  }
  if (passwordForm.newPassword.length < 8) {
    passwordError.value = 'A nova senha deve ter pelo menos 8 caracteres.';
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = 'A confirmação da nova senha não confere.';
    return;
  }

  passwordSaving.value = true;
  try {
    const result = await authApi.changePassword(passwordForm);
    notice.value = result.message;
    passwordDialog.value = false;
    Object.assign(passwordForm, { currentPassword: '', newPassword: '', confirmPassword: '' });
  } catch (err) { passwordError.value = err.message; }
  finally { passwordSaving.value = false; }
}

function navigateFields(event) {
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

function role(user) {
  if (user.isSuperuser) return 'Superusuário';
  if (user.isStaff) return 'Equipe autorizada';
  return 'Usuário';
}

onMounted(loadUsers);
</script>

<template>
  <div class="page-heading">
    <div><div class="eyebrow">CADASTROS</div><h1>Usuários</h1><p>Contas com acesso ao sistema.</p></div>
    <button v-if="canManageUsers" class="btn btn-primary" @click="openCreate"><Plus :size="17"/> Novo usuário</button>
  </div>

  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="notice" class="alert alert-success">{{ notice }}</div>

  <section class="panel user-panel">
    <div class="panel-header">
      <div><h2><Users :size="17"/> Usuários cadastrados</h2><p>{{ users.length }} conta(s)</p></div>
      <button class="btn btn-ghost" :disabled="loading" @click="loadUsers"><RefreshCw :size="16"/> Atualizar</button>
    </div>
    <div class="table-container cadastro-list">
      <table class="data-table">
        <thead><tr><th>Usuário</th><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th class="align-right">Ações</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="6" class="empty-state">Carregando usuários...</td></tr>
          <tr v-else-if="!users.length"><td colspan="6" class="empty-state">Nenhum usuário cadastrado.</td></tr>
          <tr v-for="user in users" v-else :key="user.id">
            <td class="code">{{ user.username }}</td>
            <td>{{ [user.firstName, user.lastName].filter(Boolean).join(' ') || '—' }}</td>
            <td>{{ user.email || '—' }}</td>
            <td>{{ role(user) }}</td>
            <td><span class="user-status" :class="user.isActive ? 'active' : 'inactive'">{{ user.isActive ? 'Ativo' : 'Inativo' }}</span></td>
            <td class="row-actions">
              <button v-if="user.id === auth.user?.id" class="icon-button" title="Alterar minha senha" aria-label="Alterar minha senha" @click="openPasswordDialog"><KeyRound :size="16"/></button>
              <template v-if="canManageUsers">
                <button class="icon-button" title="Editar usuário" :aria-label="`Editar ${user.username}`" @click="openEdit(user)"><Pencil :size="16"/></button>
                <button class="icon-button danger" :title="user.id === auth.user?.id ? 'Não é possível excluir a própria conta' : 'Excluir usuário'" :aria-label="`Excluir ${user.username}`" :disabled="user.id === auth.user?.id" @click="removeUser(user)"><Trash2 :size="16"/></button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <div v-if="dialogOpen" class="user-dialog-backdrop" @click.self="dialogOpen=false">
    <section class="user-dialog" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title">
      <header><div><h2 id="user-dialog-title">{{ editingId ? 'Editar usuário' : 'Novo usuário' }}</h2><p>{{ editingId ? 'Atualize os dados da conta.' : 'Crie uma conta para acessar o sistema.' }}</p></div><button class="icon-button" title="Fechar" aria-label="Fechar" @click="dialogOpen=false"><X :size="18"/></button></header>
      <form @submit.prevent="save" @keydown="navigateFields">
        <label>Nome de usuário<input v-model.trim="form.username" autocomplete="off" maxlength="150" required/></label>
        <div class="user-name-fields">
          <label>Nome<input v-model.trim="form.firstName" maxlength="150" autocomplete="given-name"/></label>
          <label>Sobrenome<input v-model.trim="form.lastName" maxlength="150" autocomplete="family-name"/></label>
        </div>
        <label>E-mail<input v-model.trim="form.email" type="email" maxlength="254" autocomplete="email"/></label>
        <label>Senha<input v-model="form.password" type="password" autocomplete="new-password" :required="!editingId" minlength="8" maxlength="1024"/><small v-if="editingId">Deixe em branco para manter a senha atual.</small></label>
        <label>Perfil de usuário<select v-model="form.profile" :disabled="!auth.user?.isSuperuser || editingId === auth.user?.id"><option v-for="profile in profileOptions" :key="profile.value" :value="profile.value">{{ profile.label }}</option></select></label>
        <label class="user-active-toggle"><input v-model="form.isActive" type="checkbox"/> Conta ativa</label>
        <div v-if="formError" class="alert alert-error">{{ formError }}</div>
        <footer><button class="btn btn-secondary" type="button" @click="dialogOpen=false">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="saving"><Save :size="16"/> {{ saving ? 'Salvando...' : 'Salvar usuário' }}</button></footer>
      </form>
    </section>
  </div>

  <div v-if="passwordDialog" class="user-dialog-backdrop" @click.self="passwordDialog=false">
    <section class="user-dialog" role="dialog" aria-modal="true" aria-labelledby="password-dialog-title">
      <header><div><h2 id="password-dialog-title">Alterar minha senha</h2><p>Confirme a senha atual e digite a nova senha duas vezes.</p></div><button class="icon-button" title="Fechar" aria-label="Fechar" @click="passwordDialog=false"><X :size="18"/></button></header>
      <form @submit.prevent="changeOwnPassword" @keydown="navigateFields">
        <label>Senha atual<input v-model="passwordForm.currentPassword" type="password" autocomplete="current-password" maxlength="1024" required/></label>
        <label>Nova senha<input v-model="passwordForm.newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="1024" required/><small>A senha deve ter pelo menos 8 caracteres.</small></label>
        <label>Confirme a nova senha<input v-model="passwordForm.confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="1024" required/></label>
        <div v-if="passwordError" class="alert alert-error">{{ passwordError }}</div>
        <footer><button class="btn btn-secondary" type="button" @click="passwordDialog=false">Cancelar</button><button class="btn btn-primary" type="submit" :disabled="passwordSaving"><Save :size="16"/> {{ passwordSaving ? 'Salvando...' : 'Alterar senha' }}</button></footer>
      </form>
    </section>
  </div>
</template>

<style scoped>
.user-panel { overflow: hidden; }
.user-panel .panel-header h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 15px; }
.user-panel .panel-header p { margin: 0; color: #718096; font-size: 11px; }
.row-actions { display: flex; justify-content: flex-end; }
.user-status { display: inline-flex; padding: 3px 8px; border-radius: 12px; font-size: 10px; font-weight: 700; }
.user-status.active { color: #176b3a; background: #eaf8f0; }
.user-status.inactive { color: #8b3a31; background: #fff1f0; }
.user-dialog-backdrop { position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; padding: 16px; background: #10182880; }
.user-dialog { width: min(100%, 560px); max-height: min(90vh, 760px); overflow: auto; border-radius: 10px; background: #fff; box-shadow: 0 20px 60px #10182840; }
.user-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 18px 20px; border-bottom: 1px solid #e8edf3; }
.user-dialog h2 { margin: 0; font: 700 17px Manrope, sans-serif; color: #25354b; }
.user-dialog header p { margin: 4px 0 0; color: #718096; font-size: 12px; }
.user-dialog form { display: grid; gap: 12px; padding: 20px; }
.user-dialog form > label, .user-name-fields label { display: grid; gap: 5px; color: #53647a; font-size: 11px; font-weight: 600; }
.user-dialog input:not([type="checkbox"]) { min-height: 39px; width: 100%; border: 1px solid #dce3ec; border-radius: 7px; padding: 8px 10px; color: #26364b; font: 13px 'DM Sans', sans-serif; }
.user-dialog select { min-height: 39px; width: 100%; border: 1px solid #dce3ec; border-radius: 7px; padding: 8px 10px; color: #26364b; background: #fff; font: 13px 'DM Sans', sans-serif; }
.user-dialog small { color: #718096; font-size: 10px; font-weight: 400; }
.user-name-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.user-active-toggle { display: flex !important; align-items: center; gap: 8px !important; }
.user-active-toggle input { width: 16px; height: 16px; accent-color: #2465c5; }
.user-dialog footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
@media (max-width: 520px) { .user-name-fields { grid-template-columns: 1fr; } }
</style>