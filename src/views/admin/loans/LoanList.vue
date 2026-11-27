<template>
  <ion-page>
    <ion-content class="ion-padding">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h2>Manajemen Pinjaman</h2>
          <p>Pantau seluruh pengajuan dan pinjaman aktif anggota koperasi.</p>
        </div>

        <ion-button fill="outline" size="small" :disabled="loading" @click="loadLoans">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat daftar pinjaman...</p>
      </div>

      <!-- Error -->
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
                  <p>Aktif / Cair</p>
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
                  <p>Menunggu</p>
                  <h2>{{ pendingCount }}</h2>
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

        <!-- Filter & Search -->
        <ion-card>
          <ion-card-content>
            <ion-searchbar
              v-model="search"
              placeholder="Cari nomor pinjaman atau nama anggota..."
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

        <!-- List -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Pinjaman</ion-card-title>
            <ion-card-subtitle>
              Menampilkan {{ filteredLoans.length }} dari {{ loans.length }} pinjaman
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="filteredLoans.length === 0" class="empty-text">
              Tidak ada pinjaman yang sesuai dengan pencarian / filter.
            </div>

            <ion-list v-else lines="full">
              <ion-item
                v-for="loan in filteredLoans"
                :key="loan.id"
                button
                @click="openDetail(loan)"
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

      <!-- Detail Modal -->
      <ion-modal :is-open="detailOpen" @didDismiss="detailOpen = false">
        <ion-header>
          <ion-toolbar>
            <ion-title>Detail Pinjaman</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="detailOpen = false">Tutup</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding" v-if="selectedLoan">
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ getLoanNo(selectedLoan) }}</ion-card-title>
              <ion-card-subtitle>
                <ion-badge :color="getStatus(selectedLoan).color">
                  {{ getStatus(selectedLoan).label }}
                </ion-badge>
              </ion-card-subtitle>
            </ion-card-header>

            <ion-card-content>
              <ion-list lines="none">
                <ion-item>
                  <ion-label>
                    <p>Anggota</p>
                    <h3>{{ getMemberName(selectedLoan) }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item>
                  <ion-label>
                    <p>Nomor Anggota</p>
                    <h3>{{ selectedLoan.memberNo || selectedLoan.member?.memberNo || '-' }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item>
                  <ion-label>
                    <p>Pokok Pinjaman</p>
                    <h3>{{ formatRupiah(getPrincipal(selectedLoan)) }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item>
                  <ion-label>
                    <p>Suku Bunga</p>
                    <h3>
                      {{
                        getInterestRate(selectedLoan) != null
                          ? getInterestRate(selectedLoan) + '%'
                          : '-'
                      }}
                    </h3>
                  </ion-label>
                </ion-item>
                <ion-item>
                  <ion-label>
                    <p>Tenor</p>
                    <h3>{{ getTenor(selectedLoan) ? getTenor(selectedLoan) + ' bulan' : '-' }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item>
                  <ion-label>
                    <p>Tanggal Pengajuan</p>
                    <h3>{{ formatDate(selectedLoan.createdAt) }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item v-if="selectedLoan.disbursementDate">
                  <ion-label>
                    <p>Tanggal Pencairan</p>
                    <h3>{{ formatDate(selectedLoan.disbursementDate) }}</h3>
                  </ion-label>
                </ion-item>
                <ion-item v-if="selectedLoan.notes || selectedLoan.description">
                  <ion-label>
                    <p>Catatan</p>
                    <h3>{{ selectedLoan.notes || selectedLoan.description }}</h3>
                  </ion-label>
                </ion-item>
              </ion-list>
            </ion-card-content>
          </ion-card>
        </ion-content>
      </ion-modal>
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
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
} from '@ionic/vue'

import {
  refreshOutline,
  documentTextOutline,
  checkmarkCircleOutline,
  timeOutline,
  cashOutline,
  chevronForwardOutline,
} from 'ionicons/icons'

import { getLoans } from '../../../services/admin/loan.service'

const loans = ref([])
const loading = ref(false)
const error = ref('')

const search = ref('')
const filter = ref('ALL')

const detailOpen = ref(false)
const selectedLoan = ref(null)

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
  { label: 'Menunggu', value: 'PENDING' },
  { label: 'Disetujui', value: 'APPROVED' },
  { label: 'Dicairkan', value: 'DISBURSED' },
  { label: 'Aktif', value: 'ACTIVE' },
  { label: 'Lunas', value: 'PAID' },
  { label: 'Ditolak', value: 'REJECTED' },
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
  return STATUS_MAP[raw] || { label: raw || 'Tidak diketahui', color: 'medium' }
}

function getLoanNo(loan) {
  return loan.loanNo || loan.loanNumber || loan.code || `#${loan.id}`
}

function getMemberName(loan) {
  return loan.memberName || loan.member?.fullName || loan.member?.name || 'Anggota tidak diketahui'
}

function getPrincipal(loan) {
  return loan.principalAmount ?? loan.amount ?? loan.principal ?? 0
}

function getInterestRate(loan) {
  return loan.interestRate ?? loan.rate ?? loan.interestRateValue ?? null
}

function getTenor(loan) {
  return loan.tenor ?? loan.tenorMonths ?? loan.tenorInMonths ?? null
}

const activeCount = computed(
  () =>
    loans.value.filter((loan) => {
      const s = String(loan.status || loan.loanStatus || '').toUpperCase()
      return ['AKTIF', 'ACTIVE', 'DICAIRKAN', 'DISBURSED'].includes(s)
    }).length,
)

const pendingCount = computed(
  () =>
    loans.value.filter((loan) => {
      const s = String(loan.status || loan.loanStatus || '').toUpperCase()
      return ['DIAJUKAN', 'PENGAJUAN', 'PENDING'].includes(s)
    }).length,
)

const totalPrincipal = computed(() =>
  loans.value.reduce((sum, loan) => sum + Number(getPrincipal(loan) || 0), 0),
)

const filteredLoans = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return loans.value.filter((loan) => {
    if (filter.value !== 'ALL') {
      const s = String(loan.status || loan.loanStatus || '').toUpperCase()
      if (s !== filter.value) return false
    }
    if (!keyword) return true
    const target = `${getLoanNo(loan)} ${getMemberName(loan)}`.toLowerCase()
    return target.includes(keyword)
  })
})

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(value || 0)
}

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
  if (!value) return 'Tanggal tidak tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function openDetail(loan) {
  selectedLoan.value = loan
  detailOpen.value = true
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

onMounted(() => {
  loadLoans()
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
  font-size: 26px;
  font-weight: 700;
  margin: 5px 0;
}

.money-value {
  font-size: 20px !important;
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
    font-size: 21px;
  }
  .money-value {
    font-size: 16px !important;
  }
}
</style>
