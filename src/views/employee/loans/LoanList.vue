<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <div>
          <h2>Daftar Pinjaman</h2>
          <p>Lihat dan ajukan pinjaman untuk anggota.</p>
        </div>
        <div class="header-actions">
          <ion-button fill="outline" size="small" :disabled="loading" @click="loadLoans">
            <ion-icon :icon="refreshOutline" slot="start" /> Refresh
          </ion-button>
          <ion-button size="small" @click="goCreate">
            <ion-icon :icon="addOutline" slot="start" /> Ajukan Pinjaman
          </ion-button>
        </div>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat pinjaman...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadLoans">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary"><ion-icon :icon="documentTextOutline" /></div>
                  <p>Total</p>
                  <h2>{{ loans.length }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
            <ion-col size="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon success"><ion-icon :icon="checkmarkCircleOutline" /></div>
                  <p>Aktif</p>
                  <h2>{{ activeCount }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
            <ion-col size="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning"><ion-icon :icon="cashOutline" /></div>
                  <p>Total Pokok</p>
                  <h2 class="money-value">{{ formatCompactRupiah(totalPrincipal) }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <ion-card>
          <ion-card-content>
            <ion-searchbar
              v-model="search"
              placeholder="Cari nomor / nama anggota..."
              :debounce="300"
            />
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Pinjaman</ion-card-title>
            <ion-card-subtitle
              >{{ filteredLoans.length }} dari {{ loans.length }}</ion-card-subtitle
            >
          </ion-card-header>
          <ion-card-content>
            <div v-if="filteredLoans.length === 0" class="empty-text">Tidak ada pinjaman.</div>
            <ion-list v-else lines="full">
              <ion-item
                v-for="loan in filteredLoans"
                :key="loan.id"
                button
                @click="goDetail(loan.id)"
              >
                <ion-label>
                  <h3>{{ loan.loanNo || `#${loan.id}` }}</h3>
                  <p>{{ getMemberName(loan) }}</p>
                  <p class="muted">
                    {{ formatDate(loan.createdAt) }}
                    <span v-if="loan.installmentCount"> • {{ loan.installmentCount }} bln</span>
                  </p>
                </ion-label>
                <div slot="end" class="loan-end">
                  <strong>{{ formatRupiah(loan.principalAmount) }}</strong>
                  <ion-badge :color="statusColor(loan.status)">{{ loan.status || '-' }}</ion-badge>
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
  IonSearchbar,
} from '@ionic/vue'
import {
  refreshOutline,
  addOutline,
  documentTextOutline,
  checkmarkCircleOutline,
  cashOutline,
  chevronForwardOutline,
} from 'ionicons/icons'
import { getLoans } from '../../../services/employee/loan.service'

const router = useRouter()
const loans = ref([])
const loading = ref(false)
const error = ref('')
const search = ref('')

function normalizeArray(r, keys = []) {
  if (Array.isArray(r)) return r
  if (Array.isArray(r?.data)) return r.data
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k]
  return []
}

function getMemberName(loan) {
  return loan.memberName || loan.member?.fullName || 'Anggota'
}

function statusColor(s) {
  s = String(s || '').toUpperCase()
  if (['AKTIF', 'ACTIVE', 'LUNAS', 'PAID'].includes(s)) return 'success'
  if (['DITOLAK', 'REJECTED', 'MACET'].includes(s)) return 'danger'
  if (['PENDING', 'DIAJUKAN'].includes(s)) return 'warning'
  return 'medium'
}

const activeCount = computed(
  () =>
    loans.value.filter((l) =>
      ['AKTIF', 'ACTIVE', 'DISBURSED'].includes(String(l.status || '').toUpperCase()),
    ).length,
)

const totalPrincipal = computed(() =>
  loans.value.reduce((s, l) => s + Number(l.principalAmount || 0), 0),
)

const filteredLoans = computed(() => {
  const kw = search.value.trim().toLowerCase()
  if (!kw) return loans.value
  return loans.value.filter((l) =>
    `${l.loanNo || ''} ${getMemberName(l)}`.toLowerCase().includes(kw),
  )
})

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

function goCreate() {
  router.push('/employee/loans/create')
}
function goDetail(id) {
  router.push(`/employee/loans/${id}`)
}

async function loadLoans() {
  loading.value = true
  error.value = ''
  try {
    loans.value = normalizeArray(await getLoans(), ['loans'])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal mengambil data pinjaman.'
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
  min-height: 120px;
}
.stat-card p {
  color: var(--ion-color-medium);
  font-size: 12px;
  margin: 10px 0 4px;
}
.stat-card h2 {
  font-size: 24px;
  font-weight: 700;
  margin: 4px 0;
}
.money-value {
  font-size: 16px !important;
}
.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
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
  margin-left: 4px;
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
</style>
