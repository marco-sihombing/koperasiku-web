<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-heading">
        <div>
          <h2>Manajemen Anggota</h2>
          <p>Kelola dan lihat data anggota koperasi.</p>
        </div>

        <ion-badge color="success"> {{ filteredMembers.length }} Anggota </ion-badge>
      </div>

      <ion-searchbar
        v-model="searchQuery"
        placeholder="Cari nama, nomor anggota, atau NIK..."
        :debounce="300"
      />

      <div v-if="loading" class="state-container">
        <ion-spinner name="crescent" />
        <p>Memuat data anggota...</p>
      </div>

      <ion-card v-else-if="errorMessage" color="light">
        <ion-card-content>
          <ion-text color="danger">
            {{ errorMessage }}
          </ion-text>
          <ion-button expand="block" fill="outline" @click="fetchMembers"> Coba Lagi </ion-button>
        </ion-card-content>
      </ion-card>

      <template v-else>
        <ion-card v-if="filteredMembers.length === 0">
          <ion-card-content class="empty-state">
            Tidak ada data anggota ditemukan.
          </ion-card-content>
        </ion-card>

        <ion-card v-for="member in filteredMembers" :key="member.id" class="member-card">
          <ion-card-content>
            <div class="member-header">
              <div>
                <h3>{{ member.fullName }}</h3>
                <p>{{ member.memberNo || '-' }}</p>
              </div>

              <ion-badge :color="member.active ? 'success' : 'medium'">
                {{ member.active ? 'Aktif' : 'Tidak Aktif' }}
              </ion-badge>
            </div>

            <div class="member-info">
              <p>
                <strong>NIK:</strong>
                {{ member.nik || '-' }}
              </p>
              <p>
                <strong>Telepon:</strong>
                {{ member.phone || '-' }}
              </p>
              <p>
                <strong>Email:</strong>
                {{ member.email || '-' }}
              </p>
              <p>
                <strong>Kota:</strong>
                {{ member.city || '-' }}
              </p>
            </div>

            <ion-button size="small" fill="outline" expand="block" @click="showDetail(member.id)">
              Lihat Detail
            </ion-button>
          </ion-card-content>
        </ion-card>
      </template>

      <ion-modal :is-open="detailModalOpen" @didDismiss="detailModalOpen = false">
        <ion-header>
          <ion-toolbar>
            <ion-title>Detail Anggota</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="detailModalOpen = false"> Tutup </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <div v-if="detailLoading" class="state-container">
            <ion-spinner />
            <p>Memuat detail anggota...</p>
          </div>

          <ion-text v-else-if="detailError" color="danger">
            {{ detailError }}
          </ion-text>

          <div v-else-if="selectedMember">
            <h2>{{ selectedMember.fullName }}</h2>
            <ion-list>
              <ion-item v-for="field in detailFields" :key="field.key">
                <ion-label>
                  <h3>{{ field.label }}</h3>
                  <p>{{ selectedMember[field.key] ?? '-' }}</p>
                </ion-label>
              </ion-item>
            </ion-list>
          </div>
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getMembers, getMemberById } from '../../../services/admin/member.service'

import {
  IonPage,
  IonContent,
  IonSearchbar,
  IonCard,
  IonCardContent,
  IonBadge,
  IonButton,
  IonSpinner,
  IonText,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/vue'

const members = ref([])
const loading = ref(false)
const errorMessage = ref('')
const searchQuery = ref('')

const detailModalOpen = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const selectedMember = ref(null)

const detailFields = [
  { key: 'memberNo', label: 'Nomor Anggota' },
  { key: 'nik', label: 'NIK' },
  { key: 'fullName', label: 'Nama Lengkap' },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birthDate', label: 'Tanggal Lahir' },
  { key: 'gender', label: 'Jenis Kelamin' },
  { key: 'phone', label: 'Telepon' },
  { key: 'email', label: 'Email' },
  { key: 'streetAddress', label: 'Alamat Jalan' },
  { key: 'province', label: 'Provinsi' },
  { key: 'city', label: 'Kota' },
  { key: 'district', label: 'Kecamatan' },
  { key: 'village', label: 'Kelurahan' },
  { key: 'postalCode', label: 'Kode Pos' },
  { key: 'registeredBy', label: 'Didaftarkan Oleh' },
  { key: 'createdAt', label: 'Tanggal Registrasi' },
]

const filteredMembers = computed(() => {
  const keyword = searchQuery.value.toLowerCase().trim()

  if (!keyword) return members.value

  return members.value.filter((member) => {
    return [member.fullName, member.memberNo, member.nik, member.phone].some((value) =>
      String(value ?? '')
        .toLowerCase()
        .includes(keyword),
    )
  })
})

const fetchMembers = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const result = await getMembers()

    members.value = Array.isArray(result) ? result : (result.data ?? result.members ?? [])
  } catch (error) {
    errorMessage.value =
      error.response?.data?.message ||
      'Gagal mengambil data anggota. Periksa koneksi atau hak akses Anda.'
  } finally {
    loading.value = false
  }
}

const showDetail = async (id) => {
  detailModalOpen.value = true
  detailLoading.value = true
  detailError.value = ''
  selectedMember.value = null

  try {
    selectedMember.value = await getMemberById(id)
  } catch (error) {
    detailError.value = error.response?.data?.message || 'Gagal mengambil detail anggota.'
  } finally {
    detailLoading.value = false
  }
}

onMounted(fetchMembers)
</script>

<style scoped>
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.page-heading h2 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.page-heading p {
  margin: 6px 0 0;
  color: var(--ion-color-medium);
  font-size: 13px;
}

.member-card {
  margin: 12px 0;
}

.member-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.member-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.member-header p {
  color: var(--ion-color-medium);
  font-size: 12px;
}

.member-info {
  margin: 16px 0;
  font-size: 13px;
}

.member-info p {
  margin: 8px 0;
}

.state-container,
.empty-state {
  padding: 30px 12px;
  text-align: center;
  color: var(--ion-color-medium);
}

.state-container ion-spinner {
  width: 30px;
  height: 30px;
}
</style>
