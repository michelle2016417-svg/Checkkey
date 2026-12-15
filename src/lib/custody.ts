export type Phone = "iphone" | "android" | "both";
export type WaDest = "none" | "google" | "icloud" | "whatsapp";
export type WaLock = "off" | "password" | "key" | "passkey";

export type Answers = {
  phone: Phone;
  icloudBackup: boolean;
  adp: boolean;
  messagesInIcloud: boolean;
  screenLock: boolean;
  usesWhatsapp: boolean;
  waDest: WaDest;
  waLock: WaLock;
};

export const defaultAnswers: Answers = {
  phone: "both",
  icloudBackup: true,
  adp: false,
  messagesInIcloud: true,
  screenLock: true,
  usesWhatsapp: true,
  waDest: "google",
  waLock: "off",
};

export type Tone = "sealed" | "exposed" | "idle";

export type Verdict = {
  id: string;
  title: string;
  tone: Tone;
  holder: string;
  lose: string;
  fix: string;
};

export function verdicts(a: Answers): Verdict[] {
  const rows: Verdict[] = [];
  const showIos = a.phone === "iphone" || a.phone === "both";
  const showAnd = a.phone === "android" || a.phone === "both";

  if (showIos) {
    if (!a.icloudBackup) {
      rows.push({
        id: "ios",
        title: "iCloud Backup",
        tone: "idle",
        holder: "There is no device backup in iCloud. Apple cannot hand one over because it does not have one.",
        lose: "A lost or erased phone cannot be restored from iCloud. Anything only on the device is gone.",
        fix: "Leave it off if you do not want Apple to hold a copy. Photos, Drive, and Mail are separate and are not covered by this switch.",
      });
    } else if (a.adp) {
      rows.push({
        id: "ios",
        title: "iCloud Backup",
        tone: "sealed",
        holder: "You do. Advanced Data Protection keeps the backup key on your trusted devices. Apple cannot read the backup, including the Messages key inside it.",
        lose: "Without a trusted device, a recovery contact, or your recovery key, nobody — including Apple — can restore it.",
        fix: "Already the strong setting. Mail, Contacts, and Calendars stay readable by Apple even with this on. New UK Apple Accounts cannot turn this on.",
      });
    } else {
      rows.push({
        id: "ios",
        title: "iCloud Backup",
        tone: "exposed",
        holder: a.messagesInIcloud
          ? "Apple holds the backup keys. Because Messages in iCloud is on, that backup also contains the Messages encryption key, so message history is recoverable by Apple too."
          : "Apple holds the backup keys. The copy is encrypted on their servers, but they can decrypt it.",
        lose: "Signing in with the Apple Account on a new phone is enough to restore it. Forgetting the passcode does not lock Apple out.",
        fix: "Settings → your name → iCloud → Advanced Data Protection. You will need a recovery contact or a recovery key first.",
      });
    }
  }

  if (showAnd) {
    if (a.screenLock) {
      rows.push({
        id: "android",
        title: "Google Android backup",
        tone: "sealed",
        holder: "You do, via the screen lock. On Android 9 and later the backup key is wrapped by your PIN, pattern, or password and stored in Google’s Titan vault. The Google account password is not enough to open it.",
        lose: "Forget the screen lock and this app-data backup cannot be decrypted. Google support cannot reset that key. Too many wrong guesses and the vault locks.",
        fix: "Already the strong setting for app data. Google Photos, Drive, and Gmail in the same Google One quota are not end-to-end encrypted.",
      });
    } else {
      rows.push({
        id: "android",
        title: "Google Android backup",
        tone: "exposed",
        holder: "Google holds the keys. Without a screen lock, the backup is only encrypted at rest on Google’s side.",
        lose: "Anyone who can get into the Google account can restore the backup. There is no second secret.",
        fix: "Set a PIN, pattern, or password on the phone. Android 9 and later then binds the backup key to that secret.",
      });
    }
  }

  if (a.usesWhatsapp) {
    if (a.waDest === "none") {
      rows.push({
        id: "wa",
        title: "WhatsApp backup",
        tone: "idle",
        holder: "No cloud copy. Chats live on the phone. A local Android file is still encrypted, but there is nothing for Google or Apple to hand over.",
        lose: "A dead phone with no backup means the chats are gone.",
        fix: "Turn on a backup only if you also turn on end-to-end encrypted backup inside WhatsApp.",
      });
    } else if (a.waDest === "whatsapp" || a.waLock !== "off") {
      const how =
        a.waDest === "whatsapp"
          ? "WhatsApp’s own cloud storage is end-to-end encrypted and that cannot be switched off."
          : a.waLock === "key"
            ? "The 64-digit key never leaves you. WhatsApp, Meta, Google, and Apple do not have a copy."
            : a.waLock === "passkey"
              ? "A passkey on this device unlocks the backup. The cloud provider stores ciphertext only."
              : "A password unlocks a key kept in WhatsApp’s hardware vault. The cloud provider stores ciphertext only. A short password is the remaining weak point.";
      rows.push({
        id: "wa",
        title: "WhatsApp backup",
        tone: "sealed",
        holder: how,
        lose: "Lose the password, the 64-digit key, or the passkey and the backup is permanently unreadable. A new secret does not open the old file.",
        fix:
          a.waLock === "password"
            ? "If the password is short, switch to the 64-digit key and store it somewhere that is not this phone."
            : "Keep the secret off the phone. Screenshotting the 64-digit key is the same as giving the key away.",
      });
    } else {
      const where = a.waDest === "google" ? "Google" : "Apple";
      rows.push({
        id: "wa",
        title: "WhatsApp backup",
        tone: "exposed",
        holder: `${where} stores the backup under keys ${where} can use. Chat end-to-end encryption stops at this copy.`,
        lose: "Access to that cloud account is enough to restore the chats. You do not need a separate WhatsApp secret.",
        fix: "WhatsApp → Settings → Chats → Chat backup → End-to-end encrypted backup. Use a 64-digit key if you do not want the secret escrowed.",
      });
    }
  }

  return rows;
}

export function summary(rows: Verdict[]): { tone: Tone; line: string } {
  if (rows.length === 0) {
    return { tone: "idle", line: "Nothing selected. Turn on the copies you actually use." };
  }
  const exposed = rows.filter((r) => r.tone === "exposed").length;
  const sealed = rows.filter((r) => r.tone === "sealed").length;
  if (exposed === 0 && sealed > 0) {
    return { tone: "sealed", line: "Every backup you have on is sealed. Losing the secret means losing the copy." };
  }
  if (exposed > 0 && sealed === 0) {
    return {
      tone: "exposed",
      line: exposed === 1 ? "One backup can be read by the company that stores it." : `${exposed} backups can be read by the company that stores them.`,
    };
  }
  if (exposed > 0) {
    return { tone: "exposed", line: `${exposed} open, ${sealed} sealed. The open one is the one that matters.` };
  }
  return { tone: "idle", line: "No cloud backup is turned on. Nothing to seize, and nothing to restore." };
}
