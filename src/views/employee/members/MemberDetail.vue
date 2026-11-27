<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <ion-button fill="clear" size="small" @click="goBack">
          <ion-icon :icon="arrowBackOutline" slot="start" /> Kembali
        </ion-button>
        <div class="header-actions">
          <ion-button
            v-if="member?.active"
            fill="outline"
            color="warning"
            size="small"
            @click="confirmDeactivate"
          >
            Nonaktifkan
          </ion-button>
          <ion-button size="small" @click="goEdit">
            <ion-icon :icon="createOutline" slot="start" /> Ubah
          </ion-button>
        </div>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat detail anggota...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadAll">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else-if="member">
        <ion-card class="hero">
          <ion-card-content>
            <div class="hero-top">
              <div>
                <h2>{{ member.fullName }}</h2>
                <p>{{ member.memberNo }} • {{ member.nik }}</p>
              </div>
              <ion-badge :color="member.active ? 'success' : 'medium'">
                {{ member.active ? 'Aktif' : 'Nonaktif' }}
              </ion-badge>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header><ion-card-title>Data Pribadi</ion-card-title></ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item
                ><ion-label
                  ><p>Tempat, Tgl Lahir</p>
                  <h3>{{ member.birthPlace }}, {{ formatDate(member.birthDate) }}</h3></ion-label
                ></ion-item
              >
              <ion-item
                ><ion-label
                  ><p>Jenis Kelamin</p>
                  <h3>{{ member.gender === 'L' ? 'Laki-laki' : 'Perempuan' }}</h3></ion-label
                ></ion-item
              >
              <ion-item
                ><ion-label
                  ><p>Telepon</p>
                  <h3>{{ member.phone }}</h3></ion-label
                ></ion-item
              >
              <ion-item v-if="member.email"
                ><ion-label
                  ><p>Email</p>
                  <h3>{{ member.email }}</h3></ion-label
                ></ion-item
              >
            </ion-list>
          </ion-card-content>
        </ion-card>

        <ion-card v-for="addr in member.addresses || []" :key="addr.id || addr.addressType">
          <ion-card-header>
            <ion-card-title>Alamat {{ addr.addressType }}</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="addr">{{ addr.streetAddress }}</p>
            <p class="addr-muted">
              {{ addr.village }}, {{ addr.district }}<br />
              {{ addr.city }}, {{ addr.province }} {{ addr.postalCode }}
            </p>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Pinjaman Anggota</ion-card-title>
            <ion-card-subtitle>{{ loans.length }} pinjaman</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <div v-if="loans.length === 0" class="empty-text">Belum ada pinjaman.</div>
            <ion-list v-else lines="full">
              <ion-item v-for="loan in loans" :key="loan.id" button @click="goLoan(loan.id)">
                <ion-label>
                  <h3>{{ loan.loanNo || `#${loan.id}` }}</h3>
                  <p>Pokok: {{ formatRupiah(loan.principalAmount) }}</p>
                  <p class="muted">{{ formatDate(loan.createdAt) }}</p>
                </ion-label>
                <ion-badge slot="end" :color="statusColor(loan.status)">
                  {{ loan.status || '-' }}
                </ion-badge>
                <ion-icon slot="end" :icon="chevronForwardOutline" class="arrow" />
              </ion-item>
            </ion-list>
          </ion-card-content>
        </ion-card>
      </template>

      <ion-alert
        :is-open="alertState.open"
        header="Nonaktifkan Anggota"
        message="Anggota yang dinonaktifkan tidak dapat mengajukan pinjaman baru. Lanjutkan?"
        :buttons="alertButtons"
        @didDismiss="alertState.open = false"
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
import { ref, reactive, onMounted } from 'vue'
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

import { arrowBackOutline, createOutline, chevronForwardOutline } from 'ionicons/icons'

import {
  getMember,
  getLoansByMember,
  deactivateMember,
} from '../../../services/employee/member.service'

const route = useRoute()
const router = useRouter()

const member = ref(null)
const loans = ref([])
const loading = ref(false)
const error = ref('')
const toast = reactive({ open: false, message: '', color: 'success' })
const alertState = reactive({ open: false })

const alertButtons = [
  { text: 'Batal', role: 'cancel' },
  { text: 'Nonaktifkan', role: 'destructive', handler: performDeactivate },
]

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const k of keys) if (Array.isArray(result?.[k])) return result[k]
  return []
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

function statusColor(status) {
  const s = String(status || '').toUpperCase()
  if (['AKTIF', 'ACTIVE', 'LUNAS', 'PAID'].includes(s)) return 'success'
  if (['DITOLAK', 'REJECTED', 'MACET'].includes(s)) return 'danger'
  if (['PENDING', 'DIAJUKAN'].includes(s)) return 'warning'
  return 'medium'
}

function goBack() {
  router.push('/employee/members')
}
function goEdit() {
  router.push(`/employee/members/${route.params.id}/edit`)
}
function goLoan(id) {
  router.push(`/employee/loans/${id}`)
}

function confirmDeactivate() {
  alertState.open = true
}

async function performDeactivate() {
  try {
    await deactivateMember(route.params.id)
    toast.message = 'Anggota berhasil dinonaktifkan.'
    toast.color = 'success'
    toast.open = true
    member.value.active = false
    return true
  } catch (err) {
    toast.message = err.response?.data?.message || 'Gagal menonaktifkan anggota.'
    toast.color = 'danger'
    toast.open = true
    return false
  }
}

async function loadAll() {
  loading.value = true
  error.value = ''
  try {
    const [memberRes, loansRes] = await Promise.all([
      getMember(route.params.id),
      getLoansByMember(route.params.id),
    ])
    member.value = memberRes?.data || memberRes
    loans.value = normalizeArray(loansRes, ['loans'])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal memuat data anggota.'
  } finally {
    loading.value = false
  }
}

onMounted(loadAll)
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.header-actions {
  display: flex;
  gap: 6px;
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
.hero h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}
.hero p {
  margin: 4px 0 0;
  opacity: 0.85;
  font-size: 13px;
}

.addr {
  margin: 0 0 6px;
}
.addr-muted {
  margin: 0;
  color: var(--ion-color-medium);
  font-size: 13px;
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
