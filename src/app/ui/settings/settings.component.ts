import { DEFAULT_TARGETS, parseTargets } from '../../core/meals/totals';
import { Targets } from '../../core/types';
import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { AiError, AiErrorKind, MODEL_LIGHT } from '../../core/ai/client';
import { requestPersistence } from '../../core/persistence';
import { Backup, VoiceId } from '../../core/types';
import { dayKey } from '../../core/dates';
import { MIN_PASS, SyncError, SyncErrorKind, pullSync, pushSync } from '../../core/sync/gist';

const SYNC_MESSAGES: Record<SyncErrorKind, string> = {
  'no-token': "Enregistre d'abord ton jeton GitHub.",
  'no-gist': 'Rien à récupérer : envoie d\'abord depuis un appareil.',
  'short-pass': `Le mot de passe doit faire au moins ${MIN_PASS} caractères.`,
  auth: 'Le jeton GitHub est refusé (droit « gist » nécessaire).',
  network: 'Pas de connexion internet.',
  'wrong-passphrase': 'Ce mot de passe ne convient pas. Rien n\'a été modifié.',
  invalid: 'Les données reçues sont illisibles. Rien n\'a été modifié.',
  'too-big': 'La sauvegarde est trop volumineuse pour cette méthode.',
  server: 'GitHub ne répond pas pour l\'instant.',
};

const MESSAGES: Record<AiErrorKind, string> = {
  'no-key': 'Aucune clé enregistrée.',
  auth: 'La clé est refusée.',
  network: 'Pas de connexion internet.',
  rate: 'Trop de demandes, réessaie dans un moment.',
  server: 'Le service est en panne, réessaie plus tard.',
  'bad-response': 'Réponse inattendue du service.',
};
export function describeAiError(kind: AiErrorKind): string { return MESSAGES[kind]; }
export function backupFilename(now: Date): string { return `compagnon-${dayKey(now, 0)}.json`; }

const VOICE_OPTIONS: { id: VoiceId; label: string }[] = [
  { id: 'doux', label: 'Doux' }, { id: 'batman', label: 'Batman' },
  { id: 'tyler', label: 'Tyler Durden' }, { id: 'bateman', label: 'Patrick Bateman' },
];

@Component({
  selector: 'app-settings',
  template: `
    <main class="screen settings">
      <a href="#/">← Retour</a>
      <h1>Réglages</h1>

      <div class="group" id="keys-and-backups"><h2>Clés, sauvegardes, synchronisation</h2>
      <section>
        <h3>Clé d'accès</h3>
        <input #keyBox id="api-key" aria-label="Clé d'accès" type="password" autocomplete="off" placeholder="Colle ta clé ici"
               [value]="keyInput()" (input)="keyInput.set($any($event.target).value)" />
        <button id="save-key" type="button" (click)="saveKey(keyBox)">Enregistrer</button>
        @if (maskedKey()) { <p>Clé enregistrée (…{{ maskedKey() }})</p> }
        <button id="test-connection" type="button" (click)="testConnection()">Tester la connexion</button>
        @if (testResult()) { <p id="test-result">{{ testResult() }}</p> }
      </section>

      <section>
        <h3>Clé pour les images (facultatif)</h3>
        <input #imgBox id="image-key" aria-label="Clé pour les images" type="password" autocomplete="off" placeholder="Colle ta clé ici"
               [value]="imageKeyInput()" (input)="imageKeyInput.set($any($event.target).value)" />
        <button id="save-image-key" type="button" (click)="saveImageKey(imgBox)">Enregistrer</button>
        @if (maskedImageKey()) { <p id="image-key-saved">Clé enregistrée (…{{ maskedImageKey() }})</p> }
        <p class="note">Sert seulement à imaginer des tenues (écran Tenues), chez OpenAI. Chaque image coûte quelques centimes sur ton compte. Seule la liste des vêtements est envoyée : jamais ta photo ni tes données. Cette clé n'est pas incluse dans l'export.</p>
      </section>

      <section>
        <h3>Sauvegarde (fichier)</h3>
        <p id="storage-status">{{ storageProtected() === null ? '' : storageProtected() ? 'Stockage protégé' : 'Stockage non protégé : pense à exporter' }}</p>
        <button id="export" type="button" (click)="exportData()">Exporter une sauvegarde</button>
        <label>Importer une sauvegarde
          <input id="import" type="file" accept="application/json" (change)="importData($any($event.target))" />
        </label>
        @if (backupMessage()) { <p>{{ backupMessage() }}</p> }
      </section>

      <section id="sync">
        <h3>Synchroniser mes appareils (facultatif)</h3>
        <p class="note">Envoie tes données <strong>et tes clés API</strong> dans un Gist GitHub privé, chiffré avec un mot de passe que tu choisis : GitHub ne voit que du texte illisible. Sans ce mot de passe, personne ne peut le lire, toi non plus : note-le. Il n'est jamais enregistré ici. Crée un jeton « classic » avec le seul droit <em>gist</em> sur github.com/settings/tokens.</p>
        <input #tokBox id="sync-token" aria-label="Jeton GitHub" type="password" autocomplete="off" placeholder="Jeton GitHub (droit gist)"
               [value]="syncTokenInput()" (input)="syncTokenInput.set($any($event.target).value)" />
        <button id="sync-save-token" type="button" (click)="saveSyncToken(tokBox)">Enregistrer le jeton</button>
        @if (syncTokenSaved()) { <p id="sync-token-saved">Jeton enregistré.</p> }
        <input id="sync-pass" aria-label="Mot de passe de synchronisation" type="password" autocomplete="off" placeholder="Mot de passe de synchronisation"
               [value]="syncPass()" (input)="syncPass.set($any($event.target).value)" />
        <div class="row">
          <button id="sync-push" type="button" [disabled]="syncBusy()" (click)="syncPush()">Envoyer depuis cet appareil</button>
          <button id="sync-pull" type="button" class="quiet" [disabled]="syncBusy()" (click)="syncPullAsk.set(true)">Récupérer sur cet appareil</button>
        </div>
        @if (syncPullAsk()) {
          <div id="sync-pull-box" role="alert" class="note">
            <p>Récupérer remplace les données de cet appareil (et ses clés API) par celles du Gist.</p>
            <button id="sync-pull-confirm" type="button" (click)="syncPull()">Oui, remplacer</button>
            <button type="button" class="quiet" (click)="syncPullAsk.set(false)">Non, garder</button>
          </div>
        }
        <label class="inline"><input id="sync-auto" type="checkbox" [checked]="syncAuto()" (change)="setSyncAuto($any($event.target).checked)" /> Synchroniser automatiquement à l'ouverture (toutes les 6 h, demande que le mot de passe soit retenu)</label>
        @if (syncMessage()) { <p id="sync-msg" role="status">{{ syncMessage() }}</p> }
      </section>
      </div>

      <section>
        <h2>Voix du coach</h2>
        <select id="voice" aria-label="Voix du coach" [value]="voice()" (change)="setVoice($any($event.target).value)">
          @for (v of voices; track v.id) {
            <option [value]="v.id" [selected]="v.id === voice()">{{ v.label }}</option>
          }
        </select>
      </section>

      <section id="targets">
        <h2>Fourchettes de repères</h2>
        <p class="note">Des repères par jour affichés avec le total estimé : ils guident, ils ne sont pas des règles. Modifie-les quand tu veux (idéalement avec un diététicien).</p>
        @for (t of targetRows; track t.key) {
          <div class="target-row">
            <span>{{ t.label }} ({{ t.unit }})</span>
            <input [id]="'t-' + t.key + '-min'" type="text" inputmode="numeric" [attr.aria-label]="t.label + ' minimum'" [value]="tf()[t.key].min" (input)="setT(t.key, 'min', $any($event.target).value)" />
            <span>à</span>
            <input [id]="'t-' + t.key + '-max'" type="text" inputmode="numeric" [attr.aria-label]="t.label + ' maximum'" [value]="tf()[t.key].max" (input)="setT(t.key, 'max', $any($event.target).value)" />
          </div>
        }
        <button id="save-targets" type="button" (click)="saveTargets()">Enregistrer les repères</button>
        @if (targetsMsg()) { <p id="targets-msg" role="status">{{ targetsMsg() }}</p> }
      </section>

      <section>
        <h2>XP</h2>
        <label><input id="show-xp" type="checkbox" aria-label="Afficher l'XP (accueil et écran Muscu)" [checked]="showXp()" (change)="setShowXp($any($event.target).checked)" /> Afficher l'XP (accueil et écran Muscu)</label>
        <p class="note">L'XP ne baisse jamais. Tu peux la masquer quand tu veux : elle continue de s'accumuler en silence.</p>
      </section>

      <section>
        <h2>Rappel du soir</h2>
        <input id="reminder-time" aria-label="Heure du rappel" type="time" [value]="reminderTime()" (change)="setReminder($any($event.target).value)" />
        <a href="#/rappel">Créer le rappel (guide pas à pas)</a>
      </section>

      <section>
        <h2>Ce dont le coach se souvient</h2>
        @if (memory()) { <p id="memory-text">{{ memory() }}</p> } @else { <p>Rien pour l'instant.</p> }
        <button id="clear-memory" type="button" (click)="clearMemory()">Effacer</button>
      </section>

    </main>
  `,
})
export class SettingsComponent implements OnInit {
  private deps = inject(DEPS);
  voices = VOICE_OPTIONS;
  keyInput = signal('');
  maskedKey = signal<string | null>(null);
  testResult = signal('');
  voice = signal<VoiceId>('batman');
  storageProtected = signal<boolean | null>(null);
  backupMessage = signal('');
  memory = signal<string | null>(null);
  reminderTime = signal('');
  showXp = signal(true);
  targetRows = [
    { key: 'kcal', label: 'Énergie', unit: 'kcal' }, { key: 'carbs', label: 'Glucides', unit: 'g' },
    { key: 'protein', label: 'Protéines', unit: 'g' }, { key: 'fat', label: 'Lipides', unit: 'g' },
  ] as const;
  tf = signal<Record<'kcal' | 'carbs' | 'protein' | 'fat', { min: string; max: string }>>(this.toFields(DEFAULT_TARGETS));
  targetsMsg = signal('');
  private toFields(t: Targets) { const f = (r: { min: number; max: number }) => ({ min: String(r.min), max: String(r.max) }); return { kcal: f(t.kcal), carbs: f(t.carbs), protein: f(t.protein), fat: f(t.fat) }; }
  setT(k: 'kcal' | 'carbs' | 'protein' | 'fat', side: 'min' | 'max', v: string) { this.tf.update(f => ({ ...f, [k]: { ...f[k], [side]: v } })); }
  async saveTargets() {
    const t = parseTargets(this.tf());
    if (!t) { this.targetsMsg.set('Entre des nombres entiers, avec un minimum inférieur ou égal au maximum.'); return; }
    await this.deps.db.saveSettings({ targets: t });
    this.targetsMsg.set('Repères enregistrés.');
  }
  syncTokenInput = signal('');
  syncTokenSaved = signal(false);
  syncPass = signal('');
  syncBusy = signal(false);
  syncAuto = signal(false);
  syncMessage = signal('');
  syncPullAsk = signal(false);
  /** Remplaçable dans les tests. */
  syncFetch: typeof fetch = (...a) => fetch(...a);
  imageKeyInput = signal('');
  maskedImageKey = signal<string | null>(null);

  async ngOnInit() {
    const s = await this.deps.db.getSettings();
    this.voice.set(s.voice);
    this.showXp.set(s.showXp);
    this.tf.set(this.toFields(s.targets ?? DEFAULT_TARGETS));
    this.reminderTime.set(s.reminderTime ?? '');
    this.memory.set((await this.deps.db.getMemory())?.summary ?? null);
    this.maskedKey.set(s.apiKey ? s.apiKey.slice(-4) : null);
    this.maskedImageKey.set(s.imageKey ? s.imageKey.slice(-4) : null);
    this.syncTokenSaved.set(!!s.syncToken);
    this.syncAuto.set(!!s.syncAuto);
    this.storageProtected.set(await requestPersistence());
  }

  async saveKey(box: HTMLInputElement) {
    const key = this.keyInput().trim();
    if (!key) return;
    await this.deps.db.saveSettings({ apiKey: key });
    this.keyInput.set('');
    box.value = '';
    this.maskedKey.set(key.slice(-4));
  }

  async saveImageKey(box: HTMLInputElement) {
    const key = this.imageKeyInput().trim();
    if (!key) return;
    await this.deps.db.saveSettings({ imageKey: key });
    this.imageKeyInput.set('');
    box.value = '';
    this.maskedImageKey.set(key.slice(-4));
  }

  async testConnection() {
    this.testResult.set('…');
    try {
      await this.deps.ask({ model: MODEL_LIGHT, system: 'Réponds par un mot.', messages: [{ role: 'user', content: 'Bonjour' }], maxTokens: 10 });
      this.testResult.set('Ça fonctionne');
    } catch (e) {
      this.testResult.set(describeAiError(e instanceof AiError ? e.kind : 'bad-response'));
    }
  }

  async clearMemory() {
    await this.deps.db.saveMemory('', this.deps.now());
    this.memory.set(null);
  }

  async setReminder(v: string) {
    this.reminderTime.set(v);
    await this.deps.db.saveSettings({ reminderTime: v || null });
  }

  async setShowXp(v: boolean) {
    this.showXp.set(v);
    await this.deps.db.saveSettings({ showXp: v });
  }

  async setVoice(v: VoiceId) {
    this.voice.set(v);
    await this.deps.db.saveSettings({ voice: v });
  }

  async exportData() {
    const backup = await this.deps.db.exportAll();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFilename(this.deps.now());
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    this.backupMessage.set('Sauvegarde créée.');
  }

  async importData(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    if (!confirm('Remplacer toutes tes données par cette sauvegarde ?')) { input.value = ''; return; }
    try {
      const backup = JSON.parse(await file.text()) as Backup;
      await this.deps.db.importAll(backup);
      this.voice.set((await this.deps.db.getSettings()).voice);
      this.backupMessage.set('Sauvegarde importée.');
    } catch {
      this.backupMessage.set("Ce fichier n'est pas une sauvegarde valide.");
    }
  }

  async setSyncAuto(on: boolean) { this.syncAuto.set(on); await this.deps.db.saveSettings({ syncAuto: on }); }

  async saveSyncToken(box: HTMLInputElement) {
    const t = this.syncTokenInput().trim();
    if (!t) return;
    await this.deps.db.saveSettings({ syncToken: t });
    this.syncTokenInput.set(''); box.value = '';
    this.syncTokenSaved.set(true);
  }

  private async runSync(job: () => Promise<{ savedAt: string }>, done: (savedAt: string) => string) {
    this.syncBusy.set(true); this.syncMessage.set('…');
    try { this.syncMessage.set(done((await job()).savedAt)); }
    catch (e) { this.syncMessage.set(SYNC_MESSAGES[e instanceof SyncError ? e.kind : 'server']); }
    finally { this.syncBusy.set(false); }
  }
  syncPush() { return this.runSync(() => pushSync(this.deps, this.syncPass(), this.syncFetch), () => 'Envoyé, chiffré.'); }
  async syncPull() {
    this.syncPullAsk.set(false);
    await this.runSync(() => pullSync(this.deps, this.syncPass(), this.syncFetch), () => 'Données et clés récupérées.');
    const s = await this.deps.db.getSettings();
    this.voice.set(s.voice); this.showXp.set(s.showXp); this.reminderTime.set(s.reminderTime ?? '');
    this.maskedKey.set(s.apiKey ? s.apiKey.slice(-4) : null);
    this.maskedImageKey.set(s.imageKey ? s.imageKey.slice(-4) : null);
  }
}
