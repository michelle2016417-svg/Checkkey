import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { defaultAnswers, summary, verdicts, type Answers, type Tone, type WaDest, type WaLock, type Phone } from "@/lib/custody";

export const Route = createFileRoute("/")({ component: Home });

const STORAGE_KEY = "keyholder-answers";

function Home() {
  const [answers, setAnswers] = useState<Answers>(defaultAnswers);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setAnswers({ ...defaultAnswers, ...JSON.parse(raw) });
    } catch {
      /* keep defaults */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  }, [answers, ready]);

  const rows = verdicts(answers);
  const head = summary(rows);
  const showIos = answers.phone !== "android";
  const showAnd = answers.phone !== "iphone";

  function patch(partial: Partial<Answers>) {
    setAnswers((prev) => ({ ...prev, ...partial }));
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-20 pt-10 sm:px-8">
      <header className="mb-10">
        <p className="text-sm font-medium tracking-wide text-muted uppercase">Backup custody</p>
        <h1 className="mt-2 text-4xl leading-tight text-fg sm:text-5xl">Who holds the key</h1>
        <p className="mt-3 max-w-xl text-base text-muted">
          Answer what you actually have turned on. This does not connect to Apple, Google, or WhatsApp. It only tells you who can read each copy.
        </p>
      </header>

      <section className={`mb-8 rounded-2xl border border-line px-5 py-5 ${toneSurface(head.tone)}`}>
        <p className="text-xs font-medium tracking-wide uppercase opacity-70">Verdict</p>
        <p className="serif mt-1 text-2xl leading-snug">{head.line}</p>
      </section>

      <div className="flex flex-col gap-4">
        <Panel title="Phone">
          <Choice
            label="Which phone do you back up?"
            value={answers.phone}
            options={[
              ["iphone", "iPhone"],
              ["android", "Android"],
              ["both", "Both"],
            ]}
            onChange={(phone) => patch({ phone: phone as Phone })}
          />
          {showIos && (
            <>
              <Toggle label="iCloud Backup is on" hint="Settings → your name → iCloud → iCloud Backup" on={answers.icloudBackup} set={(icloudBackup) => patch({ icloudBackup })} />
              {answers.icloudBackup && (
                <>
                  <Toggle label="Advanced Data Protection is on" hint="Same iCloud screen, further down. Off for most people." on={answers.adp} set={(adp) => patch({ adp })} />
                  {!answers.adp && (
                    <Toggle label="Messages in iCloud is on" hint="Puts a copy of the Messages key into the backup while Advanced Data Protection is off." on={answers.messagesInIcloud} set={(messagesInIcloud) => patch({ messagesInIcloud })} />
                  )}
                </>
              )}
            </>
          )}
          {showAnd && (
            <Toggle label="Android screen lock is set" hint="PIN, pattern, or password. This is the backup secret on Android 9 and later." on={answers.screenLock} set={(screenLock) => patch({ screenLock })} />
          )}
        </Panel>

        <Panel title="WhatsApp">
          <Toggle label="I use WhatsApp" on={answers.usesWhatsapp} set={(usesWhatsapp) => patch({ usesWhatsapp })} />
          {answers.usesWhatsapp && (
            <>
              <Choice
                label="Where do chat backups go?"
                value={answers.waDest}
                options={[
                  ["none", "Nowhere"],
                  ["google", "Google"],
                  ["icloud", "iCloud"],
                  ["whatsapp", "WhatsApp cloud"],
                ]}
                onChange={(waDest) => patch({ waDest: waDest as WaDest })}
              />
              {answers.waDest !== "none" && answers.waDest !== "whatsapp" && (
                <Choice
                  label="End-to-end encrypted backup"
                  value={answers.waLock}
                  options={[
                    ["off", "Off"],
                    ["password", "Password"],
                    ["key", "64-digit key"],
                    ["passkey", "Passkey"],
                  ]}
                  onChange={(waLock) => patch({ waLock: waLock as WaLock })}
                />
              )}
            </>
          )}
        </Panel>
      </div>

      <section className="mt-10 flex flex-col gap-4">
        <h2 className="text-2xl">What that means</h2>
        {rows.map((row) => (
          <article key={row.id} className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-medium">{row.title}</h3>
              <Mark tone={row.tone} />
            </div>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <Row k="Who can read it" v={row.holder} />
              <Row k="If you lose the secret" v={row.lose} />
              <Row k="What to change" v={row.fix} />
            </dl>
          </article>
        ))}
      </section>

      <p className="mt-8 text-xs leading-relaxed text-muted">
        Covers device backups and WhatsApp’s cloud copy. It does not cover mail, Google Photos, or iCloud Photos unless a row says so. Assumes a current phone: Android 9 or later, iOS 16.2 or later for Advanced Data Protection.
      </p>
    </main>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface px-5 py-4">
      <h2 className="mb-2 text-lg">{title}</h2>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="font-medium text-fg">{k}</dt>
      <dd className="mt-0.5 text-muted">{v}</dd>
    </div>
  );
}

function Mark({ tone }: { tone: Tone }) {
  const label = tone === "sealed" ? "Sealed" : tone === "exposed" ? "Open" : "No copy";
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${tonePill(tone)}`}>{label}</span>
  );
}

function Toggle({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => set(!on)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-sealed" : "bg-surface-2"}`}
      >
        <span className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-fg transition-transform ${on ? "translate-x-6 bg-sealed-ink" : ""}`} />
      </button>
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="py-3">
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([id, text]) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(id)}
              className={`min-h-11 rounded-full border px-4 text-sm ${active ? "border-sealed bg-sealed text-sealed-ink" : "border-line bg-surface-2 text-fg"}`}
            >
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function toneSurface(tone: Tone) {
  if (tone === "sealed") return "bg-sealed text-sealed-ink";
  if (tone === "exposed") return "bg-exposed text-exposed-ink";
  return "bg-surface text-fg";
}

function tonePill(tone: Tone) {
  if (tone === "sealed") return "bg-sealed text-sealed-ink";
  if (tone === "exposed") return "bg-exposed text-exposed-ink";
  return "bg-surface-2 text-fg";
}
