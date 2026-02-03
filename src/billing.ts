import { registerPlugin, Capacitor } from '@capacitor/core'

export type BillingProductId = 'heart_1' | 'heart_3' | 'heart_1h' | 'heart_24h' | 'heart_30d'

export interface BillingProduct {
  productId: BillingProductId
  title: string
  description?: string
  price: string
  currency?: string
}

export interface BillingPurchase {
  productId: BillingProductId
  purchaseToken: string
  acknowledged?: boolean
}

export interface BillingPlugin {
  initialize(): Promise<{ ok: boolean }>
  getProducts(options: { productIds: BillingProductId[] }): Promise<{ products: BillingProduct[] }>
  purchase(options: { productId: BillingProductId }): Promise<BillingPurchase>
  restore(): Promise<{ purchases: BillingPurchase[] }>
}

// 네이티브 Billing 플러그인 (Android에서 구현 필요)
const Billing = registerPlugin<BillingPlugin>('Billing', {
  web: () => ({
    async initialize() {
      console.log('[Billing] Web platform - billing not available')
      return { ok: false }
    },
    async getProducts() {
      return { products: [] }
    },
    async purchase() {
      throw new Error('Billing not available on web build. Please use the Android app.')
    },
    async restore() {
      return { purchases: [] }
    }
  })
})

export const PRODUCT_CATALOG: Record<BillingProductId, BillingProduct> = {
  heart_1: { productId: 'heart_1', title: '❤️ 1 Heart', description: 'Get 1 heart', price: '₩1,200' },
  heart_3: { productId: 'heart_3', title: '❤️❤️❤️ 3 Hearts', description: 'Get 3 hearts', price: '₩3,300' },
  heart_1h: { productId: 'heart_1h', title: '⏰ 1 Hour Unlimited', description: 'Unlimited hearts for 1 hour', price: '₩2,500' },
  heart_24h: { productId: 'heart_24h', title: '🌟 24 Hours Unlimited', description: 'Unlimited hearts for 24 hours', price: '₩5,900' },
  heart_30d: { productId: 'heart_30d', title: '👑 30 Days Unlimited', description: 'Unlimited hearts for 30 days', price: '₩15,000' }
}

let initialized = false
let billingAvailable = false

export async function ensureBillingReady(): Promise<boolean> {
  if (initialized) return billingAvailable
  
  if (!Capacitor.isNativePlatform()) {
    console.log('[Billing] Not a native platform')
    initialized = true
    billingAvailable = false
    return false
  }

  try {
    const result = await Billing.initialize()
    initialized = true
    billingAvailable = result.ok
    console.log('[Billing] Initialized:', billingAvailable)
    return billingAvailable
  } catch (err) {
    console.error('[Billing] Initialization failed:', err)
    initialized = true
    billingAvailable = false
    return false
  }
}

export function isBillingAvailable(): boolean {
  return billingAvailable
}

export async function getProducts(): Promise<BillingProduct[]> {
  if (!billingAvailable) {
    // 네이티브 결제가 안되면 카탈로그 반환
    return Object.values(PRODUCT_CATALOG)
  }
  
  try {
    const result = await Billing.getProducts({
      productIds: Object.keys(PRODUCT_CATALOG) as BillingProductId[]
    })
    return result.products.length > 0 ? result.products : Object.values(PRODUCT_CATALOG)
  } catch (err) {
    console.error('[Billing] Failed to get products:', err)
    return Object.values(PRODUCT_CATALOG)
  }
}

// 테스트 모드 (개발 중 true로 설정, 배포 시 false로 변경)
const TEST_MODE = true

export async function purchaseProduct(productId: BillingProductId): Promise<BillingPurchase> {
  if (!initialized) {
    await ensureBillingReady()
  }
  
  // 테스트 모드: 결제 시뮬레이션
  if (TEST_MODE) {
    console.log('[Billing] TEST MODE - Simulating purchase:', productId)
    // 사용자에게 확인 요청
    const confirmed = confirm(`[테스트 모드]\n${PRODUCT_CATALOG[productId].title}\n${PRODUCT_CATALOG[productId].price}\n\n구매하시겠습니까?`)
    if (confirmed) {
      return {
        productId,
        purchaseToken: 'test_token_' + Date.now(),
        acknowledged: true
      }
    } else {
      throw new Error('Purchase cancelled')
    }
  }
  
  if (!billingAvailable) {
    throw new Error('In-app purchase is not available. Please try again later.')
  }
  
  console.log('[Billing] Purchasing:', productId)
  return Billing.purchase({ productId })
}

export async function restorePurchases(): Promise<BillingPurchase[]> {
  if (!initialized) await ensureBillingReady()
  if (!billingAvailable) return []
  
  try {
    const res = await Billing.restore()
    return res.purchases ?? []
  } catch (err) {
    console.error('[Billing] Restore failed:', err)
    return []
  }
}

