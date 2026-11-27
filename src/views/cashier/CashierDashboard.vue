<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="dashboard-header">
        <div>
          <h2>Dashboard KASIR</h2>
          <p>Saldo kas Anda dan riwayat transaksi terbaru.</p>
        </div>

        <ion-button fill="outline" size="small" :disabled="loading" @click="loadAll">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat data kasir...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadAll">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <!-- Saldo -->
        <ion-card class="balance-card">
          <ion-card-content>
            <div class="balance-top">
              <div class="balance-icon">
                <ion-icon :icon="walletOutline" />
              </div>
              <ion-badge :color="account.active ? 'success' : 'medium'">
                {{ account.active ? 'Aktif' : 'Nonaktif' }}
              </ion-badge>
            </div>

            <p class="balance-label">Saldo Kas Saya</p>
            <h2 class="balance-value">{{ formatRupiah(account.balance) }}</h2>

            <div class="balance-meta">
              <div>
                <small>Nama</small>
                <strong>{{ account.fullName || '-' }}</strong>
              </div>
              <div>
                <small>Username</small>
                <strong>{{ account.username || '-' }}</strong>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Ringkasan transaksi -->
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon success">
                    <ion-icon :icon="arrowDownOutline" />
                  </div>
                  <p>Total Masuk</p>
                  <h2 class="money-value">{{ formatCompactRupiah(totalIn) }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon danger">
                    <ion-icon :icon="arrowUpOutline" />
                  </div>
                  <p>Total Keluar</p>
                  <h2 class="money-value">{{ formatCompactRupiah(totalOut) }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary">
                    <ion-icon :icon="swapHorizontalOutline" />
                  </div>
                  <p>Jumlah Transaksi</p>
                  <h2>{{ transactions.length }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning">
                    <ion-icon :icon="timeOutline" />
                  </div>
                  <p>Transaksi Terakhir</p>
                  <h2 class="money-value">
                    {{ lastTransactionDate || '-' }}
                  </h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <!-- Transaksi -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Riwayat Transaksi Saya</ion-card-title>
            <ion-card-subtitle>
              Semua transaksi yang tercatat pada akun kas Anda
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <ion-searchbar
              v-model="search"
              placeholder="Cari referensi / deskripsi..."
              :debounce="300"
            />

            <div class="filter-row">
              <ion-chip
                v-for="chip in filterChips"
                :key="chip.value"
                :color="filter === chip.value ? 'primary' : 'medium'"
                :outline="filter !== chip.value"
                @click="filter = chip.value"
              >
                {{ chip.label }}
              </ion-chip>
            </div>

            <div v-if="filteredTransactions.length === 0" class="empty-text">
              Tidak ada transaksi yang cocok.
            </div>

            <ion-list v-else lines="full">
              <ion-item v-for="trx in filteredTransactions" :key="trx.id">
                <div slot="start" class="trx-icon" :class="isIncoming(trx) ? 'in' : 'out'">
                  <ion-icon :icon="isIncoming(trx) ? arrowDownOutline : arrowUpOutline" />
                </div>

                <ion-label>
                  <h3>
                    {{ trx.description || getTypeLabel(trx) }}
                  </h3>
                  <p class="muted">
                    {{ trx.referenceNo || '-' }}
                    <span v-if="trx.performedByUsername"> • {{ trx.performedByUsername }}</span>
                  </p>
                  <p class="muted">{{ formatDateTime(trx.createdAt) }}</p>
                </ion-label>

                <div slot="end" class="trx-end">
                  <strong :class="isIncoming(trx) ? 'money-in' : 'money-out'">
                    {{ isIncoming(trx) ? '+' : '-' }} {{ formatRupiah(trx.amount) }}
                  </strong>
                  <small>Saldo: {{ formatRupiah(trx.balanceAfter) }}</small>
                </div>
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>
      </template>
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
  IonChip,
  IonSearchbar,
} from '@ionic/vue'

import {
  refreshOutline,
  walletOutline,
  arrowDownOutline,
  arrowUpOutline,
  swapHorizontalOutline,
  timeOutline,
} from 'ionicons/icons'

import { getMyBalance, getMyTransactions } from '../../services/cashier/cash.service'

const account = ref({})
const transactions = ref([])

const loading = ref(false)
const error = ref('')

const search = ref('')
const filter = ref('ALL')

const filterChips = [
  { label: 'Semua', value: 'ALL' },
  { label: 'Masuk', value: 'IN' },
  { label: 'Keluar', value: 'OUT' },
]

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key]
  }
  return []
}

function isIncoming(trx) {
  const dir = String(trx.direction || '').toUpperCase()
  if (dir) return dir === 'IN' || dir === 'CREDIT' || dir === 'MASUK'
  const type = String(trx.transactionType || '').toUpperCase()
  return ['IN', 'CREDIT', 'DEPOSIT', 'TOPUP'].includes(type)
}

function getTypeLabel(trx) {
  const dir = isIncoming(trx) ? 'Masuk' : 'Keluar'
  return `${trx.transactionType || 'Transaksi'} • ${dir}`
}

const totalIn = computed(() =>
  transactions.value.filter((t) => isIncoming(t)).reduce((s, t) => s + Number(t.amount || 0), 0),
)

const totalOut = computed(() =>
  transactions.value.filter((t) => !isIncoming(t)).reduce((s, t) => s + Number(t.amount || 0), 0),
)

const lastTransactionDate = computed(() => {
  if (transactions.value.length === 0) return ''
  return formatDate(transactions.value[0].createdAt)
})

const filteredTransactions = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return transactions.value.filter((trx) => {
    if (filter.value === 'IN' && !isIncoming(trx)) return false
    if (filter.value === 'OUT' && isIncoming(trx)) return false
    if (!keyword) return true
    const hay = `${trx.referenceNo || ''} ${trx.description || ''} ${
      trx.transactionType || ''
    }`.toLowerCase()
    return hay.includes(keyword)
  })
})

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function formatCompactRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value) || 0)
}

function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

function formatDateTime(value) {
  if (!value) return 'Tanggal tidak tersedia'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'Tanggal tidak tersedia'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

async function loadAll() {
  loading.value = true
  error.value = ''
  try {
    const [balanceRes, trxRes] = await Promise.all([getMyBalance(), getMyTransactions()])
    account.value = balanceRes || balanceRes?.data || {}
    transactions.value = normalizeArray(trxRes, ['transactions'])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal memuat data kasir. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

onMounted(loadAll)
</script>

<style scoped>
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.dashboard-header h2 {
  margin-bottom: 5px;
}

.dashboard-header p {
  margin-top: 0;
  color: var(--ion-color-medium);
}

.balance-card {
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  color: white;
  margin-bottom: 16px;
}

.balance-card ion-card-content {
  padding: 20px;
}

.balance-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.balance-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
}

.balance-label {
  margin: 14px 0 4px;
  font-size: 13px;
  opacity: 0.85;
}

.balance-value {
  margin: 0;
  font-size: 30px;
  font-weight: 700;
}

.balance-meta {
  display: flex;
  gap: 24px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.balance-meta small {
  display: block;
  opacity: 0.8;
  font-size: 11px;
}

.balance-meta strong {
  display: block;
  font-size: 14px;
  margin-top: 2px;
}

.stat-card {
  height: calc(100% - 16px);
  margin: 8px 0;
}

.stat-card ion-card-content {
  min-height: 130px;
}

.stat-card p {
  color: var(--ion-color-medium);
  font-size: 13px;
  margin: 12px 0 5px;
}

.stat-card h2 {
  font-size: 24px;
  font-weight: 700;
  margin: 5px 0;
}

.money-value {
  font-size: 18px !important;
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
.stat-icon.danger {
  background: var(--ion-color-danger-tint);
  color: var(--ion-color-danger);
}
.stat-icon.warning {
  background: var(--ion-color-warning-tint);
  color: var(--ion-color-warning-shade);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0 10px;
}

.trx-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  margin-right: 12px;
}

.trx-icon.in {
  background: var(--ion-color-success-tint);
  color: var(--ion-color-success);
}

.trx-icon.out {
  background: var(--ion-color-danger-tint);
  color: var(--ion-color-danger);
}

.trx-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-align: right;
}

.trx-end small {
  color: var(--ion-color-medium);
  font-size: 11px;
}

.money-in {
  color: var(--ion-color-success);
  font-size: 14px;
}

.money-out {
  color: var(--ion-color-danger);
  font-size: 14px;
}

.muted {
  color: var(--ion-color-medium);
  font-size: 12px;
}

.empty-text {
  color: var(--ion-color-medium);
  text-align: center;
  padding: 15px 0;
}

@media (max-width: 576px) {
  .balance-value {
    font-size: 26px;
  }
  .stat-card h2 {
    font-size: 20px;
  }
  .money-value {
    font-size: 14px !important;
  }
}
</style>
