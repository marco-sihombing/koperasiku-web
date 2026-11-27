<template>
  <ion-page>
    <ion-menu content-id="cashier-main" type="overlay">
      <ion-content>
        <div class="sidebar-brand">
          <h2>Koperasiku</h2>
          <p>Kasir Panel</p>
        </div>

        <ion-list lines="none">
          <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/cashier/dashboard" router-direction="root">
              <ion-icon :icon="gridOutline" slot="start" />
              <ion-label>Dashboard</ion-label>
            </ion-item>

            <ion-item button router-link="/cashier/loans">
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

    <div class="ion-page" id="cashier-main">
      <ion-header class="cashier-header" :class="{ 'header-hidden': headerHidden }">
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
  documentTextOutline,
  personCircleOutline,
  logOutOutline,
} from 'ionicons/icons'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const pageTitle = computed(() => route.meta.title || 'Kasir Panel')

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
    const y = target.scrollTop ?? 0

    if (y > lastY && y > 30) {
      headerHidden.value = true
    } else if (y < lastY - 4) {
      headerHidden.value = false
    }

    lastY = Math.max(0, y)
    ticking = false
  })
}

function getActiveContent() {
  return document.querySelector('#cashier-main .ion-page:not(.ion-page-hidden) ion-content')
}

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
  scrollEl = getScrollableEl(getActiveContent())
  if (scrollEl) {
    scrollEl.addEventListener('scroll', handleScroll, { passive: true })
    lastY = scrollEl.scrollTop || 0
  }
}

function scheduleAttach() {
  nextTick(() => {
    setTimeout(attachScroll, 150)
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
  background: #0284c7;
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
  --background: #e0f2fe;
  --color: #075985;
}

ion-item.router-link-active ion-icon {
  color: #075985;
}

.sidebar-footer {
  padding: 16px;
}

.cashier-header {
  position: relative;
  z-index: 20;
  margin-top: 0;
  transition: margin-top 0.25s ease;
  background: var(--ion-background-color, #fff);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.cashier-header.header-hidden {
  margin-top: -56px;
}
</style>
