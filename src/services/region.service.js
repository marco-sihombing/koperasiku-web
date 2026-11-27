const BASE = 'https://www.emsifa.com/api-wilayah-indonesia/v2'

const cache = new Map()

async function fetchJson(path) {
  if (cache.has(path)) return cache.get(path)
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`Gagal memuat wilayah (${res.status})`)
  const json = await res.json()
  const data = json?.data || []
  cache.set(path, data)
  return data
}

export function getProvinces() {
  return fetchJson('/provinces.json')
}

export function getRegencies(provinceCode) {
  return fetchJson(`/regencies/${provinceCode}.json`)
}

export function getDistricts(regencyCode) {
  return fetchJson(`/districts/${regencyCode}.json`)
}

export function getVillages(districtCode) {
  return fetchJson(`/villages/${districtCode}.json`)
}
