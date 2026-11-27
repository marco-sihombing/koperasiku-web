<template>
  <div class="region-input">
    <ion-item>
      <ion-label position="stacked">Provinsi *</ion-label>
      <ion-select
        v-model="provinceCode"
        interface="action-sheet"
        placeholder="Pilih Provinsi"
        :disabled="loadingProvinces"
        @ionChange="onProvinceChange"
      >
        <ion-select-option v-for="p in provinces" :key="p.id" :value="p.id">
          {{ p.name }}
        </ion-select-option>
      </ion-select>
    </ion-item>

    <ion-item>
      <ion-label position="stacked">Kota / Kabupaten *</ion-label>
      <ion-select
        v-model="regencyCode"
        interface="action-sheet"
        placeholder="Pilih Kota / Kabupaten"
        :disabled="!provinceCode || loadingRegencies"
        @ionChange="onRegencyChange"
      >
        <ion-select-option v-for="r in regencies" :key="r.id" :value="r.id">
          {{ r.name }}
        </ion-select-option>
      </ion-select>
    </ion-item>

    <ion-item>
      <ion-label position="stacked">Kecamatan *</ion-label>
      <ion-select
        v-model="districtCode"
        interface="action-sheet"
        placeholder="Pilih Kecamatan"
        :disabled="!regencyCode || loadingDistricts"
        @ionChange="onDistrictChange"
      >
        <ion-select-option v-for="d in districts" :key="d.id" :value="d.id">
          {{ d.name }}
        </ion-select-option>
      </ion-select>
    </ion-item>

    <ion-item>
      <ion-label position="stacked">Kelurahan / Desa *</ion-label>
      <ion-select
        v-model="villageCode"
        interface="action-sheet"
        placeholder="Pilih Kelurahan / Desa"
        :disabled="!districtCode || loadingVillages"
        @ionChange="onVillageChange"
      >
        <ion-select-option v-for="v in villages" :key="v.id" :value="v.id">
          {{ v.name }} ({{ v.postal_code }})
        </ion-select-option>
      </ion-select>
    </ion-item>

    <ion-item>
      <ion-label position="stacked">Kode Pos</ion-label>
      <ion-input v-model="postalCode" readonly placeholder="Terisi otomatis" />
    </ion-item>

    <ion-item>
      <ion-label position="stacked">Alamat Jalan *</ion-label>
      <ion-textarea
        v-model="streetAddress"
        :rows="2"
        auto-grow
        placeholder="Nama jalan, nomor rumah, RT/RW"
      />
    </ion-item>

    <div v-if="loadingInit" class="ion-text-center">
      <ion-spinner name="dots" />
      <small class="ion-margin-start">Menyiapkan wilayah...</small>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import {
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonInput,
  IonTextarea,
  IonSpinner,
} from '@ionic/vue'

import { getProvinces, getRegencies, getDistricts, getVillages } from '../services/region.service'

const props = defineProps({
  modelValue: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue'])

const provinces = ref([])
const regencies = ref([])
const districts = ref([])
const villages = ref([])

const provinceCode = ref('')
const regencyCode = ref('')
const districtCode = ref('')
const villageCode = ref('')

const postalCode = ref(props.modelValue?.postalCode || '')
const streetAddress = ref(props.modelValue?.streetAddress || '')

const loadingProvinces = ref(false)
const loadingRegencies = ref(false)
const loadingDistricts = ref(false)
const loadingVillages = ref(false)
const loadingInit = ref(false)

function emitUpdate() {
  const p = provinces.value.find((x) => x.id === provinceCode.value)
  const r = regencies.value.find((x) => x.id === regencyCode.value)
  const d = districts.value.find((x) => x.id === districtCode.value)
  const v = villages.value.find((x) => x.id === villageCode.value)

  emit('update:modelValue', {
    ...props.modelValue,
    province: p?.name || '',
    city: r?.name || '',
    district: d?.name || '',
    village: v?.name || '',
    postalCode: v?.postal_code || postalCode.value || '',
    streetAddress: streetAddress.value,
  })
}

watch(postalCode, emitUpdate)
watch(streetAddress, emitUpdate)

async function loadProvinces() {
  loadingProvinces.value = true
  try {
    provinces.value = await getProvinces()
  } finally {
    loadingProvinces.value = false
  }
}

async function loadRegencies(code) {
  loadingRegencies.value = true
  try {
    regencies.value = code ? await getRegencies(code) : []
  } finally {
    loadingRegencies.value = false
  }
}

async function loadDistricts(code) {
  loadingDistricts.value = true
  try {
    districts.value = code ? await getDistricts(code) : []
  } finally {
    loadingDistricts.value = false
  }
}

async function loadVillages(code) {
  loadingVillages.value = true
  try {
    villages.value = code ? await getVillages(code) : []
  } finally {
    loadingVillages.value = false
  }
}

function onProvinceChange() {
  regencyCode.value = ''
  districtCode.value = ''
  villageCode.value = ''
  regencies.value = []
  districts.value = []
  villages.value = []
  loadRegencies(provinceCode.value).then(emitUpdate)
}

function onRegencyChange() {
  districtCode.value = ''
  villageCode.value = ''
  districts.value = []
  villages.value = []
  loadDistricts(regencyCode.value).then(emitUpdate)
}

function onDistrictChange() {
  villageCode.value = ''
  villages.value = []
  loadVillages(districtCode.value).then(emitUpdate)
}

function onVillageChange() {
  const v = villages.value.find((x) => x.id === villageCode.value)
  postalCode.value = v?.postal_code || ''
  emitUpdate()
}

/** Pre-select saat edit — reverse lookup dari nama */
async function preselectFromModel() {
  const m = props.modelValue
  if (!m?.province) return

  loadingInit.value = true
  try {
    if (provinces.value.length === 0) await loadProvinces()

    const match = (list, name) =>
      list.find((x) => x.name.toLowerCase() === String(name || '').toLowerCase())

    const p = match(provinces.value, m.province)
    if (!p) return
    provinceCode.value = p.id
    await loadRegencies(p.id)

    if (!m.city) return
    const r = match(regencies.value, m.city)
    if (!r) return
    regencyCode.value = r.id
    await loadDistricts(r.id)

    if (!m.district) return
    const d = match(districts.value, m.district)
    if (!d) return
    districtCode.value = d.id
    await loadVillages(d.id)

    if (!m.village) return
    const v = match(villages.value, m.village)
    if (!v) return
    villageCode.value = v.id
    postalCode.value = v.postal_code || m.postalCode || ''
  } finally {
    loadingInit.value = false
  }
}

onMounted(async () => {
  await loadProvinces()
  await preselectFromModel()
})
</script>

<style scoped>
.region-input {
  display: flex;
  flex-direction: column;
}
</style>
