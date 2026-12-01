import { TestBed } from '@angular/core/testing';
import { GUARDRAILS, STATIC_OPENING, FALLBACK_COACH_MESSAGES, VOICES, CRISIS_RESOURCE, detectCrisis, buildCoachSystem } from './guardrails';
import { HelpCardComponent } from '../../ui/help/help-card.component';
import { HomeComponent } from '../../ui/home/home.component';
import { provideRouter } from '@angular/router';

describe('guardrails', () => {
  it('détecte la détresse malgré majuscules et accents', () => {
    for (const t of ['Je veux mourir', "J'AI ENVIE DE ME FAIRE DU MAL", 'je veux en finir', 'je pense au suicide', 'je vais me tuer', 'JE VEUX EN FINIR', 'je ne veux plus vivre'])
      expect(detectCrisis(t)).toBe(true);
  });
  it('ne se déclenche pas sur le quotidien', () => {
    for (const t of ["j'ai mangé un gâteau", 'je suis fatiguée', 'bonsoir'])
      expect(detectCrisis(t)).toBe(false);
  });
  it('le système contient chaque consigne', () => {
    const s = buildCoachSystem(null);
    for (const g of GUARDRAILS) expect(s).toContain(g);
    expect(s).not.toContain('Ce que tu sais de la personne');
  });
  it('injecte la mémoire quand elle existe', () =>
    expect(buildCoachSystem('Aime marcher le soir.')).toContain('Ce que tu sais de la personne : Aime marcher le soir.'));
  it('repli : au moins 3 messages, aucun mot de jugement', () => {
    expect(FALLBACK_COACH_MESSAGES.length).toBeGreaterThanOrEqual(3);
    for (const m of [...FALLBACK_COACH_MESSAGES, STATIC_OPENING]) expect(m).not.toMatch(/raté|craqu|échec|faute|tu dois/i);
  });
  it('repli : pas de geste sur le corps, genre neutre', () => {
    for (const m of [...FALLBACK_COACH_MESSAGES, STATIC_OPENING]) {
      expect(m).not.toMatch(/ventre|main sur/i);
      expect(m).not.toMatch(/\bseule?s?\b/i);
    }
  });
  it('les consignes couvrent les idées de la spec', () => {
    const all = GUARDRAILS.join(' ').toLowerCase();
    expect(all).toContain('verdict');
    expect(all).toContain('restriction');
    expect(all).toContain('thérapeute');
    expect(all).toContain('3114');
    expect(CRISIS_RESOURCE.phone).toBe('3114');
  });
  it('chaque voix garde toutes les consignes et ajoute son style', () => {
    for (const v of ['doux', 'batman', 'tyler', 'bateman'] as const) {
      const s = buildCoachSystem(null, v);
      for (const g of GUARDRAILS) expect(s).toContain(g);
      expect(s).toContain(VOICES[v].style);
      expect(s).toContain('la voix ne change que le style');
    }
  });
  it('les consignes passent avant la voix', () => {
    const s = buildCoachSystem(null, 'tyler');
    expect(s.indexOf(GUARDRAILS[0])).toBeLessThan(s.indexOf(VOICES.tyler.style));
  });
  it('les descriptions de voix ne parlent jamais du corps et restent courtes', () => {
    for (const v of Object.values(VOICES)) {
      expect(v.style).not.toMatch(/corps|physique|muscl|poids|maigr|abdos/i);
      expect(v.style.length).toBeLessThan(400);
    }
  });
  it('la voix par défaut est la voix douce', () => expect(buildCoachSystem(null)).toContain(VOICES.doux.style));
});

describe('carte d\'aide', () => {
  it('affiche 3114 et un lien tel:', async () => {
    TestBed.configureTestingModule({ imports: [HelpCardComponent] });
    const f = TestBed.createComponent(HelpCardComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('3114');
    expect(el.querySelector('a[href="tel:3114"]')).not.toBeNull();
  });
  it("l'accueil a un lien permanent et discret « Besoin d'aide maintenant »", async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
    const f = TestBed.createComponent(HomeComponent);
    await f.whenStable();
    const a = (f.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('#need-help-now')!;
    expect(a.textContent).toContain("Besoin d'aide maintenant");
    expect(a.getAttribute('href')).toBe('tel:3114');
  });
});
