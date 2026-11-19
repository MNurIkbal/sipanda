/**
 * Utility enkripsi dan dekripsi token verifikasi dokumen SIPANDA.
 * Menghasilkan token hex yang aman, tidak memperlihatkan ID asli dokumen pada URL QR Code.
 */

// Kunci internal tetap untuk enkripsi token verifikasi
const SECRET_KEY = "sipanda-bin-2026-secret-verification-token";

/**
 * Enkripsi ID dokumen menjadi hex token yang tidak dapat ditebak.
 */
export function encryptDocId(id: number | string): string {
  const strId = String(id).trim();
  if (!strId) return "";

  // Buat payload dengan prefix dan postfix verifikasi
  const payload = `SPD:${strId}:BIN`;
  
  let result = "";
  for (let i = 0; i < payload.length; i++) {
    const keyChar = SECRET_KEY.charCodeAt(i % SECRET_KEY.length);
    const charCode = payload.charCodeAt(i) ^ keyChar;
    result += charCode.toString(16).padStart(2, "0");
  }

  return result;
}

/**
 * Dekripsi hex token kembali ke ID dokumen asli.
 * Mendukung backward-compatibility jika parameter adalah numeric ID.
 */
export function decryptDocId(token: string): string | null {
  if (!token) return null;
  const cleanToken = token.trim();

  // Backward compatibility: Jika sudah angka murni
  if (/^\d+$/.test(cleanToken)) {
    return cleanToken;
  }

  // Token hex harus genap
  if (cleanToken.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleanToken)) {
    return null;
  }

  try {
    let payload = "";
    for (let i = 0; i < cleanToken.length; i += 2) {
      const hexByte = cleanToken.substr(i, 2);
      const charCode = parseInt(hexByte, 16);
      const keyIndex = (i / 2) % SECRET_KEY.length;
      const keyChar = SECRET_KEY.charCodeAt(keyIndex);
      payload += String.fromCharCode(charCode ^ keyChar);
    }

    const parts = payload.split(":");
    if (parts.length >= 3 && parts[0] === "SPD" && parts[2] === "BIN") {
      return parts[1];
    }
  } catch (e) {
    // Abaikan kegagalan parse
  }

  return null;
}
