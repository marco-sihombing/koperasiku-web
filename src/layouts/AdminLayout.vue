<template>
  <ion-page>
    <!-- Sidebar -->
    <ion-menu content-id="admin-main" type="overlay">
      <ion-content>
        <div class="sidebar-brand">
          <h2>Koperasiku</h2>
          <p>Administrator Panel</p>
        </div>

        <ion-list lines="none">
          <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/admin/dashboard" router-direction="root">
              <ion-icon :icon="gridOutline" slot="start" />
              <ion-label>Dashboard</ion-label>
            </ion-item>

            <ion-item button router-link="/admin/members">
              <ion-icon :icon="peopleOutline" slot="start" />
              <ion-label>Anggota</ion-label>
            </ion-item>

            <ion-item button router-link="/admin/users">
              <ion-icon :icon="personOutline" slot="start" />
              <ion-label>Manajemen Pengguna</ion-label>
            </ion-item>

            <ion-item button router-link="/admin/cash">
              <ion-icon :icon="walletOutline" slot="start" />
              <ion-label>Kas Operasional</ion-label>
            </ion-item>

            <ion-item button router-link="/admin/interest-rates">
              <ion-icon :icon="pricetagOutline" slot="start" />
              <ion-label>Suku Bunga</ion-label>
            </ion-item>

            <ion-item button router-link="/admin/loans">
              <ion-icon :icon="documentTextOutline" slot="start" />
              <ion-label>Pinjaman</ion-label>
            </ion-item>
          </ion-menu-toggle>
        </ion-list>

        <div class="sidebar-footer">
          <ion-button expand="block" fill="outline" color="danger" @click="handleLogout">
            <ion-icon :icon="logOutOutline" slot="start" />
            Keluar
          </ion-button>
        </div>
      </ion-content>
    </ion-menu>

    <!-- Main content -->
    <div class="ion-page" id="admin-main">
      <!-- Header yang bisa "terlipat" ke atas -->
      <ion-header class="admin-header" :class="{ 'header-hidden': headerHidden }">
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-menu-button />
          </ion-buttons>

          <ion-title>{{ pageTitle }}</ion-title>

          <ion-buttons slot="end">
            <ion-button>
              <ion-icon :icon="personCircleOutline" size="large" />
            </ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-router-outlet />
    </div>
  </ion-page>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

import {
  IonPage,
  IonMenu,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonMenuToggle,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonRouterOutlet,
} from '@ionic/vue'

import {
  gridOutline,
  peopleOutline,
  personOutline,
  walletOutline,
  personCircleOutline,
  logOutOutline,
  pricetagOutline,
  documentTextOutline,
} from 'ionicons/icons'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const pageTitle = computed(() => route.meta.title || 'Administrator Panel')

/* ============================
 * Auto-hide header on scroll
 * ============================ */
const headerHidden = ref(false)

let scrollEl = null
let lastY = 0
let ticking = false

function handleScroll(event) {
  if (ticking) return
  ticking = true

  requestAnimationFrame(() => {
    const target = event.target
    const y = target.scrollTop ?? target.scrollTop ?? 0

    // Scroll ke bawah cukup jauh -> sembunyikan
    if (y > lastY && y > 30) {
      headerHidden.value = true
    }
    // Scroll ke atas sedikit -> tampilkan lagi
    else if (y < lastY - 4) {
      headerHidden.value = false
    }

    lastY = Math.max(0, y)
    ticking = false
  })
}

/** Cari ion-content dari page yang sedang tampil */
function getActiveContent() {
  return document.querySelector('#admin-main .ion-page:not(.ion-page-hidden) ion-content')
}

/** ion-content menyimpan scroll di shadow DOM (.inner-scroll) */
function getScrollableEl(contentEl) {
  if (!contentEl) return null
  return (
    contentEl.shadowRoot?.querySelector('.inner-scroll') ||
    contentEl.shadowRoot?.querySelector('[part~="scroll"]') ||
    contentEl
  )
}

function detachScroll() {
  if (scrollEl) {
    scrollEl.removeEventListener('scroll', handleScroll)
    scrollEl = null
  }
}

function attachScroll() {
  detachScroll()
  const content = getActiveContent()
  scrollEl = getScrollableEl(content)
  if (scrollEl) {
    scrollEl.addEventListener('scroll', handleScroll, { passive: true })
    lastY = scrollEl.scrollTop || 0
  }
}

/** Attach dengan retry kecil, karena child page bisa telat render */
function scheduleAttach() {
  nextTick(() => {
    setTimeout(attachScroll, 150)
    // retry sekali lagi untuk jaga-jaga
    setTimeout(attachScroll, 500)
  })
}

onMounted(scheduleAttach)
onUnmounted(detachScroll)

watch(
  () => route.path,
  () => {
    headerHidden.value = false
    lastY = 0
    scheduleAttach()
  },
)

/* ============================ */

const handleLogout = () => {
  authStore.logout()
  router.replace('/login')
}
</script>

<style scoped>
.sidebar-brand {
  padding: 28px 20px;
  background: #16a34a;
  color: white;
}

.sidebar-brand h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.sidebar-brand p {
  margin: 6px 0 0;
  font-size: 13px;
  opacity: 0.85;
}

ion-item {
  --padding-start: 18px;
  --min-height: 48px;
  font-size: 14px;
}

ion-item ion-icon {
  color: #64748b;
  font-size: 20px;
}

ion-item.router-link-active {
  --background: #dcfce7;
  --color: #15803d;
}

ion-item.router-link-active ion-icon {
  color: #15803d;
}

.sidebar-footer {
  padding: 16px;
}

/* ============================
 * Header auto-hide
 * ============================ */
.admin-header {
  position: relative;
  z-index: 20;
  margin-top: 0;
  transition: margin-top 0.25s ease;
  /* pastikan tidak transparan saat menutup konten */
  background: var(--ion-background-color, #fff);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.admin-header.header-hidden {
  /* -56px = tinggi default ion-toolbar. Bisa disesuaikan. */
  margin-top: -56px;
}
</style>
