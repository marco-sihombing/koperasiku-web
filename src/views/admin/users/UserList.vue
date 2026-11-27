<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <div>
          <h2>Manajemen Pengguna</h2>
          <p>Kelola akun administrator, kasir, dan pegawai koperasi.</p>
        </div>

        <ion-button @click="openCreateModal">
          <ion-icon :icon="addOutline" slot="start" />
          Tambah Pengguna
        </ion-button>
      </div>

      <!-- Statistik -->
      <ion-grid>
        <ion-row>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-content>
                <p>Total Pengguna</p>
                <h2>{{ users.length }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>

          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-content>
                <p>Akun Aktif</p>
                <h2>{{ activeUsers }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>

          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-content>
                <p>Kasir</p>
                <h2>{{ countRole('KASIR') }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>

          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-content>
                <p>Pegawai</p>
                <h2>{{ countRole('PEGAWAI') }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>
        </ion-row>
      </ion-grid>

      <!-- Pencarian -->
      <ion-searchbar
        v-model="search"
        placeholder="Cari username atau nama pengguna..."
        :debounce="300"
      />

      <!-- Loading -->
      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat data pengguna...</p>
      </div>

      <!-- Error -->
      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadUsers"> Coba Lagi </ion-button>
        </ion-card-content>
      </ion-card>

      <!-- Tabel pengguna -->
      <ion-card v-else>
        <ion-card-content>
          <div v-if="filteredUsers.length === 0" class="ion-text-center">
            <p>Tidak ada pengguna ditemukan.</p>
          </div>

          <ion-grid v-else>
            <ion-row class="table-header">
              <ion-col size="2">Username</ion-col>
              <ion-col size="3">Nama Lengkap</ion-col>
              <ion-col size="2">Role</ion-col>
              <ion-col size="2">Status</ion-col>
              <ion-col size="3">Aksi</ion-col>
            </ion-row>

            <ion-row v-for="user in filteredUsers" :key="user.id" class="table-row">
              <ion-col size="2">{{ user.username }}</ion-col>
              <ion-col size="3">{{ user.fullName }}</ion-col>
              <ion-col size="2">
                <ion-badge :color="roleColor(user.roleCode)">
                  {{ user.roleCode }}
                </ion-badge>
              </ion-col>
              <ion-col size="2">
                <ion-badge :color="user.active ? 'success' : 'medium'">
                  {{ user.active ? 'Aktif' : 'Nonaktif' }}
                </ion-badge>
              </ion-col>
              <ion-col size="3">
                <div class="action-buttons">
                  <ion-button
                    size="small"
                    :color="user.active ? 'warning' : 'success'"
                    :disabled="processingId === user.id"
                    @click="toggleStatus(user)"
                  >
                    {{ user.active ? 'Nonaktifkan' : 'Aktifkan' }}
                  </ion-button>

                  <ion-button
                    size="small"
                    color="danger"
                    fill="outline"
                    :disabled="processingId === user.id"
                    @click="confirmDelete(user)"
                  >
                    <ion-icon :icon="trashOutline" />
                  </ion-button>
                </div>
              </ion-col>
            </ion-row>
          </ion-grid>
        </ion-card-content>
      </ion-card>

      <!-- Modal tambah pengguna -->
      <ion-modal :is-open="showCreateModal" @didDismiss="closeCreateModal">
        <ion-header>
          <ion-toolbar>
            <ion-title>Tambah Pengguna</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="closeCreateModal"> Tutup </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <form @submit.prevent="handleCreateUser">
            <ion-item>
              <ion-input
                v-model="form.username"
                label="Username"
                label-placement="stacked"
                placeholder="Masukkan username"
                required
              />
            </ion-item>

            <ion-item>
              <ion-input
                v-model="form.fullName"
                label="Nama Lengkap"
                label-placement="stacked"
                placeholder="Masukkan nama lengkap"
                required
              />
            </ion-item>

            <ion-item>
              <ion-input
                v-model="form.password"
                type="password"
                label="Password"
                label-placement="stacked"
                placeholder="Masukkan password"
                required
              />
            </ion-item>

            <ion-item>
              <ion-select
                v-model="form.roleCode"
                label="Role Pengguna"
                label-placement="stacked"
                placeholder="Pilih role"
                interface="popover"
                required
              >
                <ion-select-option v-for="role in roles" :key="role.id" :value="role.code">
                  {{ role.name }} ({{ role.code }})
                </ion-select-option>
              </ion-select>
            </ion-item>

            <ion-button type="submit" expand="block" class="ion-margin-top" :disabled="saving">
              {{ saving ? 'Menyimpan...' : 'Simpan Pengguna' }}
            </ion-button>
          </form>
        </ion-content>
      </ion-modal>

      <!-- Toast notifikasi -->
      <ion-toast
        :is-open="toast.show"
        :message="toast.message"
        :color="toast.color"
        :duration="2500"
        @didDismiss="toast.show = false"
      />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
  IonCard,
  IonCardContent,
  IonGrid,
  IonRow,
  IonCol,
  IonSearchbar,
  IonSpinner,
  IonText,
  IonBadge,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonItem,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonToast,
} from '@ionic/vue'

import { addOutline, trashOutline } from 'ionicons/icons'

import {
  getUsers,
  createUser,
  deleteUser,
  updateUserStatus,
  getRoles,
} from '../../../services/admin/user.service'

const users = ref([])
const roles = ref([])

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const search = ref('')
const processingId = ref(null)

const showCreateModal = ref(false)

const form = ref({
  username: '',
  fullName: '',
  password: '',
  roleCode: '',
})

const toast = ref({
  show: false,
  message: '',
  color: 'success',
})

const activeUsers = computed(() => users.value.filter((user) => user.active).length)

const filteredUsers = computed(() => {
  const keyword = search.value.toLowerCase().trim()

  if (!keyword) return users.value

  return users.value.filter(
    (user) =>
      user.username?.toLowerCase().includes(keyword) ||
      user.fullName?.toLowerCase().includes(keyword) ||
      user.roleCode?.toLowerCase().includes(keyword),
  )
})

function countRole(roleCode) {
  return users.value.filter((user) => user.roleCode === roleCode).length
}

function roleColor(roleCode) {
  const colors = {
    ADMIN: 'danger',
    KASIR: 'primary',
    PEGAWAI: 'success',
  }

  return colors[roleCode] || 'medium'
}

function showMessage(message, color = 'success') {
  toast.value = {
    show: true,
    message,
    color,
  }
}

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    const [userResult, roleResult] = await Promise.all([getUsers(), getRoles()])

    users.value = Array.isArray(userResult)
      ? userResult
      : (userResult.data ?? userResult.users ?? [])

    roles.value = Array.isArray(roleResult)
      ? roleResult
      : (roleResult.data ?? roleResult.roles ?? [])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal mengambil data pengguna dari server.'
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  form.value = {
    username: '',
    fullName: '',
    password: '',
    roleCode: '',
  }

  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
}

async function handleCreateUser() {
  if (
    !form.value.username.trim() ||
    !form.value.fullName.trim() ||
    !form.value.password ||
    !form.value.roleCode
  ) {
    showMessage('Semua kolom wajib diisi.', 'warning')
    return
  }

  saving.value = true

  try {
    await createUser(form.value)

    showMessage('Pengguna berhasil ditambahkan.')
    closeCreateModal()
    await loadUsers()
  } catch (err) {
    showMessage(err.response?.data?.message || 'Gagal menambahkan pengguna.', 'danger')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(user) {
  const newStatus = !user.active

  processingId.value = user.id

  try {
    await updateUserStatus(user.id, newStatus)

    showMessage(newStatus ? 'Akun berhasil diaktifkan.' : 'Akun berhasil dinonaktifkan.')

    await loadUsers()
  } catch (err) {
    showMessage(err.response?.data?.message || 'Gagal mengubah status akun.', 'danger')
  } finally {
    processingId.value = null
  }
}

async function confirmDelete(user) {
  const confirmed = window.confirm(`Apakah Anda yakin ingin menghapus pengguna "${user.username}"?`)

  if (!confirmed) return

  processingId.value = user.id

  try {
    await deleteUser(user.id)

    showMessage('Pengguna berhasil dihapus.')
    await loadUsers()
  } catch (err) {
    showMessage(err.response?.data?.message || 'Gagal menghapus pengguna.', 'danger')
  } finally {
    processingId.value = null
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.page-header h2 {
  margin-bottom: 5px;
}

.page-header p {
  color: var(--ion-color-medium);
  margin-top: 0;
}

.table-header {
  font-weight: bold;
  border-bottom: 2px solid var(--ion-color-light);
  padding: 12px 0;
}

.table-row {
  align-items: center;
  border-bottom: 1px solid var(--ion-color-light);
  padding: 10px 0;
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

@media (max-width: 576px) {
  .table-header,
  .table-row {
    min-width: 650px;
  }

  ion-card-content {
    overflow-x: auto;
  }
}
</style>
