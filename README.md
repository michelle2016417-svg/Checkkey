# Who Holds the Key

A backup-custody checker. Answer what you actually have turned on — iCloud Backup, Advanced Data Protection, Messages in iCloud, Android screen lock, WhatsApp backup destination and encryption — and it tells you who can read each copy, what happens if you lose the secret, and what to change.

It does not connect to Apple, Google, or WhatsApp. Answers are not saved between visits, because settings can change.

Live version: https://muse.ai/s/who-holds-the-key-xexm6xbu65uxgxdxy/H4mWQCc6-FDVM6t4MVWiJ_CfyZdlDeAchLWsW4KnyfU

Core logic: `src/lib/custody.ts`. Page: `src/routes/index.tsx`.
