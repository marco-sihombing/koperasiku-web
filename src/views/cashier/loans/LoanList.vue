<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <div>
          <h2>Daftar Pinjaman</h2>
          <p>Pilih pinjaman untuk melihat rincian angsuran dan melakukan pembayaran.</p>
        </div>

        <ion-button fill="outline" size="small" :disabled="loading" @click="loadLoans">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat daftar pinjaman...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadLoans">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <!-- Statistik -->
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary">
                    <ion-icon :icon="documentTextOutline" />
                  </div>
                  <p>Total Pinjaman</p>
                  <h2>{{ formatNumber(loans.length) }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon success">
                    <ion-icon :icon="checkmarkCircleOutline" />
                  </div>
                  <p>Aktif</p>
                  <h2>{{ activeCount }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning">
                    <ion-icon :icon="timeOutline" />
                  </div>
                  <p>Angsuran Belum Dibayar</p>
                  <h2>{{ totalUnpaidInstallments }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon danger">
                    <ion-icon :icon="cashOutline" />
                  </div>
                  <p>Total Pokok</p>
                  <h2 class="money-value">{{ formatCompactRupiah(totalPrincipal) }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <!-- Search + filter -->
        <ion-card>
          <ion-card-content>
            <ion-searchbar
              v-model="search"
              placeholder="Cari nomor pinjaman / nama anggota..."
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
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Pinjaman</ion-card-title>
            <ion-card-subtitle>
              Menampilkan {{ filteredLoans.length }} dari {{ loans.length }} pinjaman
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="filteredLoans.length === 0" class="empty-text">
              Tidak ada pinjaman yang cocok.
            </div>

            <ion-list v-else lines="full">
              <ion-item
                v-for="loan in filteredLoans"
                :key="loan.id"
                button
                @click="goDetail(loan.id)"
              >
                <ion-label>
                  <h3>{{ getLoanNo(loan) }}</h3>
                  <p>{{ getMemberName(loan) }}</p>
                  <p class="muted">
                    {{ formatDate(loan.createdAt || loan.disbursementDate) }}
                    <span v-if="getTenor(loan)"> • {{ getTenor(loan) }} bulan</span>
                    <span v-if="getInterestRate(loan)"> • {{ getInterestRate(loan) }}%</span>
                  </p>
                </ion-label>

                <div slot="end" class="loan-end">
                  <strong>{{ formatRupiah(getPrincipal(loan)) }}</strong>
                  <ion-badge :color="getStatus(loan).color">
                    {{ getStatus(loan).label }}
                  </ion-badge>
                </div>

                <ion-icon slot="end" :icon="chevronForwardOutline" class="arrow" />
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
import { useRouter } from 'vue-router'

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
  documentTextOutline,
  checkmarkCircleOutline,
  timeOutline,
  cashOutline,
  chevronForwardOutline,
} from 'ionicons/icons'

import { getLoans } from '../../../services/cashier/loan.service'

const router = useRouter()

const loans = ref([])
const loading = ref(false)
const error = ref('')

const search = ref('')
const filter = ref('ALL')

const STATUS_MAP = {
  DIAJUKAN: { label: 'Diajukan', color: 'warning' },
  PENGAJUAN: { label: 'Pengajuan', color: 'warning' },
  PENDING: { label: 'Menunggu', color: 'warning' },
  DISETUJUI: { label: 'Disetujui', color: 'primary' },
  APPROVED: { label: 'Disetujui', color: 'primary' },
  DITOLAK: { label: 'Ditolak', color: 'danger' },
  REJECTED: { label: 'Ditolak', color: 'danger' },
  DICAIRKAN: { label: 'Dicairkan', color: 'tertiary' },
  DISBURSED: { label: 'Dicairkan', color: 'tertiary' },
  AKTIF: { label: 'Aktif', color: 'success' },
  ACTIVE: { label: 'Aktif', color: 'success' },
  LUNAS: { label: 'Lunas', color: 'success' },
  PAID: { label: 'Lunas', color: 'success' },
  MACET: { label: 'Macet', color: 'danger' },
  DEFAULTED: { label: 'Macet', color: 'danger' },
}

const filterChips = [
  { label: 'Semua', value: 'ALL' },
  { label: 'Aktif', value: 'ACTIVE' },
  { label: 'Menunggu', value: 'PENDING' },
  { label: 'Lunas', value: 'PAID' },
]

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key]
  }
  return []
}

function getStatus(loan) {
  const raw = String(loan.status || loan.loanStatus || '').toUpperCase()
  return STATUS_MAP[raw] || { label: raw || '-', color: 'medium' }
}

function getLoanNo(loan) {
  return loan.loanNo || loan.loanNumber || loan.code || `#${loan.id}`
}

function getMemberName(loan) {
  return loan.memberName || loan.member?.fullName || loan.member?.name || 'Anggota'
}

function getPrincipal(loan) {
  return loan.principalAmount ?? loan.amount ?? loan.principal ?? 0
}

function getInterestRate(loan) {
  return loan.interestRate ?? loan.rate ?? null
}

function getTenor(loan) {
  return loan.tenor ?? loan.tenorMonths ?? null
}

function getInstallments(loan) {
  return Array.isArray(loan.installments) ? loan.installments : []
}

const activeCount = computed(
  () =>
    loans.value.filter((loan) => {
      const s = String(loan.status || loan.loanStatus || '').toUpperCase()
      return ['AKTIF', 'ACTIVE', 'DICAIRKAN', 'DISBURSED'].includes(s)
    }).length,
)

const totalUnpaidInstallments = computed(() =>
  loans.value.reduce(
    (sum, loan) => sum + getInstallments(loan).filter((i) => !isPaid(i)).length,
    0,
  ),
)

const totalPrincipal = computed(() =>
  loans.value.reduce((sum, loan) => sum + Number(getPrincipal(loan) || 0), 0),
)

function isPaid(inst) {
  const s = String(inst.status || '').toUpperCase()
  return ['LUNAS', 'PAID', 'SETTLED'].includes(s)
}

const filteredLoans = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return loans.value.filter((loan) => {
    if (filter.value !== 'ALL') {
      const s = String(loan.status || loan.loanStatus || '').toUpperCase()
      if (filter.value === 'ACTIVE' && !['AKTIF', 'ACTIVE', 'DICAIRKAN', 'DISBURSED'].includes(s))
        return false
      if (filter.value === 'PENDING' && !['DIAJUKAN', 'PENGAJUAN', 'PENDING'].includes(s))
        return false
      if (filter.value === 'PAID' && !['LUNAS', 'PAID'].includes(s)) return false
    }
    if (!keyword) return true
    return `${getLoanNo(loan)} ${getMemberName(loan)}`.toLowerCase().includes(keyword)
  })
})

function formatNumber(v) {
  return new Intl.NumberFormat('id-ID').format(v || 0)
}

function formatRupiah(v) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(v) || 0)
}

function formatCompactRupiah(v) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(v) || 0)
}

function formatDate(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

function goDetail(id) {
  router.push(`/cashier/loans/${id}`)
}

async function loadLoans() {
  loading.value = true
  error.value = ''
  try {
    const result = await getLoans()
    loans.value = normalizeArray(result, ['loans'])
  } catch (err) {
    error.value =
      err.response?.data?.message || 'Gagal mengambil data pinjaman. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

onMounted(loadLoans)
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
.stat-icon.warning {
  background: var(--ion-color-warning-tint);
  color: var(--ion-color-warning-shade);
}
.stat-icon.danger {
  background: var(--ion-color-danger-tint);
  color: var(--ion-color-danger);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.loan-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-left: 8px;
  text-align: right;
}

.loan-end strong {
  color: var(--ion-color-success);
  font-size: 14px;
}

.arrow {
  color: var(--ion-color-medium);
  margin-left: 6px;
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
  .stat-card h2 {
    font-size: 20px;
  }
  .money-value {
    font-size: 14px !important;
  }
}
</style>
