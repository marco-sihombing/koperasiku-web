<template>
  <ion-page>
    <ion-content class="ion-padding">
      <!-- Header -->
      <div class="dashboard-header">
        <div>
          <h2>Dashboard ADMIN</h2>
          <p>Ringkasan aktivitas dan kondisi operasional koperasi.</p>
        </div>

        <ion-button fill="outline" size="small" @click="loadDashboard">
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
          <ion-button expand="block" @click="loadDashboard"> Coba Lagi </ion-button>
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
                    <ion-icon :icon="personOutline" />
                  </div>
                  <p>Total Pengguna</p>
                  <h2>{{ formatNumber(users.length) }}</h2>
                  <small>{{ activeUsers }} akun aktif</small>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon warning">
                    <ion-icon :icon="walletOutline" />
                  </div>
                  <p>Total Saldo Kasir</p>
                  <h2 class="money-value">
                    {{ formatCompactRupiah(totalCash) }}
                  </h2>
                  <small>Saldo seluruh akun kasir</small>
                </ion-card-content>
              </ion-card>
            </ion-col>

            <ion-col size="6" size-md="3">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon danger">
                    <ion-icon :icon="cashOutline" />
                  </div>
                  <p>Jumlah Kasir</p>
                  <h2>{{ cashierCount }}</h2>
                  <small>{{ activeCashierCount }} kasir aktif</small>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <!-- Pengguna berdasarkan role -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Komposisi Pengguna</ion-card-title>
            <ion-card-subtitle> Jumlah akun berdasarkan hak akses </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-for="role in roleSummary" :key="role.code" class="role-row">
              <div class="role-info">
                <span>{{ role.label }}</span>
                <strong>{{ role.count }}</strong>
              </div>

              <ion-progress-bar
                :value="users.length ? role.count / users.length : 0"
                :color="role.color"
              />
            </div>

            <p v-if="users.length === 0" class="empty-text">Belum ada data pengguna.</p>
          </ion-card-content>
        </ion-card>

        <!-- Saldo kasir -->
        <ion-card>
          <ion-card-header>
            <ion-card-title>Ringkasan Kas Operasional</ion-card-title>
            <ion-card-subtitle>
              Saldo yang tercatat pada masing-masing akun kasir
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="cashAccounts.length === 0" class="empty-text">
              Belum ada data akun kasir.
            </div>

            <ion-list v-else>
              <ion-item v-for="account in sortedCashAccounts" :key="account.accountId">
                <ion-label>
                  <h3>{{ account.fullName }}</h3>
                  <p>{{ account.username }}</p>
                </ion-label>

                <div slot="end" class="cash-balance">
                  <strong>{{ formatRupiah(account.balance) }}</strong>
                  <ion-badge :color="account.active ? 'success' : 'medium'">
                    {{ account.active ? 'Aktif' : 'Nonaktif' }}
                  </ion-badge>
                </div>
              </ion-item>
            </ion-list>

            <div class="total-cash">
              <span>Total saldo kasir</span>
              <strong>{{ formatRupiah(totalCash) }}</strong>
            </div>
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
              <ion-item v-for="member in recentMembers" :key="member.id">
                <ion-label>
                  <h3>{{ member.fullName }}</h3>
                  <p>
                    {{ member.memberNo || 'Nomor anggota belum tersedia' }}
                  </p>
                  <p>{{ formatDate(member.createdAt) }}</p>
                </ion-label>

                <ion-badge slot="end" :color="member.active ? 'success' : 'medium'">
                  {{ member.active ? 'Aktif' : 'Nonaktif' }}
                </ion-badge>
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
  IonProgressBar,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
} from '@ionic/vue'

import {
  peopleOutline,
  personOutline,
  walletOutline,
  cashOutline,
  refreshOutline,
} from 'ionicons/icons'

import { getMembers } from '../../services/admin/member.service'

import { getUsers } from '../../services/admin/user.service'

import { getCashAccounts } from '../../services/admin/cash.service'

const members = ref([])
const users = ref([])
const cashAccounts = ref([])

const loading = ref(false)
const error = ref('')

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result

  if (Array.isArray(result?.data)) return result.data

  for (const key of keys) {
    if (Array.isArray(result?.[key])) {
      return result[key]
    }
  }

  return []
}

const activeMembers = computed(
  () => members.value.filter((member) => member.active === true).length,
)

const activeUsers = computed(() => users.value.filter((user) => user.active === true).length)

const cashierUsers = computed(() => users.value.filter((user) => user.roleCode === 'KASIR'))

const cashierCount = computed(() => cashierUsers.value.length)

const activeCashierCount = computed(
  () => cashierUsers.value.filter((user) => user.active === true).length,
)

const totalCash = computed(() =>
  cashAccounts.value.reduce((total, account) => total + Number(account.balance || 0), 0),
)

const roleSummary = computed(() => [
  {
    code: 'ADMIN',
    label: 'Administrator',
    count: users.value.filter((user) => user.roleCode === 'ADMIN').length,
    color: 'danger',
  },
  {
    code: 'KASIR',
    label: 'Kasir',
    count: users.value.filter((user) => user.roleCode === 'KASIR').length,
    color: 'primary',
  },
  {
    code: 'PEGAWAI',
    label: 'Pegawai',
    count: users.value.filter((user) => user.roleCode === 'PEGAWAI').length,
    color: 'success',
  },
])

const sortedCashAccounts = computed(() =>
  [...cashAccounts.value].sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0)),
)

const recentMembers = computed(() =>
  [...members.value]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5),
)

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

  if (Number.isNaN(date.getTime())) {
    return 'Tanggal tidak tersedia'
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

async function loadDashboard() {
  loading.value = true
  error.value = ''

  try {
    const [memberResult, userResult, cashResult] = await Promise.all([
      getMembers(),
      getUsers(),
      getCashAccounts(),
    ])

    members.value = normalizeArray(memberResult, ['members'])
    users.value = normalizeArray(userResult, ['users'])
    cashAccounts.value = normalizeArray(cashResult, ['accounts', 'cashAccounts'])
  } catch (err) {
    error.value =
      err.response?.data?.message || 'Gagal mengambil data dashboard. Periksa koneksi backend.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})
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

.role-row {
  margin-bottom: 18px;
}

.role-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.cash-balance {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  text-align: right;
}

.cash-balance strong {
  color: var(--ion-color-success);
  font-size: 14px;
}

.total-cash {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border-top: 1px solid var(--ion-color-light);
  margin-top: 12px;
  padding-top: 16px;
  font-weight: 600;
}

.total-cash strong {
  color: var(--ion-color-success);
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
    font-size: 17px !important;
  }

  .total-cash {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
