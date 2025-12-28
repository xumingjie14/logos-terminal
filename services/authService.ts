// Hardcoded credentials as requested
const USERS: Record<string, string> = {
  'xumingjie': 'mingjie88888',
  'xuwenhai': 'wenhai88888',
  'xulongbin': 'longbin88888',
  'zhengjinbin': 'jinbin88888'
};

const TOTP_SECRET_BASE32 = 'JBSWY3DPEHPK3PXP';
const SESSION_KEY = 'mj_bloomberg_session_v1';
const LONG_SESSION_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 Days
const SHORT_SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 Hours

// --- TOTP ALGORITHM IMPLEMENTATION (Native JS, No external libs) ---

const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32toBuffer(str: string): Uint8Array {
  let bits = 0;
  let value = 0;
  let index = 0;
  const result = new Uint8Array(Math.ceil(str.length * 5 / 8));

  for (let i = 0; i < str.length; i++) {
    const char = str.charAt(i).toUpperCase();
    const val = base32chars.indexOf(char);
    if (val === -1) continue;
    
    value = (value << 5) | val;
    bits += 5;

    if (bits >= 8) {
      result[index++] = (value >>> (bits - 8)) & 0xFF;
      bits -= 8;
    }
  }
  return result;
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<ArrayBuffer> {
  const cryptoKey = await window.crypto.subtle.importKey(
    'raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  );
  return window.crypto.subtle.sign('HMAC', cryptoKey, message);
}

export const verifyTOTP = async (token: string, secretBase32: string = TOTP_SECRET_BASE32, windowSize = 1): Promise<boolean> => {
  try {
    const secretBytes = base32toBuffer(secretBase32);
    const time = Math.floor(Date.now() / 1000 / 30);
    
    // Check current window and adjacent windows to account for slight time drift
    for (let i = -windowSize; i <= windowSize; i++) {
        const t = time + i;
        const timeBytes = new Uint8Array(8);
        for (let j = 7; j >= 0; j--) {
            timeBytes[j] = t & 0xFF;
        }
        let temp = t;
        for(let k=7; k>=0; k--) {
            timeBytes[k] = temp & 0xff;
            temp = Math.floor(temp / 256);
        }

        const hash = await hmacSha1(secretBytes, timeBytes);
        const view = new DataView(hash);
        const offset = view.getUint8(19) & 0xf;
        const binary =
            ((view.getUint8(offset) & 0x7f) << 24) |
            ((view.getUint8(offset + 1) & 0xff) << 16) |
            ((view.getUint8(offset + 2) & 0xff) << 8) |
            (view.getUint8(offset + 3) & 0xff);

        const otp = binary % 1000000;
        const otpStr = otp.toString().padStart(6, '0');
        
        if (otpStr === token) return true;
    }
    return false;
  } catch (e) {
    console.error("TOTP Error", e);
    return false;
  }
};

// --- AUTH SERVICE API ---

export const authService = {
  login: (username: string, pass: string): boolean => {
    return USERS[username] === pass;
  },

  shouldRequire2FA: (): boolean => {
    const now = new Date();
    return now.getDate() === 1;
  },

  verify2FA: async (code: string): Promise<boolean> => {
    return await verifyTOTP(code);
  },

  setSession: (username: string, remember: boolean = false) => {
    const duration = remember ? LONG_SESSION_DURATION : SHORT_SESSION_DURATION;
    const session = {
      username,
      expiry: Date.now() + duration
    };
    
    // Use localStorage for both, but expiry differs. 
    // Ideally sessionStorage for non-remember, but simple approach is easier here.
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  checkSession: (): boolean => {
    try {
      const json = localStorage.getItem(SESSION_KEY);
      if (!json) return false;
      const session = JSON.parse(json);
      if (Date.now() > session.expiry) {
        localStorage.removeItem(SESSION_KEY);
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem(SESSION_KEY);
    window.location.reload();
  },
  
  getUser: (): string | null => {
      try {
          const json = localStorage.getItem(SESSION_KEY);
          if(!json) return null;
          return JSON.parse(json).username;
      } catch(e) { return null; }
  }
};