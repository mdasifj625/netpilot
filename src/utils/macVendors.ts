/**
 * Curated offline MAC OUI Vendor database.
 * Maps the first 3 octets (6 hex characters) of a BSSID or MAC address to its manufacturer.
 */
export const macVendors: Record<string, string> = {
  // Apple
  "0017F2": "Apple",
  "001C42": "Parallels / Apple",
  "002500": "Apple",
  "3C0754": "Apple",
  A470D6: "Apple",
  FCFC48: "Apple",
  D4A33D: "Apple",
  F0B479: "Apple",
  "28CFE9": "Apple",
  BC52B7: "Apple",
  // Samsung
  "001247": "Samsung",
  "1868CB": "Samsung",
  F47B5E: "Samsung",
  BC72B1: "Samsung",
  AC5A14: "Samsung",
  "5C0A5B": "Samsung",
  "8C7712": "Samsung",
  // Google
  "001A11": "Google",
  "2C5A0F": "Google",
  "3C5A37": "Google",
  F80F41: "Google",
  "546009": "Google",
  "18B430": "Google Nest",
  // Ubiquiti
  "00156D": "Ubiquiti",
  "002722": "Ubiquiti",
  "0418D6": "Ubiquiti",
  "24A43C": "Ubiquiti",
  "44D9E7": "Ubiquiti",
  "687251": "Ubiquiti",
  "7483C2": "Ubiquiti",
  "788A20": "Ubiquiti",
  "802AA8": "Ubiquiti",
  DC9FDB: "Ubiquiti",
  F09FC2: "Ubiquiti",
  // Cisco / Linksys / Meraki
  "00000C": "Cisco",
  "001370": "Cisco / Linksys",
  "001839": "Cisco",
  "0023EB": "Cisco",
  "00180A": "Cisco Meraki",
  "881544": "Cisco Meraki",
  // Aruba / HPE
  "000B86": "Aruba",
  "001A1E": "Aruba",
  "24DEC6": "Aruba",
  "6CF37F": "Aruba",
  // MikroTik
  "000C42": "MikroTik",
  "4C5E0C": "MikroTik",
  "64D154": "MikroTik",
  B869F4: "MikroTik",
  CC2DE0: "MikroTik",
  E48D8C: "MikroTik",
  // Asus
  "000EA6": "ASUS",
  "04D4C4": "ASUS",
  "08606E": "ASUS",
  "1C872C": "ASUS",
  "2C56DC": "ASUS",
  "382C4A": "ASUS",
  "50465D": "ASUS",
  "708BCD": "ASUS",
  AC9E17: "ASUS",
  // TP-Link
  "002719": "TP-Link",
  "503EAA": "TP-Link",
  EC086B: "TP-Link",
  C025E9: "TP-Link",
  "14CC20": "TP-Link",
  "50C7BF": "TP-Link",
  "60E327": "TP-Link",
  "98DAC4": "TP-Link",
  B04E26: "TP-Link",
  D807B6: "TP-Link",
  // D-Link
  "000D88": "D-Link",
  "18622C": "D-Link",
  "9094E4": "D-Link",
  "28107B": "D-Link",
  // Netgear
  "000FB5": "Netgear",
  "00146C": "Netgear",
  C03F0E: "Netgear",
  "100D7F": "Netgear",
  "20E52A": "Netgear",
  "9C3DCF": "Netgear",
  A00460: "Netgear",
  // Intel
  "0013E8": "Intel",
  "001CBF": "Intel",
  A434D9: "Intel",
  "48A917": "Intel",
  "3C970E": "Intel",
  "8C8D28": "Intel",
  // Huawei / Honor
  "001882": "Huawei",
  "00E0FC": "Huawei",
  "24DF6A": "Huawei",
  "4846FB": "Huawei",
  "70723C": "Huawei",
  // Xiaomi
  "04CF8C": "Xiaomi",
  "14F65A": "Xiaomi",
  "286C07": "Xiaomi",
  "34CE00": "Xiaomi",
  "640980": "Xiaomi",
  "7811DC": "Xiaomi",
  // ZTE / Nokia
  "0019C6": "ZTE",
  "34E0CF": "ZTE",
  "5422F8": "ZTE",
  "0019E4": "Nokia",
  "203233": "Nokia",
  // Amazon
  "0C47C9": "Amazon",
  "34D270": "Amazon",
  "44650D": "Amazon",
  "6854FD": "Amazon",
  "74C246": "Amazon",
  FC65DE: "Amazon",
  // IoT / Espressif / Raspberry Pi / Philips / Sonos
  "18FE34": "Espressif",
  "240AC4": "Espressif",
  "30AEA4": "Espressif",
  "84F3EB": "Espressif",
  A4CF12: "Espressif",
  B827EB: "Raspberry Pi",
  DCA632: "Raspberry Pi",
  E45F01: "Raspberry Pi",
  "001788": "Philips Hue",
  "000E58": "Sonos",
  "949F3E": "Sonos",
  B8E937: "Sonos",
  // HP / Dell / Lenovo / Sony / LG / Roku
  "000802": "Hewlett-Packard",
  "000F20": "Hewlett-Packard",
  "001422": "Dell",
  "180373": "Dell",
  "001F16": "Lenovo",
  "00014A": "Sony",
  "001C62": "LG",
  B0EE7B: "Roku",
  DC3A5E: "Roku",
  // Chipsets / Virtualization
  "00E04C": "Realtek",
  "001018": "Broadcom",
  "000CE7": "MediaTek",
  "080027": "VirtualBox",
  "000569": "VMware",
  "005056": "VMware",
};

/**
 * Resolves the manufacturer vendor name for a given MAC address or BSSID.
 */
export function resolveMacVendor(mac: string | null | undefined): string | null {
  if (!mac) return null;
  const clean = mac.replace(/[^a-fA-F0-9]/g, "").toUpperCase();
  if (clean.length < 6) return null;
  return macVendors[clean.substring(0, 6)] || null;
}

/**
 * Detects IEEE locally administered (randomized / private) MAC addresses.
 */
export function isRandomizedMac(mac: string | null | undefined): boolean {
  if (!mac) return false;
  const clean = mac.replace(/[^a-fA-F0-9]/g, "").toUpperCase();
  if (clean.length < 2) return false;
  const firstOctet = parseInt(clean.substring(0, 2), 16);
  return (firstOctet & 0x02) === 0x02;
}
