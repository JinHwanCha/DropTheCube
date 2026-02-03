import { Capacitor } from '@capacitor/core'
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob'
import type { RewardAdOptions, AdMobRewardItem } from '@capacitor-community/admob'

// AdMob 앱 ID와 광고 단위 ID (테스트용 - 실제 배포 시 교체 필요)
const ADMOB_CONFIG = {
  // 테스트 광고 ID (실제 배포 시 Google AdMob에서 발급받은 ID로 교체)
  rewardedAdId: Capacitor.getPlatform() === 'android' 
    ? 'ca-app-pub-3940256099942544/5224354917'  // Android 테스트 ID
    : 'ca-app-pub-3940256099942544/1712485313'  // iOS 테스트 ID
}

let admobInitialized = false
let rewardAdLoaded = false

// AdMob 초기화
export async function initAdMob(): Promise<void> {
  if (admobInitialized) return
  if (!Capacitor.isNativePlatform()) {
    console.log('[AdMob] Not a native platform, skipping init')
    return
  }

  try {
    // AdMob 초기화
    await AdMob.initialize({
      testingDevices: ['EMULATOR'], // 테스트 기기 추가
      initializeForTesting: true,   // 테스트 모드 (배포 시 false로 변경)
    })

    admobInitialized = true
    console.log('[AdMob] Initialized successfully')
    
    // 리워드 광고 미리 로드
    await preloadRewardAd()
  } catch (error) {
    console.error('[AdMob] Initialization failed:', error)
  }
}

// 리워드 광고 미리 로드
export async function preloadRewardAd(): Promise<void> {
  if (!admobInitialized || !Capacitor.isNativePlatform()) return

  try {
    const options: RewardAdOptions = {
      adId: ADMOB_CONFIG.rewardedAdId,
    }
    
    await AdMob.prepareRewardVideoAd(options)
    rewardAdLoaded = true
    console.log('[AdMob] Reward ad preloaded')
  } catch (error) {
    console.error('[AdMob] Failed to preload reward ad:', error)
    rewardAdLoaded = false
  }
}

// 리워드 광고 시청 후 하트 지급
export async function showRewardAdForHeart(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    console.log('[AdMob] Not available on web')
    return false
  }

  if (!admobInitialized) {
    await initAdMob()
  }

  if (!rewardAdLoaded) {
    await preloadRewardAd()
  }

  return new Promise<boolean>(async (resolve) => {
    let rewarded = false

    // 리워드 획득 리스너
    const rewardListener = await AdMob.addListener(
      RewardAdPluginEvents.Rewarded, 
      (reward: AdMobRewardItem) => {
        console.log('[AdMob] User earned reward:', reward)
        rewarded = true
      }
    )

    // 광고 닫힘 리스너
    const dismissListener = await AdMob.addListener(
      RewardAdPluginEvents.Dismissed, 
      async () => {
        console.log('[AdMob] Ad dismissed, rewarded:', rewarded)
        
        // 리스너 정리
        await rewardListener.remove()
        await dismissListener.remove()
        
        // 다음 광고 미리 로드
        rewardAdLoaded = false
        preloadRewardAd()
        
        resolve(rewarded)
      }
    )

    // 광고 표시
    try {
      await AdMob.showRewardVideoAd()
    } catch (error) {
      console.error('[AdMob] Failed to show reward ad:', error)
      await rewardListener.remove()
      await dismissListener.remove()
      resolve(false)
    }
  })
}

// 광고 가능 여부 확인
export function isAdAvailable(): boolean {
  return Capacitor.isNativePlatform() && admobInitialized && rewardAdLoaded
}
