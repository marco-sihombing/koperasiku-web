<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <ion-button fill="clear" size="small" @click="goBack">
          <ion-icon :icon="arrowBackOutline" slot="start" /> Kembali
        </ion-button>
        <ion-button fill="outline" size="small" :disabled="loading" @click="loadLoan">
          <ion-icon :icon="refreshOutline" slot="start" /> Refresh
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
        <ion-card class="hero">
          <ion-card-content>
            <div class="hero-top">
              <div>
                <p class="hero-label">Nomor Pinjaman</p>
                <h2 class="hero-value">{{ loan.loanNo || `#${loan.id}` }}</h2>
              </div>
              <ion-badge :color="statusColor(loan.status)">{{ loan.status || '-' }}</ion-badge>
            </div>
            <div class="hero-grid">
              <div>
                <small>Pokok</small><strong>{{ formatRupiah(loan.principalAmount) }}</strong>
              </div>
              <div>
                <small>Bunga</small><strong>{{ loan.interestRateValue ?? '-' }}%</strong>
              </div>
              <div>
                <small>Tenor</small><strong>{{ loan.installmentCount }} bln</strong>
              </div>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header><ion-card-title>Informasi Anggota</ion-card-title></ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item
                ><ion-label
                  ><p>Nama</p>
                  <h3>{{ loan.memberName || loan.member?.fullName || '-' }}</h3></ion-label
                ></ion-item
              >
              <ion-item
                ><ion-label
                  ><p>Nomor Anggota</p>
                  <h3>{{ loan.memberNo || loan.member?.memberNo || '-' }}</h3></ion-label
                ></ion-item
              >
            </ion-list>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header><ion-card-title>Keuangan</ion-card-title></ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item
                ><ion-label>Total Bunga</ion-label
                ><ion-text slot="end">{{ formatRupiah(loan.totalInterest) }}</ion-text></ion-item
              >
              <ion-item
                ><ion-label>Total Kewajiban</ion-label
                ><ion-text slot="end"
                  ><strong>{{ formatRupiah(loan.totalAmount) }}</strong></ion-text
                ></ion-item
              >
              <ion-item
                ><ion-label>Angsuran / bulan</ion-label
                ><ion-text slot="end">{{
                  formatRupiah(loan.installmentAmount)
                }}</ion-text></ion-item
              >
              <ion-item
                ><ion-label>Tanggal Pengajuan</ion-label
                ><ion-text slot="end">{{ formatDate(loan.createdAt) }}</ion-text></ion-item
              >
            </ion-list>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Angsuran</ion-card-title>
            <ion-card-subtitle>{{ paidCount }} / {{ installments.length }} lunas</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <div v-if="installments.length === 0" class="empty-text">Belum ada angsuran.</div>
            <ion-list v-else lines="full">
              <ion-item v-for="inst in sortedInstallments" :key="inst.id">
                <ion-label>
                  <h3>Angsuran ke-{{ inst.installmentNumber }}</h3>
                  <p>Jatuh tempo: {{ formatDate(inst.dueDate) }}</p>
                </ion-label>
                <div slot="end" class="inst-end">
                  <strong>{{ formatRupiah(inst.amount) }}</strong>
                  <ion-badge :color="instStatusColor(inst.status)">{{
                    inst.status || '-'
                  }}</ion-badge>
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
} from '@ionic/vue'
import { arrowBackOutline, refreshOutline } from 'ionicons/icons'
import { getLoan } from '../../../services/employee/loan.service'

const route = useRoute()
const router = useRouter()

const loan = ref(null)
const loading = ref(false)
const error = ref('')

function normalizeArray(r, keys = []) {
  if (Array.isArray(r)) return r
  if (Array.isArray(r?.data)) return r.data
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k]
  return []
}

const installments = computed(() =>
  Array.isArray(loan.value?.installments) ? loan.value.installments : [],
)
const sortedInstallments = computed(() =>
  [...installments.value].sort((a, b) => (a.installmentNumber || 0) - (b.installmentNumber || 0)),
)
const paidCount = computed(
  () =>
    installments.value.filter((i) =>
      ['LUNAS', 'PAID', 'SETTLED'].includes(String(i.status || '').toUpperCase()),
    ).length,
)

function statusColor(s) {
  s = String(s || '').toUpperCase()
  if (['AKTIF', 'ACTIVE', 'LUNAS', 'PAID'].includes(s)) return 'success'
  if (['DITOLAK', 'REJECTED', 'MACET', 'DEFAULTED'].includes(s)) return 'danger'
  if (['PENDING', 'DIAJUKAN'].includes(s)) return 'warning'
  return 'medium'
}
function instStatusColor(s) {
  s = String(s || '').toUpperCase()
  if (['LUNAS', 'PAID', 'SETTLED'].includes(s)) return 'success'
  if (['TERLAMBAT', 'OVERDUE'].includes(s)) return 'danger'
  if (['PENDING', 'UNPAID'].includes(s)) return 'warning'
  return 'medium'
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
  router.push('/employee/loans')
}

async function loadLoan() {
  loading.value = true
  error.value = ''
  try {
    const res = await getLoan(route.params.id)
    loan.value = res?.data || res
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal mengambil detail pinjaman.'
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
.hero {
  background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%);
  color: white;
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
  gap: 4px;
  text-align: right;
  padding-left: 8px;
}
.inst-end strong {
  color: var(--ion-color-primary);
  font-size: 14px;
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
