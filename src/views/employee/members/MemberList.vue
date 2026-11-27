<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <div>
          <h2>Manajemen Anggota</h2>
          <p>Kelola data nasabah koperasi.</p>
        </div>
        <div class="header-actions">
          <ion-button fill="outline" size="small" :disabled="loading" @click="loadMembers">
            <ion-icon :icon="refreshOutline" slot="start" /> Refresh
          </ion-button>
          <ion-button size="small" @click="goCreate">
            <ion-icon :icon="addOutline" slot="start" /> Tambah
          </ion-button>
        </div>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat data anggota...</p>
      </div>

      <ion-card v-else-if="error">
        <ion-card-content>
          <ion-text color="danger">{{ error }}</ion-text>
          <ion-button expand="block" @click="loadMembers">Coba Lagi</ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="4">
              <ion-card class="stat-card">
                <ion-card-content>
                  <div class="stat-icon primary"><ion-icon :icon="peopleOutline" /></div>
                  <p>Total</p>
                  <h2>{{ members.length }}</h2>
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
                  <div class="stat-icon medium"><ion-icon :icon="closeCircleOutline" /></div>
                  <p>Nonaktif</p>
                  <h2>{{ members.length - activeCount }}</h2>
                </ion-card-content>
              </ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <ion-card>
          <ion-card-content>
            <ion-searchbar
              v-model="search"
              placeholder="Cari nomor / nama / NIK..."
              :debounce="300"
            />
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Daftar Anggota</ion-card-title>
            <ion-card-subtitle>
              {{ filteredMembers.length }} dari {{ members.length }} anggota
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <div v-if="filteredMembers.length === 0" class="empty-text">
              Tidak ada anggota yang cocok.
            </div>

            <ion-list v-else lines="full">
              <ion-item v-for="m in filteredMembers" :key="m.id" button @click="goDetail(m.id)">
                <ion-label>
                  <h3>{{ m.fullName }}</h3>
                  <p>{{ m.memberNo }} • {{ m.nik }}</p>
                  <p class="muted">
                    {{ m.phone }}<span v-if="m.email"> • {{ m.email }}</span>
                  </p>
                </ion-label>
                <ion-badge slot="end" :color="m.active ? 'success' : 'medium'">
                  {{ m.active ? 'Aktif' : 'Nonaktif' }}
                </ion-badge>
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
  peopleOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  chevronForwardOutline,
} from 'ionicons/icons'

import { getMembers } from '../../../services/employee/member.service'

const router = useRouter()
const members = ref([])
const loading = ref(false)
const error = ref('')
const search = ref('')

function normalizeArray(result, keys = []) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  for (const k of keys) if (Array.isArray(result?.[k])) return result[k]
  return []
}

const activeCount = computed(() => members.value.filter((m) => m.active === true).length)

const filteredMembers = computed(() => {
  const kw = search.value.trim().toLowerCase()
  if (!kw) return members.value
  return members.value.filter((m) =>
    `${m.memberNo || ''} ${m.fullName || ''} ${m.nik || ''}`.toLowerCase().includes(kw),
  )
})

function goCreate() {
  router.push('/employee/members/create')
}
function goDetail(id) {
  router.push(`/employee/members/${id}`)
}

async function loadMembers() {
  loading.value = true
  error.value = ''
  try {
    members.value = normalizeArray(await getMembers(), ['members'])
  } catch (err) {
    error.value = err.response?.data?.message || 'Gagal mengambil data anggota.'
  } finally {
    loading.value = false
  }
}

onMounted(loadMembers)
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
.stat-icon.medium {
  background: var(--ion-color-light);
  color: var(--ion-color-medium);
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
