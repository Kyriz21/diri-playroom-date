import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  LOVE_QUESTIONS,
  LOVE_MATCH_MODES,
  getLoveMatchMode,
  selectLoveQuestionsForMode,
  loveProfile,
  calculateLoveMatch,
  colorAccuracy,
  colorHex,
  makeColor,
  makeDistinctColor,
  createRandomSeed,
  selectLoveQuestions,
  IQ_QUESTIONS,
  selectIQQuestions,
  seededShuffle,
  scoreIqAnswers
} from '../js/games/brain-game-logic.js';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');

test('Love Match memiliki 240 pertanyaan seimbang dan tiga mode sesi 16, 32, serta 80 soal', () => {
  assert.equal(LOVE_QUESTIONS.length, 240);
  assert.equal(new Set(LOVE_QUESTIONS.map(question => question.id)).size, 240);
  assert.equal(new Set(LOVE_QUESTIONS.map(question => question.prompt.trim().toLowerCase())).size, 240);
  for (const axis of ['I/E', 'S/N', 'T/F', 'J/P']) {
    assert.equal(LOVE_QUESTIONS.filter(question => question.axis === axis).length, 60, `${axis} harus memiliki 60 pertanyaan`);
  }
  for (const question of LOVE_QUESTIONS) {
    assert.ok(question.prompt && question.a && question.b);
    assert.notEqual(question.a, question.b);
  }
  assert.deepEqual(LOVE_MATCH_MODES.map(mode => [mode.id, mode.count, mode.perAxis]), [
    ['short', 16, 4], ['standard', 32, 8], ['full', 80, 20]
  ]);
  for (const mode of LOVE_MATCH_MODES) {
    const first = selectLoveQuestionsForMode(1001, mode.id);
    const second = selectLoveQuestionsForMode(2002, mode.id);
    assert.equal(first.length, mode.count);
    assert.equal(new Set(first.map(question => question.id)).size, mode.count);
    for (const axis of ['I/E', 'S/N', 'T/F', 'J/P']) {
      assert.equal(first.filter(question => question.axis === axis).length, mode.perAxis, `${mode.label} harus seimbang pada ${axis}`);
    }
    assert.notDeepEqual(first.map(question => question.id), second.map(question => question.id));
  }
  assert.equal(getLoveMatchMode('unknown').id, 'standard');
});

test('Love Match memetakan A ke I/S/T/J dan B ke E/N/F/P pada bank soal terpilih', () => {
  const questions = selectLoveQuestions(20261128, 8);
  const introverted = loveProfile(Array(questions.length).fill('A'), questions);
  assert.equal(introverted.code, 'ISTJ');
  const extroverted = loveProfile(Array(questions.length).fill('B'), questions);
  assert.equal(extroverted.code, 'ENFP');
  assert.ok(introverted.description && introverted.strengths && introverted.communication && introverted.relationship && introverted.growth);
});

test('Love Match menghitung kecocokan sempurna dan nol secara konsisten pada 32 soal', () => {
  const questions = selectLoveQuestions(20261128, 8);
  const same = Array(questions.length).fill('A');
  const perfect = calculateLoveMatch(same, [...same], questions);
  assert.equal(perfect.score, 100);
  assert.equal(perfect.matched, questions.length);
  assert.ok(Object.values(perfect.axes).every(value => value === 100));

  const opposite = calculateLoveMatch(same, Array(questions.length).fill('B'), questions);
  assert.equal(opposite.score, 0);
  assert.equal(opposite.matched, 0);
  assert.ok(Object.values(opposite.axes).every(value => value === 0));
});

test('Love Match menerima bentuk objek Firebase dengan indeks jawaban numerik', () => {
  const questions = selectLoveQuestions(77, 8);
  const answers = Object.fromEntries(Array.from({ length: questions.length }, (_, index) => [index, 'A']));
  assert.equal(loveProfile(answers, questions).code, 'ISTJ');
  assert.equal(calculateLoveMatch(answers, answers, questions).score, 100);
});

test('Color Match menghasilkan warna dalam batas aman dan mengubahnya ke hex', () => {
  const color = makeColor(() => 0.5);
  for (const channel of ['r', 'g', 'b']) {
    assert.ok(color[channel] >= 35 && color[channel] <= 220);
  }
  assert.match(colorHex({ r: 255, g: 0, b: 16 }), /^#[0-9a-f]{6}$/);
  assert.equal(colorHex({ r: 255, g: 0, b: 16 }), '#ff0010');
  const previous = [{ r: 100, g: 100, b: 100 }];
  const distinct = makeDistinctColor(previous, () => 0.9);
  assert.ok(['r','g','b'].some(key => Math.abs(distinct[key] - previous[0][key]) >= 24));
});

test('Color Match memberi akurasi 100 untuk warna yang sama dan menurunkan skor sesuai selisih', () => {
  assert.deepEqual(colorAccuracy({ r: 10, g: 20, b: 30 }, { r: 10, g: 20, b: 30 }), { error: 0, score: 100 });
  const imperfect = colorAccuracy({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 });
  assert.equal(imperfect.score, 0);
  assert.equal(imperfect.error, 255);
});


test('Color Match mendeklarasikan mutex transisi agar timer preview dapat masuk ke fase menebak', () => {
  const game = read('../js/games/color-match.js');
  assert.match(game, /let transitioning = false;/);
  assert.doesNotMatch(game, /let advancing = false;/);
  const previewTransition = game.slice(game.indexOf('async function updatePreviewToGuessing'), game.indexOf('function updatePreviewTimer'));
  assert.match(previewTransition, /role !== 'host' \|\| transitioning \|\| pub\.meta\?\.phase !== 'preview'/);
  assert.match(previewTransition, /phase: 'guessing'/);
  assert.match(previewTransition, /if \(result\.committed && result\.snapshot\?\.exists\(\)\)/);
  assert.match(previewTransition, /pub = \{ \.\.\.pub, meta: result\.snapshot\.val\(\) \}/);
  const scoringTransition = game.slice(game.indexOf('async function scoreRemoteIfReady'), game.indexOf('async function buildRemoteRoundResult'));
  assert.match(scoringTransition, /transitioning = true/);
  assert.match(scoringTransition, /finally \{ transitioning = false; \}/);
  assert.match(game, /draftGuess = \{ r: 128, g: 128, b: 128 \};/);
});

test('IQ Duel memiliki bank soal yang cukup dan semua jawaban berada dalam pilihan', () => {
  assert.equal(IQ_QUESTIONS.length, 100);
  assert.ok(new Set(IQ_QUESTIONS.map(question => question.id)).size === IQ_QUESTIONS.length);
  for (const question of IQ_QUESTIONS) {
    assert.equal(question.options.length, 4, `${question.id} harus memiliki empat opsi`);
    assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < question.options.length, `${question.id} punya indeks jawaban valid`);
    assert.ok(question.prompt && question.explanation);
  }
  assert.equal(IQ_QUESTIONS.filter(question => question.visualGrid?.length === 9).length, 5, 'lima soal memakai matriks 3×3');
});

test('IQ Duel seeded shuffle konsisten, tidak menghilangkan soal, dan dapat dipakai memilih 12 atau 20 ronde', () => {
  const first = seededShuffle(IQ_QUESTIONS, 20261127);
  const again = seededShuffle(IQ_QUESTIONS, 20261127);
  assert.deepEqual(first, again);
  assert.equal(new Set(first.map(question => question.id)).size, IQ_QUESTIONS.length);
  assert.equal(first.slice(0, 12).length, 12);
  assert.equal(first.slice(0, 20).length, 20);
  for (const count of [12, 20]) {
    const selected = selectIQQuestions(20261128, count);
    assert.equal(selected.length, count);
    const byFamily = selected.reduce((map, q) => { const key = q.category.split(' · ')[0]; map[key] = (map[key] || 0) + 1; return map; }, {});
    assert.ok(Object.keys(byFamily).length === 5);
    assert.ok(Math.max(...Object.values(byFamily)) - Math.min(...Object.values(byFamily)) <= 1);
  }
  assert.notDeepEqual(selectIQQuestions(11, 20).map(q => q.id), selectIQQuestions(22, 20).map(q => q.id));
});

test('IQ Duel menghitung jawaban benar, salah, dan kosong tanpa membocorkan sebelum hasil', () => {
  const questionSet = IQ_QUESTIONS.slice(0, 4);
  const result = scoreIqAnswers(questionSet, { 0: questionSet[0].answer, 1: -1, 2: questionSet[2].answer });
  assert.equal(result.total, 4);
  assert.equal(result.correct, 2);
  assert.equal(result.percentage, 50);
  assert.equal(result.details[0].isCorrect, true);
  assert.equal(result.details[1].isCorrect, false);
  assert.equal(result.details[3].selected, null);
});

test('tiga mini game brain terdaftar aktif dan hanya menyediakan Buat sesi serta Gabung sesi', () => {
  const constants = read('../js/constants.js');
  const app = read('../js/app.js');
  const rules = JSON.parse(read('../firebase-database.rules.json')).rules;
  for (const id of ['lovematch', 'colormatch', 'iqduel']) assert.match(constants, new RegExp(`id: '${id}'.*state: 'active'`));
  for (const [id, prefix] of [['lovematch', 'love'], ['colormatch', 'color'], ['iqduel', 'iq']]) {
    const cardStart = app.indexOf(`data-game-card="${id}"`);
    assert.notEqual(cardStart, -1, `${id} landing card exists`);
    const card = app.slice(cardStart, app.indexOf('</article>', cardStart));
    assert.match(card, new RegExp(`data-action="open-${prefix}-create"`));
    assert.match(card, new RegExp(`data-action="open-${prefix}-join"`));
    assert.equal((card.match(/data-action=/g) || []).length, 2, `${id} has exactly two actions`);
  }
  assert.doesNotMatch(app, /open-(?:love|color|iq)-solo|openSoloMiniGame|Main di HP ini/);
  const selection = rules.rooms.$roomCode.lobby.selections.$role['.validate'];
  const active = rules.rooms.$roomCode.lobby.activeSession['.validate'];
  const readyWrite = rules.rooms.$roomCode.lobby.ready.$role['.write'];
  const activeWrite = rules.rooms.$roomCode.lobby.activeSession['.write'];
  assert.match(readyWrite, /presence.*host.*connected/);
  assert.match(readyWrite, /presence.*guest.*connected/);
  assert.match(activeWrite, /presence.*host.*connected/);
  assert.match(activeWrite, /presence.*guest.*connected/);
  for (const id of ['lovematch', 'colormatch', 'iqduel']) {
    assert.match(selection, new RegExp(id));
    assert.match(active, new RegExp(id));
  }
});


test('semua kartu mini game memakai layout katalog konsisten dan hanya memiliki dua aksi room', () => {
  const app = read('../js/app.js');
  const css = read('../css/game-catalog.css');
  const ids = ['drawtogether', 'guesspartner', 'bombstorm', 'balloonpop', 'arcade', 'lovematch', 'colormatch', 'iqduel', 'typingrace'];
  const prefixes = ['draw', 'guess', 'bomb', 'balloon', 'arcade', 'love', 'color', 'iq', 'type'];
  for (let index = 0; index < ids.length; index += 1) {
    const cardStart = app.indexOf(`data-game-card="${ids[index]}"`);
    assert.notEqual(cardStart, -1, `${ids[index]} has a home card`);
    const card = app.slice(cardStart, app.indexOf('</article>', cardStart));
    assert.match(card, /class="game-catalog-index"/);
    assert.match(card, /class="game-catalog-info"/);
    const description = card.match(/<p>([^<]{35,})<\/p>/);
    assert.ok(description, `${ids[index]} must have a useful visible description`);
    assert.match(card, /class="game-catalog-preview"/);
    assert.match(card, /class="game-catalog-actions"/);
    assert.equal((card.match(/data-action=/g) || []).length, 2, `${ids[index]} must have exactly two actions`);
    assert.match(card, new RegExp(`data-action="open-${prefixes[index]}-(?:create|create)"`));
    assert.match(card, new RegExp(`data-action="open-${prefixes[index]}-join"`));
  }
  assert.match(css, /grid-template-areas: "index info preview actions"/);
  assert.match(css, /@media \(max-width: 620px\)/);
  assert.match(css, /\.game-catalog-info \{[\s\S]*?display: grid !important/);
  assert.match(css, /\.game-catalog-info p \{[\s\S]*?display: -webkit-box !important/);
  assert.doesNotMatch(app, /open-(?:love|color|iq)-solo|openSoloMiniGame|Main di HP ini/);
});

test('Firebase Rules membatasi pembacaan jawaban privat ke sesi aktif dan fase hasil yang sesuai', () => {
  const rules = JSON.parse(read('../firebase-database.rules.json')).rules;
  const expression = rules.privateRooms.$roomCode.$gameId.$sessionId.$uid['.read'];
  assert.match(expression, /lovematch/);
  assert.match(expression, /colormatch/);
  assert.match(expression, /iqduel/);
  assert.match(expression, /phase/);
  assert.match(expression, /scoring/);
  const privateRounds = rules.privateRooms.$roomCode.$gameId.$sessionId.$uid.rounds.$roundKey;
  assert.match(privateRounds['.validate'], /\$gameId !== 'guesspartner'/);
  assert.match(privateRounds.target['.validate'], /colormatch/);
  assert.match(privateRounds.guess['.validate'], /colormatch/);
  assert.match(expression, /activeSession.*gameId/);
  assert.match(expression, /activeSession.*sessionId/);
  const privateWrite = rules.privateRooms.$roomCode.$gameId.$sessionId.$uid['.write'];
  assert.match(privateWrite, /activeSession.*gameId/);
  assert.match(privateWrite, /activeSession.*sessionId/);
  for (const source of ['love-match.js', 'color-match.js', 'iq-duel.js']) {
    const game = read(`../js/games/${source}`);
    assert.match(game, /privateRooms/);
    assert.match(game, /onValue/);
  }
});


test('Love Match melompat langsung ke rekap hasil dan perbandingan jawaban responsif, bukan tabel lebar', () => {
  const game = read('../js/games/love-match.js');
  const css = read('../css/brain-games.css');
  assert.match(game, /phase: 'result', finishedAt/);
  assert.match(game, /REKAPAN LOVE MATCH/);
  assert.match(game, /lm-review-group/);
  assert.match(game, /lm-answer-item/);
  assert.doesNotMatch(game, /lm-answer-table/);
  assert.match(css, /lm-answer-player-grid/);
  assert.match(css, /@media\(max-width:520px\)/);
  assert.doesNotMatch(game, /function revealView\(/);
  assert.doesNotMatch(game, /function nextReveal\(/);
  assert.doesNotMatch(game, /next-reveal/);
});

test('Love Match menawarkan mode pada setup lokal dan host room serta menyimpan mode bersama dengan question IDs', () => {
  const game = read('../js/games/love-match.js');
  const app = read('../js/app.js');
  assert.match(app, /Pilih mode 16, 32, atau 80 pertanyaan dari bank 240 soal/);
  assert.match(app, /01 \/ 80 MAX/);
  assert.match(game, /function modePicker\(/);
  assert.match(game, /function setupLocal\(/);
  assert.match(game, /function setupRemote\(/);
  assert.match(game, /data-lm-mode/);
  assert.match(game, /selectLoveQuestionsForMode\(createRandomSeed\(\), mode\.id\)/);
  assert.match(game, /modeId: mode\.id/);
  assert.match(game, /total: questions\.length/);
  assert.match(game, /setQuestionSet\(pub\.questionIds, pub\.meta\?\.modeId\)/);
});

test('Love Match mengekspor laporan visual siap cetak PDF, bukan JSON atau CSV', () => {
  const game = read('../js/games/love-match.js');
  assert.match(game, /function printableReport\(/);
  assert.match(game, /@page\{size:A4/);
  assert.match(game, /Simpan sebagai PDF/);
  assert.match(game, /window\.open\('', '_blank'\)/);
  assert.match(game, /data-bm-action=\"download-pdf\"/);
  assert.doesNotMatch(game, /download-json|download-csv|application\/json|text\/csv/);
});

test('Color Match menghapus Duet dari pilihan sesi baru dan hanya menawarkan Versus', () => {
  const game = read('../js/games/color-match.js');
  const constants = read('../js/constants.js');
  const app = read('../js/app.js');
  const setupStart = game.indexOf('function setupPanel()');
  const setupEnd = game.indexOf('function colorPreview()', setupStart);
  const setup = game.slice(setupStart, setupEnd);
  assert.notEqual(setupStart, -1);
  assert.doesNotMatch(setup, /data-cm-setting=\"mode\"|<option[^>]*value=\"duet\"|Mode permainan/);
  assert.match(setup, /Color Match · Versus/);
  assert.match(setup, /VERSUS · ADU AKURASI/);
  assert.match(setup, /data-cm-setting=\"difficulty\"/);
  assert.match(constants, /description: 'Ingat warna target yang sama, susun kembali dengan slider RGB, dan adu akurasi selama lima ronde\.'/);
  assert.match(app, /Color Match <i>◉<\/i><\/h2><p>Ingat warna yang ditampilkan, lalu susun kembali menggunakan slider merah, hijau, dan biru\. Tebakan yang paling mendekati mendapat skor tertinggi\./);
});

test('Color Match memaksa semua sesi baru ke Versus dan memigrasikan room Duet lama yang belum dimulai', () => {
  const game = read('../js/games/color-match.js');
  const seedStart = game.indexOf('async function seedRemote()');
  const seedEnd = game.indexOf('async function startRound(', seedStart);
  const seed = game.slice(seedStart, seedEnd);
  const startStart = game.indexOf('async function startRemoteGame()');
  const startEnd = game.indexOf('async function submitRemoteGuess()', startStart);
  const start = game.slice(startStart, startEnd);
  assert.match(seed, /mode: 'versus', difficulty: 'normal'/);
  assert.match(seed, /existing\.meta\?\.phase === 'setup' && existing\.settings\?\.mode === 'duet'/);
  assert.match(seed, /mode: 'versus', clueRole: null/);
  assert.match(start, /mode: 'versus'/);
  assert.doesNotMatch(start, /clueRole/);
  assert.match(game, /Existing setup rooms created with the retired Duet mode are migrated/);
  assert.match(game, /Already-running legacy Duet rounds remain readable/);
});

test('Color Match Versus membutuhkan tebakan kedua pemain dan menilai keduanya', () => {
  const game = read('../js/games/color-match.js');
  assert.match(game, /pub\.submissions\?\.host === true && pub\.submissions\?\.guest === true/);
  assert.match(game, /const rows = mode === 'duet' \? \['guest'\] : standalone \? \['host'\] : \['host', 'guest'\]/);
  assert.match(game, /nextTotals\.host \+= scores\.host; nextTotals\.guest \+= scores\.guest/);
  assert.match(game, /data-cm-setting=\"difficulty\"/);
  assert.doesNotMatch(game, /data-cm-setting=\"mode\"/);
});

test('Color Match mengumpulkan lima hasil ronde dan menampilkannya sebagai satu rekap kartu', () => {
  const game = read('../js/games/color-match.js');
  assert.match(game, /roundResults/);
  assert.match(game, /phase: 'scoring'/);
  assert.match(game, /phase: 'finished'/);
  assert.match(game, /function recapRoundCard/);
  assert.match(game, /cm-recap-grid/);
  assert.match(game, /function startRemoteGame/);
  assert.match(game, /makeDistinctColor/);
  assert.match(game, /Menyiapkan warna acak/);
  assert.match(game, /const average = r => standalone \? Number\(totals\[r\] \|\| 0\) : Math\.round\(Number\(totals\[r\] \|\| 0\) \/ Math\.max\(1, results\.length\)\)/);
  assert.doesNotMatch(game, /function revealPanel\(/);
  assert.doesNotMatch(game, /function localReveal\(/);
  assert.doesNotMatch(game, /data-cm-action="continue"/);
});

test('IQ Duel memakai satu panel hasil akhir dengan skor dan kartu pembahasan, bukan layar hasil per ronde', () => {
  const game = read('../js/games/iq-duel.js');
  assert.match(game, /function resultPanel/);
  assert.match(game, /iq-score-grid/);
  assert.match(game, /iq-review-list/);
  assert.match(game, /Ringkasan per kategori/);
  assert.match(game, /Jawaban benar/);
  assert.match(game, /hostAnswer/);
  assert.match(game, /selectIQQuestions/);
  assert.doesNotMatch(game, /data-iq-action="next-result"/);
});
