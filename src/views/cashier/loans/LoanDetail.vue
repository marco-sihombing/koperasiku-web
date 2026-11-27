<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <ion-button fill="clear" size="small" @click="goBack">
          <ion-icon :icon="arrowBackOutline" slot="start" />
          Kembali
        </ion-button>

        <ion-button fill="outline" size="small" :disabled="loading" @click="loadLoan">
          <ion-icon :icon="refreshOutline" slot="start" />
          Refresh
        </ion-button>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat detail pinjaman...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadLoan">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else-if="loan">
        <!-- Info Utama -->
        <ion-card class="loan-hero">
          <ion-card-content>
            <div class="hero-top">
              <div>
                <p class="hero-label">Nomor Pinjaman</p>
                <h2 class="hero-value">{{ getLoanNo(loan) }}</h2>
              </div>
              <ion-badge :color="getStatus(loan).color">
                {{ getStatus(loan).label }}
              </ion-badge>
            </div>

            <div class="hero-grid">
              <div>
                <small>Pokok</small>
                <strong>{{ formatRupiah(getPrincipal(loan)) }}</strong>
              </div>
              <div>
                <small>Bunga</small>
                <strong>{{ getInterestRate(loan) ?? '-' }}%</strong>
              </div>
              <div>
                <small>Tenor</small>
                <strong>{{ getTenor(loan) ? getTenor(loan) + ' bln' : '-' }}</strong>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <!-- Info Anggota -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Informasi Anggota</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item>
                <ion-label>
                  <p>Nama</p>
                  <h3>{{ getMemberName(loan) }}</h3>
                </ion-label>
              </ion-item>
              <ion-item>
                <ion-label>
                  <p>Nomor Anggota</p>
                  <h3>{{ loan.memberNo || loan.member?.memberNo || '-' }}</h3>
                </ion-label>
              </ion-item>
              <ion-item v-if="loan.member?.phone || loan.memberPhone">
                <ion-label>
                  <p>Telepon</p>
                  <h3>{{ loan.member?.phone || loan.memberPhone }}</h3>
                </ion-label>
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>

        <!-- Info Pinjaman -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Informasi Pinjaman</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item>
                <ion-label>
                  <p>Tanggal Pengajuan</p>
                  <h3>{{ formatDate(loan.createdAt) }}</h3>
                </ion-label>
              </ion-item>
              <ion-item v-if="loan.disbursementDate">
                <ion-label>
                  <p>Tanggal Pencairan</p>
                  <h3>{{ formatDate(loan.disbursementDate) }}</h3>
                </ion-label>
              </ion-item>
              <ion-item v-if="loan.totalAmount">
                <ion-label>
                  <p>Total Kewajiban</p>
                  <h3>{{ formatRupiah(loan.totalAmount) }}</h3>
                </ion-label>
              </ion-item>
              <ion-item v-if="loan.outstandingAmount != null">
                <ion-label>
                  <p>Sisa Kewajiban</p>
                  <h3>{{ formatRupiah(loan.outstandingAmount) }}</h3>
                </ion-label>
              </ion-item>
              <ion-item v-if="loan.notes || loan.description">
                <ion-label>
                  <p>Catatan</p>
                  <h3>{{ loan.notes || loan.description }}</h3>
                </ion-label>
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>

        <!-- Angsuran -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Angsuran</ion-card-title>
            <ion-card-subtitle>
              {{ paidCount }} dari {{ installments.length }} angsuran sudah dibayar
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="installments.length === 0" class="empty-text">Belum ada data angsuran.</div>

            <ion-list v-else lines="full">
              <ion-item v-for="inst in sortedInstallments" :key="inst.id">
                <ion-label>
                  <h3>
                    Angsuran ke-{{ getInstNo(inst) }}
                    <ion-badge :color="getInstStatus(inst).color" class="ml-8">
                      {{ getInstStatus(inst).label }}
                    </ion-badge>
                  </h3>
                  <p>Jatuh tempo: {{ formatDate(getDueDate(inst)) }}</p>
                  <p v-if="isPaid(inst)" class="muted">
                    Dibayar: {{ formatDate(getPaidDate(inst)) }}
                  </p>
                </ion-label>

                <div slot="end" class="inst-end">
                  <strong>{{ formatRupiah(getInstTotal(inst)) }}</strong>
                  <ion-button
                    v-if="!isPaid(inst)"
                    size="small"
                    color="success"
                    fill="solid"
                    @click="confirmPay(inst)"
                  >
                    Bayar
                  </ion-button>
                </div>
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>
      </template>

      <ion-alert
        :is-open="payAlert.open"
        header="Konfirmasi Pembayaran"
        :message="payAlert.message"
        :buttons="payAlertButtons"
        @didDismiss="payAlert.open = false"
      />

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
import { useRoute, useRouter } from 'vue-router'

import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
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
  IonAlert,
  IonToast,
} from '@ionic/vue'

import { arrowBackOutline, refreshOutline } from 'ionicons/icons'

import { getLoan, payInstallment } from '../../../services/cashier/loan.service'

const route = useRoute()
const router = useRouter()

const loan = ref(null)
const loading = ref(false)
const error = ref('')
const submitting = ref(false)

const toast = reactive({ open: false, message: '', color: 'success' })
const payAlert = reactive({ open: false, message: '', target: null })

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

const INST_STATUS_MAP = {
  BELUM_DIBAYAR: { label: 'Belum Dibayar', color: 'warning' },
  UNPAID: { label: 'Belum Dibayar', color: 'warning' },
  PENDING: { label: 'Belum Dibayar', color: 'warning' },
  LUNAS: { label: 'Lunas', color: 'success' },
  PAID: { label: 'Lunas', color: 'success' },
  SETTLED: { label: 'Lunas', color: 'success' },
  TERLAMBAT: { label: 'Terlambat', color: 'danger' },
  OVERDUE: { label: 'Terlambat', color: 'danger' },
}

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const key of keys) {
    if (Array.isArray(result?.[key])) return result[key]
  }
  return []
}

function getStatus(l) {
  const raw = String(l?.status || l?.loanStatus || '').toUpperCase()
  return STATUS_MAP[raw] || { label: raw || '-', color: 'medium' }
}

function getLoanNo(l) {
  return l?.loanNo || l?.loanNumber || l?.code || `#${l?.id}`
}

function getMemberName(l) {
  return l?.memberName || l?.member?.fullName || l?.member?.name || 'Anggota'
}

function getPrincipal(l) {
  return l?.principalAmount ?? l?.amount ?? l?.principal ?? 0
}

function getInterestRate(l) {
  return l?.interestRate ?? l?.rate ?? null
}

function getTenor(l) {
  return l?.tenor ?? l?.tenorMonths ?? null
}

const installments = computed(() => {
  if (!loan.value) return []
  return Array.isArray(loan.value.installments) ? loan.value.installments : []
})

const sortedInstallments = computed(() =>
  [...installments.value].sort((a, b) => getInstNo(a) - getInstNo(b)),
)

const paidCount = computed(() => installments.value.filter((i) => isPaid(i)).length)

function getInstNo(inst) {
  return Number(inst.installmentNo ?? inst.number ?? inst.sequence ?? inst.id ?? 0)
}

function getDueDate(inst) {
  return inst.dueDate ?? inst.dueAt ?? inst.maturityDate ?? null
}

function getPaidDate(inst) {
  return inst.paidDate ?? inst.paidAt ?? inst.paymentDate ?? null
}

function getInstTotal(inst) {
  if (inst.totalAmount != null) return Number(inst.totalAmount) || 0
  const principal = Number(inst.principalAmount ?? inst.principal ?? 0)
  const interest = Number(inst.interestAmount ?? inst.interest ?? 0)
  return principal + interest
}

function isPaid(inst) {
  const s = String(inst.status || '').toUpperCase()
  return ['LUNAS', 'PAID', 'SETTLED'].includes(s)
}

function getInstStatus(inst) {
  const raw = String(inst.status || '').toUpperCase()
  if (isPaid(inst)) {
    const d = getDueDate(inst)
    const p = getPaidDate(inst)
    if (d && p && new Date(p) > new Date(d)) {
      return { label: 'Lunas (Terlambat)', color: 'medium' }
    }
  }
  return INST_STATUS_MAP[raw] || { label: raw || '-', color: 'medium' }
}

const payAlertButtons = computed(() => [
  { text: 'Batal', role: 'cancel' },
  {
    text: 'Bayar Sekarang',
    role: 'confirm',
    handler: performPay,
  },
])

function showToast(message, color = 'success') {
  toast.message = message
  toast.color = color
  toast.open = true
}

function confirmPay(inst) {
  payAlert.target = inst
  payAlert.message = `Bayar angsuran ke-${getInstNo(inst)} sebesar ${formatRupiah(
    getInstTotal(inst),
  )}?\nJatuh tempo: ${formatDate(getDueDate(inst))}`
  payAlert.open = true
}

async function performPay() {
  if (!payAlert.target || !loan.value) return false
  submitting.value = true
  try {
    await payInstallment(loan.value.id, payAlert.target.id)
    showToast('Pembayaran angsuran berhasil.')
    payAlert.target = null
    await loadLoan()
    return true
  } catch (err) {
    showToast(err.response?.data?.message || 'Gagal memproses pembayaran angsuran.', 'danger')
    return false
  } finally {
    submitting.value = false
  }
}

function formatRupiah(v) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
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

function goBack() {
  router.push('/cashier/loans')
}

async function loadLoan() {
  const id = route.params.id
  if (!id) {
    error.value = 'ID pinjaman tidak valid.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await getLoan(id)
    loan.value = result?.data || result
  } catch (err) {
    error.value =
      err.response?.data?.message || 'Gagal mengambil detail pinjaman. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

onMounted(loadLoan)
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.loan-hero {
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  color: white;
  margin-bottom: 8px;
}

.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.hero-label {
  margin: 0;
  font-size: 12px;
  opacity: 0.85;
}

.hero-value {
  margin: 2px 0 0;
  font-size: 22px;
  font-weight: 700;
}

.hero-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.hero-grid small {
  display: block;
  opacity: 0.8;
  font-size: 11px;
}

.hero-grid strong {
  display: block;
  font-size: 15px;
  margin-top: 2px;
}

.inst-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  padding-left: 8px;
  text-align: right;
}

.inst-end strong {
  color: var(--ion-color-primary);
  font-size: 14px;
}

.ml-8 {
  margin-left: 8px;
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
  .hero-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
