<template>
  <ion-page>
    <ion-content class="ion-padding">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h2>Manajemen Suku Bunga</h2>
          <p>Kelola daftar suku bunga pinjaman yang dapat digunakan pada produk pinjaman.</p>
        </div>

        <div class="header-actions">
          <ion-button fill="outline" size="small" :disabled="loading" @click="loadInterestRates">
            <ion-icon :icon="refreshOutline" slot="start" />
            Refresh
          </ion-button>

          <ion-button size="small" @click="openCreate">
            <ion-icon :icon="addOutline" slot="start" />
            Tambah
          </ion-button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat daftar suku bunga...</p>
      </div>

      <!-- Error -->
      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadInterestRates">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <!-- Statistik -->
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="6" size-md="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary">
                    <ion-icon :icon="pricetagOutline" />
                  </div>
                  <p>Total Suku Bunga</p>
                  <h2>{{ rates.length }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon success">
                    <ion-icon :icon="checkmarkCircleOutline" />
                  </div>
                  <p>Sedang Aktif</p>
                  <h2>{{ activeCount }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="12" size-md="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning">
                    <ion-icon :icon="trendingUpOutline" />
                  </div>
                  <p>Rata-rata</p>
                  <h2>{{ averageRate.toFixed(2) }}%</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Suku Bunga</ion-card-title>
            <ion-card-subtitle>Kode, nama, besaran, dan status suku bunga</ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="rates.length === 0" class="empty-text">
              Belum ada data suku bunga. Klik "Tambah" untuk membuat yang baru.
            </div>

            <ion-list v-else lines="full">
              <ion-item v-for="rate in rates" :key="rate.id">
                <ion-label>
                  <h3>
                    {{ rate.code }}
                    <ion-badge :color="rate.active ? 'success' : 'medium'" class="ml-8">
                      {{ rate.active ? 'Aktif' : 'Nonaktif' }}
                    </ion-badge>
                  </h3>
                  <p>{{ rate.name }}</p>
                  <p v-if="rate.description" class="muted">{{ rate.description }}</p>
                </ion-label>

                <div slot="end" class="rate-end">
                  <strong class="rate-value">{{ formatRate(rate.rate) }}</strong>
                  <div class="rate-actions">
                    <ion-button size="small" fill="clear" color="primary" @click="openEdit(rate)">
                      <ion-icon :icon="createOutline" slot="icon-only" />
                    </ion-button>
                    <ion-button
                      size="small"
                      fill="clear"
                      :color="rate.active ? 'warning' : 'success'"
                      @click="handleToggle(rate)"
                    >
                      <ion-icon
                        :icon="rate.active ? closeCircleOutline : checkmarkCircleOutline"
                        slot="icon-only"
                      />
                    </ion-button>
                    <ion-button
                      size="small"
                      fill="clear"
                      color="danger"
                      @click="confirmDelete(rate)"
                    >
                      <ion-icon :icon="trashOutline" slot="icon-only" />
                    </ion-button>
                  </div>
                </div>
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>
      </template>

      <!-- Form Modal -->
      <ion-modal :is-open="formOpen" @didDismiss="closeForm">
        <ion-header>
          <ion-toolbar>
            <ion-title>
              {{ formMode === 'create' ? 'Tambah Suku Bunga' : 'Ubah Suku Bunga' }}
            </ion-title>
            <ion-buttons slot="end">
              <ion-button @click="closeForm">Tutup</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <ion-text v-if="formError" color="danger">
            <p>{{ formError }}</p>
          </ion-text>

          <ion-item>
            <ion-label position="stacked">Kode *</ion-label>
            <ion-input v-model="form.code" placeholder="Contoh: SRG-001" maxlength="50" />
          </ion-item>

          <ion-item>
            <ion-label position="stacked">Nama *</ion-label>
            <ion-input
              v-model="form.name"
              placeholder="Contoh: Suku Bunga Reguler"
              maxlength="100"
            />
          </ion-item>

          <ion-item>
            <ion-label position="stacked">Suku Bunga (%) *</ion-label>
            <ion-input
              v-model.number="form.rate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="Contoh: 1.50"
            />
          </ion-item>

          <ion-item>
            <ion-label position="stacked">Deskripsi</ion-label>
            <ion-textarea
              v-model="form.description"
              :rows="3"
              placeholder="Keterangan tambahan (opsional)"
            />
          </ion-item>

          <ion-item v-if="formMode === 'edit'">
            <ion-label>Status Aktif</ion-label>
            <ion-toggle v-model="form.active" slot="end" />
          </ion-item>

          <div class="form-actions">
            <ion-button fill="outline" color="medium" @click="closeForm">Batal</ion-button>
            <ion-button :disabled="submitting" @click="submitForm">
              <ion-spinner v-if="submitting" name="dots" slot="start" />
              {{ formMode === 'create' ? 'Simpan' : 'Perbarui' }}
            </ion-button>
          </div>
        </ion-content>
      </ion-modal>

      <!-- Delete Alert -->
      <ion-alert
        :is-open="deleteAlert.open"
        header="Hapus Suku Bunga"
        :message="deleteAlert.message"
        :buttons="deleteAlertButtons"
        @didDismiss="deleteAlert.open = false"
      />

      <!-- Toast -->
      <ion-toast
        :is-open="toast.open"
        :message="toast.message"
        :color="toast.color"
        :duration="2500"
        @didDismiss="toast.open = false"
      />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'

import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonSpinner,
  IonText,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonInput,
  IonTextarea,
  IonToggle,
  IonAlert,
  IonToast,
} from '@ionic/vue'

import {
  refreshOutline,
  addOutline,
  pricetagOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  trendingUpOutline,
  createOutline,
  trashOutline,
} from 'ionicons/icons'

import {
  getInterestRates,
  createInterestRate,
  updateInterestRate,
  toggleInterestRate,
  deleteInterestRate,
} from '../../../services/admin/interest-rate.service'

const rates = ref([])
const loading = ref(false)
const error = ref('')

const formOpen = ref(false)
const formMode = ref('create')
const formError = ref('')
const submitting = ref(false)
const editingId = ref(null)

const form = reactive({
  code: '',
  name: '',
  rate: 0,
  description: '',
  active: true,
})

const deleteAlert = reactive({ open: false, message: '', target: null })

const toast = reactive({ open: false, message: '', color: 'success' })

const activeCount = computed(() => rates.value.filter((rate) => rate.active === true).length)

const averageRate = computed(() => {
  const active = rates.value.filter((r) => r.active === true)
  if (active.length === 0) return 0
  return active.reduce((sum, r) => sum + Number(r.rate || 0), 0) / active.length
})

const deleteAlertButtons = computed(() => [
  { text: 'Batal', role: 'cancel' },
  { text: 'Hapus', role: 'destructive', handler: performDelete },
])

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key]
  }
  return []
}

function formatRate(value) {
  const num = Number(value) || 0
  return `${num.toFixed(2)}%`
}

function showToast(message, color = 'success') {
  toast.message = message
  toast.color = color
  toast.open = true
}

async function loadInterestRates() {
  loading.value = true
  error.value = ''
  try {
    const result = await getInterestRates()
    rates.value = normalizeArray(result, ['interestRates', 'rates'])
  } catch (err) {
    error.value =
      err.response?.data?.message || 'Gagal mengambil data suku bunga. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.code = ''
  form.name = ''
  form.rate = 0
  form.description = ''
  form.active = true
  formError.value = ''
  editingId.value = null
}

function openCreate() {
  formMode.value = 'create'
  resetForm()
  formOpen.value = true
}

function openEdit(rate) {
  formMode.value = 'edit'
  editingId.value = rate.id
  form.code = rate.code || ''
  form.name = rate.name || ''
  form.rate = Number(rate.rate) || 0
  form.description = rate.description || ''
  form.active = rate.active !== false
  formError.value = ''
  formOpen.value = true
}

function closeForm() {
  formOpen.value = false
  submitting.value = false
}

function validateForm() {
  if (!form.code.trim()) return 'Kode suku bunga wajib diisi.'
  if (form.code.trim().length > 50) return 'Kode maksimal 50 karakter.'
  if (!form.name.trim()) return 'Nama suku bunga wajib diisi.'
  if (form.name.trim().length > 100) return 'Nama maksimal 100 karakter.'
  if (form.rate === '' || form.rate === null || Number.isNaN(Number(form.rate)))
    return 'Suku bunga wajib berupa angka.'
  if (form.rate < 0 || form.rate > 100) return 'Suku bunga harus antara 0.00 sampai 100.00.'
  return null
}

async function submitForm() {
  const validationError = validateForm()
  if (validationError) {
    formError.value = validationError
    return
  }

  submitting.value = true
  formError.value = ''

  const payload = {
    code: form.code.trim(),
    name: form.name.trim(),
    rate: Number(form.rate),
    description: form.description?.trim() || null,
    active: form.active,
  }

  try {
    if (formMode.value === 'create') {
      await createInterestRate(payload)
      showToast('Suku bunga berhasil ditambahkan.')
    } else {
      await updateInterestRate(editingId.value, payload)
      showToast('Suku bunga berhasil diperbarui.')
    }
    closeForm()
    await loadInterestRates()
  } catch (err) {
    formError.value =
      err.response?.data?.message || 'Gagal menyimpan suku bunga. Silakan coba lagi.'
  } finally {
    submitting.value = false
  }
}

async function handleToggle(rate) {
  try {
    await toggleInterestRate(rate.id, !rate.active)
    showToast(
      rate.active ? 'Suku bunga berhasil dinonaktifkan.' : 'Suku bunga berhasil diaktifkan.',
    )
    await loadInterestRates()
  } catch (err) {
    showToast(err.response?.data?.message || 'Gagal mengubah status suku bunga.', 'danger')
  }
}

function confirmDelete(rate) {
  deleteAlert.message = `Hapus suku bunga "${rate.name}" (${rate.code})? Tindakan ini tidak dapat dibatalkan.`
  deleteAlert.target = rate
  deleteAlert.open = true
}

async function performDelete() {
  if (!deleteAlert.target) return false
  try {
    await deleteInterestRate(deleteAlert.target.id)
    showToast('Suku bunga berhasil dihapus.')
    deleteAlert.target = null
    await loadInterestRates()
    return true
  } catch (err) {
    showToast(err.response?.data?.message || 'Gagal menghapus suku bunga.', 'danger')
    return false
  }
}

onMounted(() => {
  loadInterestRates()
})
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.page-header h2 {
  margin-bottom: 5px;
}

.page-header p {
  margin-top: 0;
  color: var(--ion-color-medium);
  max-width: 520px;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.stat-card {
  height: calc(100% - 16px);
  margin: 8px 0;
}

.stat-card ion-card-content {
  min-height: 145px;
}

.stat-card p {
  color: var(--ion-color-medium);
  font-size: 13px;
  margin: 12px 0 5px;
}

.stat-card h2 {
  font-size: 26px;
  font-weight: 700;
  margin: 5px 0;
}

.stat-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 21px;
}

.stat-icon.primary {
  background: var(--ion-color-primary-tint);
  color: var(--ion-color-primary);
}
.stat-icon.success {
  background: var(--ion-color-success-tint);
  color: var(--ion-color-success);
}
.stat-icon.warning {
  background: var(--ion-color-warning-tint);
  color: var(--ion-color-warning-shade);
}

.rate-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-left: 8px;
}

.rate-value {
  color: var(--ion-color-primary);
  font-size: 15px;
  font-weight: 700;
}

.rate-actions {
  display: flex;
  gap: 2px;
}

.muted {
  color: var(--ion-color-medium);
  font-size: 12px;
}

.ml-8 {
  margin-left: 8px;
}

.empty-text {
  color: var(--ion-color-medium);
  text-align: center;
  padding: 15px 0;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
}

@media (max-width: 576px) {
  .stat-card h2 {
    font-size: 21px;
  }

  .header-actions {
    width: 100%;
  }
}
</style>
