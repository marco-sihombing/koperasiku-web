<template>
  <ion-page>
    <ion-content class="ion-padding">
      <!-- Header -->
      <div class="dashboard-header">
        <div>
          <h2>Dashboard PEGAWAI</h2>
          <p>Ringkasan anggota dan pinjaman yang Anda kelola.</p>
        </div>

        <ion-button fill="outline" size="small" :disabled="loading" @click="loadDashboard">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat ringkasan dashboard...</p>
      </div>

      <!-- Error -->
      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadDashboard">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <!-- Statistik utama -->
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary">
                    <ion-icon :icon="peopleOutline" />
                  </div>
                  <p>Total Anggota</p>
                  <h2>{{ formatNumber(members.length) }}</h2>
                  <small>{{ activeMembers }} anggota aktif</small>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon success">
                    <ion-icon :icon="documentTextOutline" />
                  </div>
                  <p>Total Pinjaman</p>
                  <h2>{{ formatNumber(loans.length) }}</h2>
                  <small>{{ activeLoans }} pinjaman aktif</small>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning">
                    <ion-icon :icon="cashOutline" />
                  </div>
                  <p>Total Pokok</p>
                  <h2 class="money-value">{{ formatCompactRupiah(totalPrincipal) }}</h2>
                  <small>Akumulasi pokok pinjaman</small>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon danger">
                    <ion-icon :icon="timeOutline" />
                  </div>
                  <p>Angsuran Belum Lunas</p>
                  <h2>{{ totalUnpaidInstallments }}</h2>
                  <small>{{ overdueInstallments }} terlambat</small>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <!-- Ringkasan status pinjaman -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Komposisi Pinjaman</ion-card-title>
            <ion-card-subtitle>Jumlah pinjaman berdasarkan status</ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-for="row in loanStatusSummary" :key="row.code" class="role-row">
              <div class="role-info">
                <span>{{ row.label }}</span>
                <strong>{{ row.count }}</strong>
              </div>

              <ion-progress-bar
                :value="loans.length ? row.count / loans.length : 0"
                :color="row.color"
              />
            </div>

            <p v-if="loans.length === 0" class="empty-text">Belum ada data pinjaman.</p>
          </ion-card-content>
        </ion-card>

        <!-- Anggota terbaru -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Anggota Terbaru</ion-card-title>
            <ion-card-subtitle>
              Lima anggota terakhir berdasarkan tanggal pendaftaran
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="recentMembers.length === 0" class="empty-text">Belum ada data anggota.</div>

            <ion-list v-else>
              <ion-item
                v-for="member in recentMembers"
                :key="member.id"
                button
                @click="goMember(member.id)"
              >
                <ion-label>
                  <h3>{{ member.fullName }}</h3>
                  <p>{{ member.memberNo || 'Nomor anggota belum tersedia' }}</p>
                  <p class="muted">{{ formatDate(member.createdAt) }}</p>
                </ion-label>

                <ion-badge slot="end" :color="member.active ? 'success' : 'medium'">
                  {{ member.active ? 'Aktif' : 'Nonaktif' }}
                </ion-badge>
                <ion-icon slot="end" :icon="chevronForwardOutline" class="arrow" />
              </ion-item>
            </ion-list>

            <div class="card-footer">
              <ion-button fill="clear" size="small" @click="goMembers">
                Lihat semua anggota
                <ion-icon :icon="arrowForwardOutline" slot="end" />
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Pinjaman terbaru -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Pinjaman Terbaru</ion-card-title>
            <ion-card-subtitle>
              Lima pinjaman terakhir berdasarkan tanggal pengajuan
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="recentLoans.length === 0" class="empty-text">Belum ada data pinjaman.</div>

            <ion-list v-else>
              <ion-item v-for="loan in recentLoans" :key="loan.id" button @click="goLoan(loan.id)">
                <ion-label>
                  <h3>{{ getLoanNo(loan) }}</h3>
                  <p>{{ getMemberName(loan) }}</p>
                  <p class="muted">{{ formatDate(loan.createdAt) }}</p>
                </ion-label>

                <div slot="end" class="loan-end">
                  <strong>{{ formatRupiah(getPrincipal(loan)) }}</strong>
                  <ion-badge :color="getStatusColor(loan.status)">
                    {{ loan.status || '-' }}
                  </ion-badge>
                </div>

                <ion-icon slot="end" :icon="chevronForwardOutline" class="arrow" />
              </ion-item>
            </ion-list>

            <div class="card-footer">
              <ion-button fill="clear" size="small" @click="goLoans">
                Lihat semua pinjaman
                <ion-icon :icon="arrowForwardOutline" slot="end" />
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Top anggota dengan pinjaman terbanyak -->
        <ion-card v-if="topBorrowers.length > 0">
          <ion-card-header>
            <ion-card-title>Anggota dengan Pinjaman Terbanyak</ion-card-title>
            <ion-card-subtitle>Berdasarkan jumlah pinjaman aktif</ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <ion-list>
              <ion-item v-for="(b, i) in topBorrowers" :key="b.memberId">
                <ion-badge slot="start" color="primary" class="rank-badge">{{ i + 1 }}</ion-badge>
                <ion-label>
                  <h3>{{ b.memberName }}</h3>
                  <p>{{ b.count }} pinjaman aktif</p>
                </ion-label>
                <ion-text slot="end" color="primary">
                  <strong>{{ formatCompactRupiah(b.total) }}</strong>
                </ion-text>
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
  IonProgressBar,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
} from '@ionic/vue'

import {
  peopleOutline,
  documentTextOutline,
  cashOutline,
  timeOutline,
  refreshOutline,
  chevronForwardOutline,
  arrowForwardOutline,
} from 'ionicons/icons'

import { getMembers } from '../../services/employee/member.service'
import { getLoans } from '../../services/employee/loan.service'

const router = useRouter()

const members = ref([])
const loans = ref([])
const loading = ref(false)
const error = ref('')

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key]
  }
  return []
}

/* =========================
 * Helpers
 * ========================= */
function getLoanNo(loan) {
  return loan.loanNo || loan.loanNumber || loan.code || `#${loan.id}`
}

function getMemberName(loan) {
  return loan.memberName || loan.member?.fullName || loan.member?.name || 'Anggota'
}

function getPrincipal(loan) {
  return loan.principalAmount ?? loan.amount ?? loan.principal ?? 0
}

function getInstallments(loan) {
  return Array.isArray(loan.installments) ? loan.installments : []
}

function isInstallmentPaid(inst) {
  const s = String(inst.status || '').toUpperCase()
  return ['LUNAS', 'PAID', 'SETTLED'].includes(s)
}

function isOverdue(inst) {
  if (isInstallmentPaid(inst)) return false
  const d = inst.dueDate || inst.dueAt
  if (!d) return false
  return new Date(d) < new Date()
}

function getStatusColor(status) {
  const s = String(status || '').toUpperCase()
  if (['AKTIF', 'ACTIVE', 'LUNAS', 'PAID'].includes(s)) return 'success'
  if (['DITOLAK', 'REJECTED', 'MACET', 'DEFAULTED'].includes(s)) return 'danger'
  if (['PENDING', 'DIAJUKAN', 'DISETUJUI', 'APPROVED'].includes(s)) return 'warning'
  if (['DICAIRKAN', 'DISBURSED'].includes(s)) return 'tertiary'
  return 'medium'
}

/* =========================
 * Derived data
 * ========================= */
const activeMembers = computed(() => members.value.filter((m) => m.active === true).length)

const activeLoans = computed(
  () =>
    loans.value.filter((l) =>
      ['AKTIF', 'ACTIVE', 'DISBURSED', 'DICAIRKAN'].includes(String(l.status || '').toUpperCase()),
    ).length,
)

const totalPrincipal = computed(() =>
  loans.value.reduce((sum, loan) => sum + Number(getPrincipal(loan) || 0), 0),
)

const totalUnpaidInstallments = computed(() =>
  loans.value.reduce(
    (sum, loan) => sum + getInstallments(loan).filter((i) => !isInstallmentPaid(i)).length,
    0,
  ),
)

const overdueInstallments = computed(() =>
  loans.value.reduce(
    (sum, loan) => sum + getInstallments(loan).filter((i) => isOverdue(i)).length,
    0,
  ),
)

const loanStatusSummary = computed(() => {
  const groups = {
    ACTIVE: { code: 'ACTIVE', label: 'Aktif', color: 'success', count: 0 },
    PENDING: { code: 'PENDING', label: 'Menunggu', color: 'warning', count: 0 },
    PAID: { code: 'PAID', label: 'Lunas', color: 'primary', count: 0 },
    REJECTED: { code: 'REJECTED', label: 'Ditolak / Macet', color: 'danger', count: 0 },
  }

  for (const loan of loans.value) {
    const s = String(loan.status || '').toUpperCase()
    if (['AKTIF', 'ACTIVE', 'DISBURSED', 'DICAIRKAN'].includes(s)) groups.ACTIVE.count++
    else if (['PENDING', 'DIAJUKAN', 'DISETUJUI', 'APPROVED'].includes(s)) groups.PENDING.count++
    else if (['LUNAS', 'PAID'].includes(s)) groups.PAID.count++
    else if (['DITOLAK', 'REJECTED', 'MACET', 'DEFAULTED'].includes(s)) groups.REJECTED.count++
  }

  return Object.values(groups)
})

const recentMembers = computed(() =>
  [...members.value]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5),
)

const recentLoans = computed(() =>
  [...loans.value]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5),
)

const topBorrowers = computed(() => {
  const map = new Map()
  for (const loan of loans.value) {
    const s = String(loan.status || '').toUpperCase()
    if (!['AKTIF', 'ACTIVE', 'DISBURSED', 'DICAIRKAN'].includes(s)) continue
    const id = loan.member?.id || loan.memberId
    const name = getMemberName(loan)
    if (!id) continue
    if (!map.has(id)) {
      map.set(id, { memberId: id, memberName: name, count: 0, total: 0 })
    }
    const entry = map.get(id)
    entry.count += 1
    entry.total += Number(getPrincipal(loan) || 0)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || b.total - a.total).slice(0, 5)
})

/* =========================
 * Formatters
 * ========================= */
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
  if (!v) return 'Tanggal tidak tersedia'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return 'Tanggal tidak tersedia'
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

/* =========================
 * Navigation
 * ========================= */
function goMember(id) {
  router.push(`/employee/members/${id}`)
}
function goMembers() {
  router.push('/employee/members')
}
function goLoan(id) {
  router.push(`/employee/loans/${id}`)
}
function goLoans() {
  router.push('/employee/loans')
}

/* =========================
 * Loader
 * ========================= */
async function loadDashboard() {
  loading.value = true
  error.value = ''
  try {
    const [memberResult, loanResult] = await Promise.all([getMembers(), getLoans()])
    members.value = normalizeArray(memberResult, ['members'])
    loans.value = normalizeArray(loanResult, ['loans'])
  } catch (err) {
    error.value =
      err.response?.data?.message || 'Gagal mengambil data dashboard. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

onMounted(loadDashboard)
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

.stat-card small {
  color: var(--ion-color-medium);
  font-size: 11px;
}

.money-value {
  font-size: 21px !important;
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
  background: #ede9fe;
  color: #7c3aed;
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

.role-row {
  margin-bottom: 18px;
}

.role-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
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

.card-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
  border-top: 1px solid var(--ion-color-light);
  padding-top: 8px;
}

.rank-badge {
  border-radius: 50%;
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  font-size: 12px;
}

@media (max-width: 576px) {
  .stat-card h2 {
    font-size: 21px;
  }

  .money-value {
    font-size: 17px !important;
  }
}
</style>
