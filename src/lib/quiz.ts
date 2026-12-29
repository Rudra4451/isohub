export type OsCandidateId = 'windows-11' | 'windows-10' | 'ubuntu' | 'linux-mint' | 'macos';

export interface QuizAnswers {
  hardware: 'apple-silicon-mac' | 'intel-mac' | 'modern-pc' | 'older-pc';
  primaryUse: 'gaming' | 'development' | 'general' | 'creative';
  experience: 'beginner' | 'intermediate' | 'advanced';
  privacy: 'low' | 'medium' | 'high';
  budget: 'free-only' | 'flexible' | 'has-windows-key';
}

export interface QuizCandidateResult {
  id: OsCandidateId;
  score: number;
  maxScore: number;
  reasons: string[];
  tradeOffs: string[];
}

export interface QuizResult {
  winners: QuizCandidateResult[];
  isTie: boolean;
  ranked: QuizCandidateResult[];
  excluded: Array<{ id: OsCandidateId; reason: string }>;
}

export interface QuizQuestion {
  id: keyof QuizAnswers;
  title: string;
  description: string;
  options: Array<{
    value: string;
    label: string;
    detail: string;
  }>;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'hardware',
    title: 'What hardware will you install on?',
    description: 'Hard compatibility filters run before scoring so unsupported systems are excluded.',
    options: [
      { value: 'modern-pc', label: 'Modern PC (UEFI + TPM 2.0)', detail: 'Typically manufactured around 2018 or newer' },
      { value: 'older-pc', label: 'Older PC (no TPM 2.0 or legacy BIOS)', detail: 'Struggles with Windows 11 requirements' },
      { value: 'apple-silicon-mac', label: 'Apple silicon Mac (M1 or newer)', detail: 'Eligible for macOS 27 Golden Gate' },
      { value: 'intel-mac', label: 'Intel-based Mac', detail: 'Not supported by macOS 27 Golden Gate' },
    ],
  },
  {
    id: 'primaryUse',
    title: 'What is the main job for this machine?',
    description: 'Software compatibility differs significantly between operating systems.',
    options: [
      { value: 'gaming', label: 'Gaming and anti-cheat multiplayer', detail: 'Windows still has the broadest native game support' },
      { value: 'development', label: 'Software development and servers', detail: 'Unix tooling, containers, and package managers' },
      { value: 'general', label: 'Browsing, office work, and daily use', detail: 'Stability and low maintenance' },
      { value: 'creative', label: 'Audio, video, and design workflows', detail: 'Commercial creative suites and color pipelines' },
    ],
  },
  {
    id: 'experience',
    title: 'How comfortable are you with troubleshooting an OS?',
    description: 'Helps balance out-of-the-box familiarity against flexibility.',
    options: [
      { value: 'beginner', label: 'Prefer familiar defaults', detail: 'Graphical tools and minimal setup' },
      { value: 'intermediate', label: 'Comfortable following guides', detail: 'Fine with occasional settings or terminal steps' },
      { value: 'advanced', label: 'Experienced power user', detail: 'Comfortable customizing drivers, partitions, or packages' },
    ],
  },
  {
    id: 'privacy',
    title: 'How important is minimizing telemetry and account requirements?',
    description: 'Distributions vary widely in default data collection and online account prompts.',
    options: [
      { value: 'low', label: 'Not a priority', detail: 'Compatibility matters more than defaults' },
      { value: 'medium', label: 'Somewhat important', detail: 'Prefer sensible controls without losing convenience' },
      { value: 'high', label: 'Very important', detail: 'Prefer open-source defaults with no mandatory cloud account' },
    ],
  },
  {
    id: 'budget',
    title: 'What is your license situation?',
    description: 'Paid licenses affect Windows options; Linux distributions are free.',
    options: [
      { value: 'free-only', label: 'Free software only', detail: 'No paid OS license' },
      { value: 'has-windows-key', label: 'I already have a Windows license', detail: 'Reinstalling or upgrading an existing licensed PC' },
      { value: 'flexible', label: 'Open to paying if needed', detail: 'License cost is not a blocker' },
    ],
  },
];

export const ALL_CANDIDATE_IDS: OsCandidateId[] = [
  'windows-11',
  'ubuntu',
  'linux-mint',
  'macos',
  'windows-10',
];

export function evaluateQuiz(answers: QuizAnswers): QuizResult {
  const excluded: Array<{ id: OsCandidateId; reason: string }> = [];
  const eligible = new Set<OsCandidateId>(ALL_CANDIDATE_IDS);

  // Hard filter 1: macOS 27 Golden Gate requires Apple silicon Mac hardware.
  if (answers.hardware !== 'apple-silicon-mac') {
    eligible.delete('macos');
    excluded.push({
      id: 'macos',
      reason:
        answers.hardware === 'intel-mac'
          ? 'macOS 27 Golden Gate dropped support for Intel-based Macs.'
          : 'macOS runs only on Apple Mac hardware.',
    });
  }

  // Hard filter 2: Windows 11 requires TPM 2.0 and UEFI on PC hardware.
  if (answers.hardware === 'older-pc') {
    eligible.delete('windows-11');
    excluded.push({
      id: 'windows-11',
      reason: 'Windows 11 officially requires TPM 2.0 and UEFI Secure Boot.',
    });
  }

  // Hard filter 3: Macs do not need Windows 10/11 recommended as primary desktop OS here.
  if (answers.hardware === 'apple-silicon-mac') {
    eligible.delete('windows-11');
    eligible.delete('windows-10');
    excluded.push(
      { id: 'windows-11', reason: 'Apple silicon Macs are designed for macOS (or Linux via Asahi); bare-metal Windows is unsupported.' },
      { id: 'windows-10', reason: 'Standard support ended in Oct 2025 and Apple silicon Macs do not officially run Windows 10.' }
    );
  } else if (answers.hardware === 'intel-mac') {
    eligible.delete('windows-11');
    excluded.push({
      id: 'windows-11',
      reason: 'Most Intel Macs lack official TPM 2.0 support required by Windows 11.',
    });
  }

  const state: Record<OsCandidateId, { score: number; reasons: string[]; tradeOffs: string[] }> = {
    'windows-11': { score: 0, reasons: [], tradeOffs: [] },
    'windows-10': { score: 0, reasons: [], tradeOffs: [] },
    ubuntu: { score: 0, reasons: [], tradeOffs: [] },
    'linux-mint': { score: 0, reasons: [], tradeOffs: [] },
    macos: { score: 0, reasons: [], tradeOffs: [] },
  };

  const add = (id: OsCandidateId, pts: number, reason?: string) => {
    if (!eligible.has(id)) return;
    state[id].score += pts;
    if (reason) state[id].reasons.push(reason);
  };

  const note = (id: OsCandidateId, text: string) => {
    if (!eligible.has(id)) return;
    state[id].tradeOffs.push(text);
  };

  // Hardware suitability
  if (answers.hardware === 'apple-silicon-mac') {
    add('macos', 4, 'Built specifically for Apple silicon hardware.');
    note('ubuntu', 'Linux on Apple silicon requires specialized builds like Asahi rather than standard x86 ISOs.');
    note('linux-mint', 'Linux Mint 27 targets x86_64 PCs only.');
    // Mint and Ubuntu x86 ISOs are not native to Apple silicon, so exclude Mint explicitly
    eligible.delete('linux-mint');
    excluded.push({ id: 'linux-mint', reason: 'Linux Mint 27 is x86_64 only and does not run natively on Apple silicon.' });
  } else if (answers.hardware === 'older-pc') {
    add('linux-mint', 4, 'Runs smoothly on older 64-bit PCs without TPM 2.0.');
    add('ubuntu', 3, 'No TPM 2.0 requirement and active support until 2031.');
    add('windows-10', 1, 'Runs without TPM 2.0, though standard support ended Oct 14, 2025.');
    note('windows-10', 'Standard free support ended Oct 14, 2025; Consumer ESU ends Oct 12, 2027.');
  } else if (answers.hardware === 'intel-mac') {
    add('ubuntu', 3, 'Extends the useful life of Intel Macs with current security updates.');
    add('linux-mint', 3, 'Lightweight 64-bit Linux option for Intel Macs.');
    note('windows-10', 'Standard support ended Oct 14, 2025; Consumer ESU ends Oct 12, 2027.');
  } else {
    add('windows-11', 2, 'Your hardware meets Windows 11 UEFI and TPM 2.0 requirements.');
    add('ubuntu', 2, 'Well supported on modern UEFI PCs with Secure Boot.');
    add('linux-mint', 2, 'Works reliably on modern 64-bit UEFI PCs.');
    note('windows-10', 'Standard support ended Oct 14, 2025; Windows 11 is the supported choice on modern PCs.');
  }

  // Primary use
  switch (answers.primaryUse) {
    case 'gaming':
      add('windows-11', 4, 'Best compatibility with PC games, GPU drivers, and anti-cheat software.');
      add('windows-10', 2, 'Good legacy PC game compatibility.');
      add('ubuntu', 1, 'Many Steam games run via Proton, though kernel anti-cheat titles often do not.');
      add('linux-mint', 1, 'Supports Steam/Proton for many titles.');
      note('ubuntu', 'Some competitive multiplayer games block Linux due to anti-cheat.');
      note('linux-mint', 'Some competitive multiplayer games block Linux due to anti-cheat.');
      note('macos', 'PC gaming library is smaller than Windows.');
      break;
    case 'development':
      add('ubuntu', 4, 'First-class Linux tooling, Docker support, and 5-year LTS stability.');
      add('macos', 4, 'Unix foundation with strong native developer tooling.');
      add('linux-mint', 2, 'Uses Ubuntu 26.04 LTS packages underneath.');
      add('windows-11', 2, 'Supports WSL 2 for Linux dev workflows inside Windows.');
      break;
    case 'general':
      add('linux-mint', 4, 'Traditional desktop layout keeps everyday browsing and office tasks simple.');
      add('ubuntu', 3, 'Well documented for everyday desktop use.');
      add('macos', 3, 'Low maintenance on supported Apple silicon Macs.');
      add('windows-11', 2, 'Familiar interface if you already use Windows.');
      break;
    case 'creative':
      add('macos', 4, 'Strong ecosystem for audio, video, and design apps on Apple silicon.');
      add('windows-11', 3, 'Supports Adobe, CAD, and most commercial creative suites.');
      add('ubuntu', 1, 'Good for open-source tools like Blender, GIMP, and Kdenlive.');
      note('ubuntu', 'Adobe Creative Cloud apps do not run natively on Linux.');
      note('linux-mint', 'Adobe Creative Cloud apps do not run natively on Linux.');
      break;
  }

  // Experience
  switch (answers.experience) {
    case 'beginner':
      add('linux-mint', 3, 'Windows-like taskbar and menu reduce the learning curve.');
      add('macos', 2, 'Straightforward upgrades and built-in recovery.');
      add('windows-11', 2, 'Familiar to most desktop users.');
      break;
    case 'intermediate':
      add('ubuntu', 2, 'Large community makes finding answers easy.');
      add('linux-mint', 2, 'Simple defaults with room to customize.');
      add('windows-11', 1);
      add('macos', 1);
      break;
    case 'advanced':
      add('ubuntu', 3, 'Deep control over packages, services, and containers.');
      add('linux-mint', 2, 'Clean APT base without Snap defaults.');
      add('macos', 2, 'Unix terminal with commercial app support.');
      add('windows-11', 1);
      break;
  }

  // Privacy
  switch (answers.privacy) {
    case 'high':
      add('ubuntu', 3, 'Open source with minimal telemetry and no required cloud account.');
      add('linux-mint', 3, 'No mandatory online account or built-in ad surfaces.');
      add('macos', 1);
      note('windows-11', 'Includes more default telemetry and account prompts than Linux.');
      note('windows-10', 'Includes more default telemetry than Linux.');
      break;
    case 'medium':
      add('ubuntu', 2);
      add('linux-mint', 2);
      add('macos', 2, 'Provides clear system privacy controls.');
      break;
    case 'low':
      add('windows-11', 1);
      break;
  }

  // Budget
  switch (answers.budget) {
    case 'free-only':
      add('ubuntu', 3, 'Completely free and open source.');
      add('linux-mint', 3, 'Completely free and open source.');
      add('macos', 1, 'Included at no extra fee with supported Mac hardware.');
      note('windows-11', 'Requires a paid license or OEM activation.');
      note('windows-10', 'Requires a paid license or OEM activation.');
      break;
    case 'has-windows-key':
      add('windows-11', 3, 'Reuses your existing Windows license value.');
      add('windows-10', 1, 'Can activate with an existing Windows key.');
      break;
    case 'flexible':
      add('windows-11', 1);
      add('macos', 1);
      break;
  }

  const maxScore = 17; // 4 hardware + 4 use + 3 exp + 3 privacy + 3 budget

  const ranked: QuizCandidateResult[] = Array.from(eligible)
    .map((id) => ({
      id,
      score: state[id].score,
      maxScore,
      reasons: state[id].reasons,
      tradeOffs: state[id].tradeOffs,
    }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  const topScore = ranked.length > 0 ? ranked[0].score : 0;
  const winners = ranked.filter((r) => r.score === topScore);

  return {
    winners,
    isTie: winners.length > 1,
    ranked,
    excluded,
  };
}

export function encodeQuizParams(answers: QuizAnswers): string {
  const params = new URLSearchParams();
  params.set('hw', answers.hardware);
  params.set('use', answers.primaryUse);
  params.set('exp', answers.experience);
  params.set('priv', answers.privacy);
  params.set('bud', answers.budget);
  return params.toString();
}

export function decodeQuizParams(search: string): Partial<QuizAnswers> | null {
  const params = new URLSearchParams(search);
  const hw = params.get('hw');
  const use = params.get('use');
  const exp = params.get('exp');
  const priv = params.get('priv');
  const bud = params.get('bud');

  const valid = <T extends string>(v: string | null, allowed: readonly T[]): v is T =>
    v !== null && (allowed as readonly string[]).includes(v);

  if (!hw && !use && !exp && !priv && !bud) return null;

  const out: Partial<QuizAnswers> = {};
  if (valid(hw, ['apple-silicon-mac', 'intel-mac', 'modern-pc', 'older-pc'])) out.hardware = hw;
  if (valid(use, ['gaming', 'development', 'general', 'creative'])) out.primaryUse = use;
  if (valid(exp, ['beginner', 'intermediate', 'advanced'])) out.experience = exp;
  if (valid(priv, ['low', 'medium', 'high'])) out.privacy = priv;
  if (valid(bud, ['free-only', 'flexible', 'has-windows-key'])) out.budget = bud;
  return Object.keys(out).length > 0 ? out : null;
}

export function isCompleteAnswers(a: Partial<QuizAnswers>): a is QuizAnswers {
  return Boolean(a.hardware && a.primaryUse && a.experience && a.privacy && a.budget);
}
