<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <ion-button fill="clear" size="small" @click="goBack">
          <ion-icon :icon="arrowBackOutline" slot="start" /> Kembali
        </ion-button>
        <h2 class="page-title">
          {{ isEdit ? 'Ubah Anggota' : 'Tambah Anggota' }}
        </h2>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat data...</p>
      </div>

      <template v-else>
        <ion-card>
          <ion-card-header>
            <ion-card-title>Data Pribadi</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item>
              <ion-label position="stacked">Nomor Anggota *</ion-label>
              <ion-input v-model="form.memberNo" maxlength="30" placeholder="Contoh: AGT-0001" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">NIK * (16 digit)</ion-label>
              <ion-input v-model="form.nik" maxlength="16" inputmode="numeric" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Nama Lengkap *</ion-label>
              <ion-input v-model="form.fullName" maxlength="150" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Tempat Lahir *</ion-label>
              <ion-input v-model="form.birthPlace" maxlength="100" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Tanggal Lahir *</ion-label>
              <ion-input v-model="form.birthDate" type="date" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Jenis Kelamin *</ion-label>
              <ion-select v-model="form.gender" interface="action-sheet" placeholder="Pilih">
                <ion-select-option value="L">Laki-laki</ion-select-option>
                <ion-select-option value="P">Perempuan</ion-select-option>
              </ion-select>
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Telepon *</ion-label>
              <ion-input v-model="form.phone" maxlength="20" inputmode="tel" />
            </ion-item>
            <ion-item>
              <ion-label position="stacked">Email</ion-label>
              <ion-input v-model="form.email" type="email" maxlength="150" />
            </ion-item>
          </ion-card-content>
        </ion-card>

        <ion-card v-for="(addr, idx) in form.addresses" :key="addr.addressType">
          <ion-card-header>
            <ion-card-title>
              Alamat {{ addr.addressType === 'KTP' ? 'KTP' : 'Domisili' }}
            </ion-card-title>
            <ion-card-subtitle>
              {{
                addr.addressType === 'KTP'
                  ? 'Wajib diisi'
                  : 'Opsional — isi jika berbeda dengan KTP'
              }}
            </ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <RegionAddressInput v-model="form.addresses[idx]" />
          </ion-card-content>
        </ion-card>

        <ion-text v-if="formError" color="danger">
          <p class="form-error">{{ formError }}</p>
        </ion-text>

        <div class="form-actions">
          <ion-button fill="outline" color="medium" @click="goBack">Batal</ion-button>
          <ion-button :disabled="submitting" @click="submit">
            <ion-spinner v-if="submitting" name="dots" slot="start" />
            {{ isEdit ? 'Perbarui' : 'Simpan' }}
          </ion-button>
        </div>
      </template>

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
  IonItem,
  IonLabel,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonToast,
} from '@ionic/vue'

import { arrowBackOutline } from 'ionicons/icons'
import RegionAddressInput from '../../../components/RegionAddressInput.vue'
import { getMember, createMember, updateMember } from '../../../services/employee/member.service'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const submitting = ref(false)
const formError = ref('')
const toast = reactive({ open: false, message: '', color: 'success' })

const form = reactive({
  memberNo: '',
  nik: '',
  fullName: '',
  birthPlace: '',
  birthDate: '',
  gender: '',
  phone: '',
  email: '',
  addresses: [
    {
      addressType: 'KTP',
      streetAddress: '',
      province: '',
      city: '',
      district: '',
      village: '',
      postalCode: '',
    },
    {
      addressType: 'DOMISILI',
      streetAddress: '',
      province: '',
      city: '',
      district: '',
      village: '',
      postalCode: '',
    },
  ],
})

function goBack() {
  router.push('/employee/members')
}

function showToast(msg, color = 'success') {
  toast.message = msg
  toast.color = color
  toast.open = true
}

function validate() {
  if (!form.memberNo.trim()) return 'Nomor anggota wajib diisi.'
  if (!/^[0-9]{16}$/.test(form.nik.trim())) return 'NIK harus 16 digit angka.'
  if (!form.fullName.trim()) return 'Nama lengkap wajib diisi.'
  if (!form.birthPlace.trim()) return 'Tempat lahir wajib diisi.'
  if (!form.birthDate) return 'Tanggal lahir wajib diisi.'
  if (!['L', 'P'].includes(form.gender)) return 'Pilih jenis kelamin.'
  if (!form.phone.trim()) return 'Nomor telepon wajib diisi.'
  if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return 'Format email tidak valid.'

  // minimal 1 alamat lengkap (KTP)
  const ktp = form.addresses[0]
  if (!ktp.streetAddress.trim()) return 'Alamat KTP wajib diisi.'
  if (!ktp.province || !ktp.city || !ktp.district || !ktp.village)
    return 'Lengkapi alamat KTP (provinsi, kota, kecamatan, kelurahan).'

  // domisili hanya divalidasi jika diisi
  const dom = form.addresses[1]
  const domFilled =
    dom.streetAddress.trim() || dom.province || dom.city || dom.district || dom.village
  if (domFilled) {
    if (!dom.streetAddress.trim() || !dom.province || !dom.city || !dom.district || !dom.village)
      return 'Lengkapi alamat domisili atau kosongkan seluruhnya.'
  }
  return null
}

async function submit() {
  const err = validate()
  if (err) {
    formError.value = err
    return
  }
  formError.value = ''
  submitting.value = true

  // filter alamat domisili yang kosong
  const addresses = [form.addresses[0]]
  const dom = form.addresses[1]
  if (dom.streetAddress.trim() && dom.province && dom.city && dom.district && dom.village) {
    addresses.push(dom)
  }

  const payload = {
    memberNo: form.memberNo.trim(),
    nik: form.nik.trim(),
    fullName: form.fullName.trim(),
    birthPlace: form.birthPlace.trim(),
    birthDate: form.birthDate,
    gender: form.gender,
    phone: form.phone.trim(),
    email: form.email.trim() || null,
    addresses,
  }

  try {
    if (isEdit.value) {
      await updateMember(route.params.id, payload)
      showToast('Anggota berhasil diperbarui.')
    } else {
      await createMember(payload)
      showToast('Anggota berhasil ditambahkan.')
    }
    setTimeout(() => router.push('/employee/members'), 600)
  } catch (err2) {
    formError.value = err2.response?.data?.message || 'Gagal menyimpan anggota.'
  } finally {
    submitting.value = false
  }
}

async function loadExisting() {
  loading.value = true
  try {
    const raw = await getMember(route.params.id)
    const m = raw?.data || raw

    form.memberNo = m.memberNo || ''
    form.nik = m.nik || ''
    form.fullName = m.fullName || ''
    form.birthPlace = m.birthPlace || ''
    form.birthDate = m.birthDate || ''
    form.gender = m.gender || ''
    form.phone = m.phone || ''
    form.email = m.email || ''

    const ktp = (m.addresses || []).find((a) => a.addressType === 'KTP')
    const dom = (m.addresses || []).find((a) => a.addressType === 'DOMISILI')

    if (ktp) {
      form.addresses[0] = {
        addressType: 'KTP',
        streetAddress: ktp.streetAddress || '',
        province: ktp.province || '',
        city: ktp.city || '',
        district: ktp.district || '',
        village: ktp.village || '',
        postalCode: ktp.postalCode || '',
      }
    }
    if (dom) {
      form.addresses[1] = {
        addressType: 'DOMISILI',
        streetAddress: dom.streetAddress || '',
        province: dom.province || '',
        city: dom.city || '',
        district: dom.district || '',
        village: dom.village || '',
        postalCode: dom.postalCode || '',
      }
    }
  } catch (err) {
    formError.value = err.response?.data?.message || 'Gagal memuat data anggota.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (isEdit.value) loadExisting()
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.page-title {
  margin: 0;
  font-size: 18px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
  margin-bottom: 24px;
}
.form-error {
  margin: 12px 0;
}
</style>
