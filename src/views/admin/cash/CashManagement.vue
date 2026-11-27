<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <div>
          <h2>Kas Operasional</h2>
          <p>Kelola saldo dan pemberian modal operasional kepada kasir.</p>
        </div>

        <ion-button @click="openTransferModal">
          <ion-icon :icon="addOutline" slot="start" />
          Berikan Modal
        </ion-button>
      </div>

      <!-- Ringkasan -->
      <ion-grid>
        <ion-row>
          <ion-col size="12" size-md="4">
            <ion-card>
              <ion-card-content>
                <p>Total Saldo Kasir</p>
                <h2>{{ formatRupiah(totalBalance) }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>

          <ion-col size="6" size-md="4">
            <ion-card>
              <ion-card-content>
                <p>Jumlah Akun Kasir</p>
                <h2>{{ cashAccounts.length }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>

          <ion-col size="6" size-md="4">
            <ion-card>
              <ion-card-content>
                <p>Kasir Aktif</p>
                <h2>{{ activeCashiers.length }}</h2>
              </ion-card-content>
            </ion-card>
          </ion-col>
        </ion-row>
      </ion-grid>

      <div class="section-header">
        <h3>Daftar Saldo Kasir</h3>
        <ion-button fill="outline" size="small" @click="loadData">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <ion-searchbar
        v-model="search"
        placeholder="Cari nama atau username kasir..."
        :debounce="300"
      />

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat data kas operasional...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadData"> Coba Lagi </ion-button>
        </ion-card-content>
      </ion-card>

      <ion-card v-else>
        <ion-card-content>
          <div v-if="filteredAccounts.length === 0" class="ion-text-center">
            <p>Belum ada akun kasir yang ditemukan.</p>
          </div>

          <ion-list v-else>
            <ion-item v-for="account in filteredAccounts" :key="account.accountId">
              <ion-label>
                <h2>{{ account.fullName }}</h2>
                <p>Username: {{ account.username }}</p>
                <p>ID Kasir: {{ account.cashierUserId }}</p>
              </ion-label>

              <div slot="end" class="balance-info">
                <strong>{{ formatRupiah(account.balance) }}</strong>
                <ion-badge :color="account.active ? 'success' : 'medium'">
                  {{ account.active ? 'Aktif' : 'Nonaktif' }}
                </ion-badge>
              </div>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <!-- Modal transfer modal -->
      <ion-modal :is-open="showTransferModal" @didDismiss="closeTransferModal">
        <ion-header>
          <ion-toolbar>
            <ion-title>Berikan Modal Operasional</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="closeTransferModal"> Tutup </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <form @submit.prevent="handleTransfer">
            <ion-item>
              <ion-select
                v-model="transferForm.cashierUserId"
                label="Pilih Kasir"
                label-placement="stacked"
                placeholder="Pilih akun kasir"
                interface="popover"
                required
              >
                <ion-select-option
                  v-for="cashier in activeCashiers"
                  :key="cashier.id"
                  :value="cashier.id"
                >
                  {{ cashier.fullName }} ({{ cashier.username }})
                </ion-select-option>
              </ion-select>
            </ion-item>

            <ion-item>
              <ion-input
                :value="formattedAmount"
                @ionInput="handleAmountInput"
                type="text"
                inputmode="numeric"
                label="Jumlah Modal (Rp)"
                label-placement="stacked"
                placeholder="Contoh: 1.000.000"
                required
              />
            </ion-item>

            <ion-item>
              <ion-input
                v-model="transferForm.referenceNo"
                label="Nomor Referensi"
                label-placement="stacked"
                placeholder="Contoh: MODAL-001"
                required
              />
            </ion-item>

            <ion-item>
              <ion-textarea
                v-model="transferForm.description"
                label="Keterangan"
                label-placement="stacked"
                placeholder="Keterangan pemberian modal"
                :rows="3"
                required
              />
            </ion-item>

            <ion-button
              type="submit"
              expand="block"
              class="ion-margin-top"
              :disabled="saving || activeCashiers.length === 0"
            >
              {{ saving ? 'Memproses...' : 'Kirim Modal' }}
            </ion-button>
          </form>
        </ion-content>
      </ion-modal>

      <ion-toast
        :is-open="toast.show"
        :message="toast.message"
        :color="toast.color"
        :duration="3000"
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
  IonList,
  IonItem,
  IonLabel,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonSelect,
  IonSelectOption,
  IonInput,
  IonTextarea,
  IonToast,
} from '@ionic/vue'

import { addOutline, refreshOutline } from 'ionicons/icons'

import { getCashAccounts, createCashTransfer } from '../../../services/admin/cash.service'

import { getUsers } from '../../../services/admin/user.service'

const cashAccounts = ref([])
const users = ref([])

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const search = ref('')

const showTransferModal = ref(false)

const transferForm = ref({
  cashierUserId: '',
  amount: '',
  referenceNo: '',
  description: '',
})

const toast = ref({
  show: false,
  message: '',
  color: 'success',
})

const activeCashiers = computed(() =>
  users.value.filter((user) => user.roleCode === 'KASIR' && user.active),
)

const totalBalance = computed(() =>
  cashAccounts.value.reduce((total, account) => total + Number(account.balance || 0), 0),
)

const filteredAccounts = computed(() => {
  const keyword = search.value.toLowerCase().trim()

  if (!keyword) return cashAccounts.value

  return cashAccounts.value.filter(
    (account) =>
      account.username?.toLowerCase().includes(keyword) ||
      account.fullName?.toLowerCase().includes(keyword),
  )
})

const formattedAmount = computed(() => {
  if (!transferForm.value.amount) return ''

  return Number(transferForm.value.amount).toLocaleString('id-ID')
})

function handleAmountInput(event) {
  const rawValue = event.target.value.replace(/\D/g, '')
  transferForm.value.amount = rawValue
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function showMessage(message, color = 'success') {
  toast.value = {
    show: true,
    message,
    color,
  }
}

async function loadData() {
  loading.value = true
  error.value = ''

  try {
    const [accountResult, userResult] = await Promise.all([getCashAccounts(), getUsers()])

    cashAccounts.value = Array.isArray(accountResult)
      ? accountResult
      : (accountResult.data ?? accountResult.accounts ?? [])

    users.value = Array.isArray(userResult)
      ? userResult
      : (userResult.data ?? userResult.users ?? [])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal mengambil data kas operasional dari server.'
  } finally {
    loading.value = false
  }
}

function openTransferModal() {
  transferForm.value = {
    cashierUserId: '',
    amount: '',
    referenceNo: '',
    description: '',
  }

  showTransferModal.value = true
}

function closeTransferModal() {
  showTransferModal.value = false
}

async function handleTransfer() {
  const amount = Number(transferForm.value.amount)

  if (
    !transferForm.value.cashierUserId ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !transferForm.value.referenceNo.trim() ||
    !transferForm.value.description.trim()
  ) {
    showMessage('Periksa kembali semua data transfer.', 'warning')
    return
  }

  const cashier = activeCashiers.value.find(
    (user) => String(user.id) === String(transferForm.value.cashierUserId),
  )

  if (!cashier) {
    showMessage('Akun kasir tidak ditemukan atau tidak aktif.', 'warning')
    return
  }

  const confirmed = window.confirm(
    `Berikan modal ${formatRupiah(amount)} kepada ${cashier.fullName}?`,
  )

  if (!confirmed) return

  saving.value = true

  try {
    await createCashTransfer({
      cashierUserId: cashier.id,
      amount,
      referenceNo: transferForm.value.referenceNo.trim(),
      description: transferForm.value.description.trim(),
    })

    showMessage('Modal operasional berhasil diberikan.')
    closeTransferModal()
    await loadData()
  } catch (err) {
    showMessage(err.response?.data?.message || 'Gagal memberikan modal operasional.', 'danger')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadData()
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
  margin-top: 0;
  color: var(--ion-color-medium);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 20px 0 10px;
}

.balance-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  text-align: right;
}

.balance-info strong {
  color: var(--ion-color-success);
  font-size: 15px;
}
</style>
