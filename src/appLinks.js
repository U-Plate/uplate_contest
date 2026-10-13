export const APP_STORE_IOS = "https://apps.apple.com/us/app/uplate/id6752828206";
export const APP_STORE_ANDROID =
  "https://play.google.com/store/apps/details?id=com.njr.boilerFuel";

export function isAndroid() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  return /android/i.test(ua);
}

export function getAppStoreLink() {
  return isAndroid() ? APP_STORE_ANDROID : APP_STORE_IOS;
}
