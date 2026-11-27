<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="page-header">
        <ion-button fill="clear" size="small" @click="goBack">
          <ion-icon :icon="arrowBackOutline" slot="start" /> Kembali
        </ion-button>
        <h2 class="page-title">Ajukan Pinjaman</h2>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Memuat referensi...</p>
      </div>

      <template v-else>
        <ion-card>
          <ion-card-header>
            <ion-card-title>Data Pinjaman</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item>
              <ion-label position="stacked">Anggota *</ion-label>
              <ion-select
                v-model="form.memberId"
                interface="action-sheet"
                placeholder="Pilih anggota aktif"
              >
                <ion-select-option v-for="m in activeMembers" :key="m.id" :value="m.id">
                  {{ m.memberNo }} — {{ m.fullName }}
                </ion-select-option>
              </ion-select>
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Suku Bunga *</ion-label>
              <ion-select
                v-model="form.interestRateId"
                interface="action-sheet"
                placeholder="Pilih suku bunga aktif"
              >
                <ion-select-option v-for="r in activeRates" :key="r.id" :value="r.id">
                  {{ r.name }} — {{ Number(r.rate).toFixed(2) }}%
                </ion-select-option>
              </ion-select>
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Pokok Pinjaman (Rp) *</ion-label>
              <ion-input
                v-model.number="form.principalAmount"
                type="number"
                min="1"
                step="1000"
                inputmode="numeric"
                placeholder="Contoh: 5000000"
              />
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Jumlah Angsuran (bulan) *</ion-label>
              <ion-input
                v-model.number="form.installmentCount"
                type="number"
                min="1"
                step="1"
                inputmode="numeric"
                placeholder="Contoh: 12"
              />
            </ion-item>

            <ion-item>
              <ion-label position="stacked">Tanggal Mulai</ion-label>
              <ion-input v-model="form.startDate" type="date" />
            </ion-item>
          </ion-card-content>
        </ion-card>

        <!-- Preview kalkulasi -->
        <ion-card v-if="preview.principal > 0 && preview.rate > 0 && preview.count > 0">
          <ion-card-header>
            <ion-card-title>Estimasi</ion-card-title>
            <ion-card-subtitle>Bunga flat sesuai rumus backend</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-list lines="none">
              <ion-item
                ><ion-label>Pokok</ion-label
                ><ion-text slot="end">{{ formatRupiah(preview.principal) }}</ion-text></ion-item
              >
              <ion-item
                ><ion-label>Total Bunga</ion-label
                ><ion-text slot="end">{{ formatRupiah(preview.interest) }}</ion-text></ion-item
              >
              <ion-item
                ><ion-label>Total Kewajiban</ion-label
                ><ion-text slot="end"
                  ><strong>{{ formatRupiah(preview.total) }}</strong></ion-text
                ></ion-item
              >
              <ion-item
                ><ion-label>Angsuran / bulan</ion-label
                ><ion-text slot="end"
                  ><strong>{{ formatRupiah(preview.installment) }}</strong></ion-text
                ></ion-item
              >
            </ion-list>
          </ion-card-content>
        </ion-card>

        <ion-text v-if="formError" color="danger">
          <p class="form-error">{{ formError }}</p>
        </ion-text>

        <div class="form-actions">
          <ion-button fill="outline" color="medium" @click="goBack">Batal</ion-button>
          <ion-button :disabled="submitting" @click="submit">
            <ion-spinner v-if="submitting" name="dots" slot="start" />
            Ajukan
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
import { useRouter } from 'vue-router'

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
  IonList,
  IonToast,
} from '@ionic/vue'

import { arrowBackOutline } from 'ionicons/icons'

import { getMembers } from '../../../services/employee/member.service'
import { createLoan, getInterestRates } from '../../../services/employee/loan.service'

const router = useRouter()
const loading = ref(false)
const submitting = ref(false)
const formError = ref('')
const toast = reactive({ open: false, message: '', color: 'success' })

const members = ref([])
const rates = ref([])

const form = reactive({
  memberId: null,
  interestRateId: null,
  principalAmount: null,
  installmentCount: null,
  startDate: '',
})

function normalizeArray(r, keys = []) {
  if (Array.isArray(r)) return r
  if (Array.isArray(r?.data)) return r.data
  for (const k of keys) if (Array.isArray(r?.[k])) return r[k]
  return []
}

const activeMembers = computed(() => members.value.filter((m) => m.active === true))
const activeRates = computed(() => rates.value.filter((r) => r.active === true))

const preview = computed(() => {
  const principal = Number(form.principalAmount) || 0
  const rate = Number(rates.value.find((r) => r.id === form.interestRateId)?.rate) || 0
  const count = Number(form.installmentCount) || 0
  if (principal <= 0 || rate <= 0 || count <= 0) {
    return { principal: 0, rate: 0, interest: 0, total: 0, installment: 0, count: 0 }
  }
  const interest = Math.round((principal * rate) / 100)
  const total = principal + interest
  const installment = Math.floor(total / count)
  return { principal, rate, interest, total, installment, count }
})

function formatRupiah(v) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(v) || 0)
}

function goBack() {
  router.push('/employee/loans')
}

function showToast(msg, color = 'success') {
  toast.message = msg
  toast.color = color
  toast.open = true
}

function validate() {
  if (!form.memberId) return 'Pilih anggota.'
  if (!form.interestRateId) return 'Pilih suku bunga.'
  if (!form.principalAmount || Number(form.principalAmount) < 1) return 'Pokok pinjaman minimal 1.'
  if (!form.installmentCount || Number(form.installmentCount) < 1)
    return 'Jumlah angsuran minimal 1 bulan.'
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

  const payload = {
    memberId: Number(form.memberId),
    interestRateId: Number(form.interestRateId),
    principalAmount: Number(form.principalAmount),
    installmentCount: Number(form.installmentCount),
    startDate: form.startDate || null,
  }

  try {
    const result = await createLoan(payload)
    const loan = result?.data || result
    showToast('Pinjaman berhasil diajukan.')
    setTimeout(() => router.push(`/employee/loans/${loan.id}`), 600)
  } catch (err2) {
    formError.value = err2.response?.data?.message || 'Gagal mengajukan pinjaman.'
  } finally {
    submitting.value = false
  }
}

async function loadRefs() {
  loading.value = true
  try {
    const [mRes, rRes] = await Promise.all([getMembers(), getInterestRates()])
    members.value = normalizeArray(mRes, ['members'])
    rates.value = normalizeArray(rRes, ['interestRates', 'rates'])
  } catch (err) {
    formError.value = err.response?.data?.message || 'Gagal memuat referensi anggota / suku bunga.'
  } finally {
    loading.value = false
  }
}

onMounted(loadRefs)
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
  margin: 20px 0 24px;
}
.form-error {
  margin: 12px 0;
}
</style>
