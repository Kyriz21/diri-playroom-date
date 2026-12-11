import { db, ref, get, set, onValue, runTransaction } from '../firebase.js?v=0.52.4';
import { LOVE_QUESTIONS, LOVE_MATCH_MODES, getLoveMatchMode, calculateLoveMatch, selectLoveQuestionsForMode, createRandomSeed } from './brain-game-logic.js?v=0.52.3';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const roleName = role => role === 'host' ? 'Pemain 1' : 'Pemain 2';
const AXIS_INFO = {
  'I/E': { title:'Sumber energi', detail:'Introversi (I) biasanya mengisi energi lewat ruang pribadi dan interaksi yang lebih terpilih. Ekstraversi (E) cenderung mendapat energi dari interaksi dan aktivitas bersama.' },
  'S/N': { title:'Cara menerima informasi', detail:'Sensing (S) lebih memperhatikan fakta, detail, dan pengalaman konkret. Intuition (N) lebih tertarik pada pola, makna, dan kemungkinan yang belum terlihat.' },
  'T/F': { title:'Cara mengambil keputusan', detail:'Thinking (T) cenderung menimbang konsistensi dan alasan logis. Feeling (F) lebih menimbang nilai, dampak bagi orang, dan harmoni hubungan.' },
  'J/P': { title:'Cara mengatur kehidupan', detail:'Judging (J) nyaman dengan struktur, rencana, dan keputusan yang jelas. Perceiving (P) lebih menyukai fleksibilitas dan pilihan yang tetap terbuka.' }
};

function formatDate() {
  return new Date().toISOString().slice(0, 10);
}

export function mountLoveMatch(root, context) {
  const { code, session, room, role, player, standalone = false, onBack, toast = () => {} } = context;
  let selectedMode = 'standard';
  let questions = selectLoveQuestionsForMode(createRandomSeed(), selectedMode);
  const names = standalone ? { host: 'Pemain 1', guest: 'Pemain 2' } : { host: room.host?.name || 'Pemain 1', guest: room.guest?.name || 'Pemain 2' };
  const myUid = player?.uid || 'local';
  const base = standalone ? '' : `roomGames/${code}/${session.sessionId}/public`;
  const privateRoot = standalone ? '' : `privateRooms/${code}/lovematch/${session.sessionId}`;
  const baseRef = base ? ref(db, base) : null;
  let pub = {};
  let myAnswers = {};
  let partnerAnswers = {};
  let partnerAnswersLoaded = false;
  let phase = standalone ? 'setup' : 'waiting';
  let localNames = { ...names };
  let localAnswers = { host: {}, guest: {} };
  let localTurn = 'host';
  let localIndex = 0;
  let unsubscribePublic = null;
  let unsubscribeMine = null;
  let busy = false;
  let startBusy = false;
  let transitioning = false;
  let destroyed = false;

  function setQuestionSet(ids, modeId) {
    if (modeId) selectedMode = getLoveMatchMode(modeId).id;
    if (!Array.isArray(ids) || !ids.length) return;
    const selected = ids.map(id => LOVE_QUESTIONS.find(question => question.id === id)).filter(Boolean);
    if (selected.length) questions = selected;
  }

  function modePicker() {
    const activeMode = getLoveMatchMode(selectedMode);
    return `<fieldset class="lm-mode-fieldset"><legend>Pilih mode permainan</legend><div class="lm-mode-grid">${LOVE_MATCH_MODES.map(mode => `<label class="lm-mode-option ${mode.id === selectedMode ? 'is-selected' : ''}"><input type="radio" name="lm-mode" value="${mode.id}" data-lm-mode ${mode.id === selectedMode ? 'checked' : ''}><span class="lm-mode-option-copy"><strong>${esc(mode.label)}</strong><small>${mode.count} pertanyaan</small><em>${esc(mode.duration)}</em></span><i>${mode.id === selectedMode ? 'Dipilih' : 'Pilih'}</i></label>`).join('')}</div><p class="lm-mode-description" data-lm-mode-summary>${esc(activeMode.description)} Bank soal dipilih acak dan dibagi seimbang ke empat dimensi.</p></fieldset>`;
  }

  function render() {
    if (destroyed) return;
    const meta = pub.meta || {};
    const index = standalone ? localIndex : Number(meta.questionIndex || 0);
    const answers = standalone ? localAnswers[localTurn] : myAnswers;
    let view = '';
    if (standalone && phase === 'setup') view = setupLocal();
    else if (standalone && phase === 'handover') view = handoverLocal();
    else if (standalone && phase === 'answering') view = questionView(index, localTurn, answers[index], true);
    else if (standalone && phase === 'result') view = resultView(calculateLoveMatch(localAnswers.host, localAnswers.guest, questions), localNames, localAnswers, true);
    else if (!standalone && (!pub.meta || meta.phase === 'setup')) view = role === 'host' ? setupRemote() : waitingRemote();
    else if (!standalone && meta.phase === 'answering') view = questionView(index, role, answers[index], false);
    else if (!standalone && meta.phase === 'result') view = partnerAnswersLoaded
      ? resultView(calculateLoveMatch(partnerAnswers.host || {}, partnerAnswers.guest || {}, questions), names, { host: partnerAnswers.host || {}, guest: partnerAnswers.guest || {} }, false)
      : `<section class="bm-panel bm-center-panel"><div class="bm-big-icon">♡</div><h2>Menyiapkan hasil Love Match…</h2><p>Membuka jawaban kalian setelah kedua pemain menyelesaikan tes.</p></section>`;
    root.innerHTML = `<section class="bm-shell lm-shell"><header class="bm-header"><div><span class="bm-kicker">DIRI. · PERSONALITY MATCH</span><h1>Love Match <span>♡</span></h1><p>Kenali pola kepribadian, lalu lihat seberapa selaras jawaban kalian.</p></div><div class="bm-header-actions">${standalone ? '<span class="bm-mode-pill">SATU PERANGKAT</span>' : `<span class="bm-room-code">${esc(code)}</span>`}<button class="button button-quiet button-small" data-bm-action="back">Kembali</button></div></header>${view}</section>`;
  }

  function setupLocal() {
    const mode = getLoveMatchMode(selectedMode);
    return `<section class="bm-panel lm-setup"><div class="bm-intro-copy"><span class="bm-tag">240 PERTANYAAN · 4 DIMENSI</span><h2>Main berdua di satu perangkat</h2><p>Pilih durasi tes. Setiap mode mengambil pertanyaan secara acak dan seimbang dari empat dimensi. Jawaban pemain pertama disembunyikan sebelum giliran pemain kedua.</p></div><div class="bm-name-grid"><label>Nama pemain 1<input data-lm-name="host" maxlength="20" value="${esc(localNames.host)}"></label><label>Nama pemain 2<input data-lm-name="guest" maxlength="20" value="${esc(localNames.guest)}"></label></div>${modePicker()}<button class="button button-primary" data-bm-action="local-start">Mulai tes ${mode.count} pertanyaan <span>→</span></button></section>`;
  }

  function setupRemote() {
    const mode = getLoveMatchMode(selectedMode);
    const hasGuest = Boolean(room.guest?.uid);
    return `<section class="bm-panel lm-setup"><div class="bm-intro-copy"><span class="bm-tag">PENGATURAN LOVE MATCH</span><h2>Pilih durasi tes kalian</h2><p>Pembuat sesi memilih mode sebelum kedua pemain mulai menjawab. Pertanyaan akan dipilih acak dan seimbang dari empat dimensi, lalu digunakan bersama oleh kedua pemain.</p></div><div class="bm-player-pair"><span>${esc(names.host)}</span><b>×</b><span>${esc(names.guest)}</span></div>${modePicker()}<button class="button button-primary" data-bm-action="remote-start" ${!hasGuest || startBusy ? 'disabled' : ''}>${startBusy ? 'Menyiapkan sesi…' : `Mulai Love Match · ${mode.count} soal`} <span>→</span></button><p class="bm-muted">${hasGuest ? 'Mode dan kumpulan pertanyaan akan dikunci setelah dimulai.' : 'Menunggu pemain kedua bergabung sebelum tes dapat dimulai.'}</p></section>`;
  }

  function handoverLocal() {
    return `<section class="bm-panel bm-center-panel"><div class="bm-big-icon">♡</div><span class="bm-tag">GILIRAN BERGANTI</span><h2>Serahkan perangkat ke ${esc(localNames.guest)}</h2><p>Jawaban ${esc(localNames.host)} sudah tersimpan dan disembunyikan. Pastikan pemain berikutnya tidak melihat jawaban sebelumnya.</p><button class="button button-primary" data-bm-action="local-handover">Lanjut sebagai ${esc(localNames.guest)} <span>→</span></button></section>`;
  }

  function waitingRemote() {
    return `<section class="bm-panel bm-center-panel"><div class="bm-big-icon">♡</div><span class="bm-tag">MENUNGGU PENGATURAN</span><h2>Love Match akan segera dimulai</h2><p>Pembuat sesi sedang memilih mode. Setelah dimulai, kedua pemain akan mendapatkan kumpulan pertanyaan yang sama.</p><div class="bm-player-pair"><span>${esc(names.host)}</span><b>×</b><span>${esc(names.guest)}</span></div><p class="bm-muted">Mode dan jumlah pertanyaan akan muncul di sini setelah dipilih.</p></section>`;
  }

  function questionView(index, playerRole, selected, local) {
    const q = questions[index];
    if (!q) return '<section class="bm-panel"><h2>Menyiapkan hasil…</h2></section>';
    const currentName = local ? localNames[playerRole] : names[playerRole];
    const progress = Math.round(((index + 1) / questions.length) * 100);
    const locked = !local && pub.questionStatus?.[index]?.[role] === true;
    const choice = selected || '';
    return `<section class="bm-panel lm-question-panel"><div class="bm-topline"><div><span class="bm-tag">DIMENSI ${esc(q.axis)}</span><strong>Pertanyaan ${index + 1} / ${questions.length}</strong></div><span class="bm-progress-label">${progress}%</span></div><div class="bm-progress"><i style="width:${progress}%"></i></div><div class="lm-question-card"><h2>${esc(q.prompt)}</h2><div class="lm-option-grid"><button class="lm-option ${choice === 'A' ? 'is-selected' : ''}" data-lm-answer="A" ${locked ? 'disabled' : ''}><span>A</span>${esc(q.a)}</button><button class="lm-option ${choice === 'B' ? 'is-selected' : ''}" data-lm-answer="B" ${locked ? 'disabled' : ''}><span>B</span>${esc(q.b)}</button></div></div><div class="bm-question-footer"><span>${local ? `Giliran ${esc(currentName)}` : `Kamu menjawab sebagai ${esc(currentName)}`}</span><button class="button button-primary" data-bm-action="${local ? 'local-next' : 'submit-answer'}" ${!choice || locked ? 'disabled' : ''}>${local ? (index === questions.length - 1 ? 'Selesaikan jawaban' : 'Pertanyaan berikutnya') : 'Kunci jawaban' } <span>→</span></button></div>${locked ? '<p class="bm-muted">Jawaban terkunci. Menunggu pasangan menjawab pertanyaan yang sama…</p>' : ''}</section>`;
  }

  function answerText(question, answer) {
    return answer === 'A' ? question.a : answer === 'B' ? question.b : 'Tidak menjawab';
  }

  function profileCard(playerRole, tone, profile) {
    const details = [
      ['Gambaran umum', profile.description],
      ['Kekuatan yang sering terlihat', profile.strengths],
      ['Gaya komunikasi', profile.communication],
      ['Dalam hubungan', profile.relationship],
      ['Hal yang bisa dikembangkan', profile.growth]
    ];
    return `<article class="lm-profile-card ${tone}"><span>${esc(playerRole)}</span><strong>${esc(profile.code)}</strong><h3>${esc(profile.name)}</h3>${details.map(([label, text]) => `<div class="lm-profile-detail"><b>${esc(label)}</b><p>${esc(text)}</p></div>`).join('')}</article>`;
  }

  function answerReview(questionsForReview, answerSets, reviewNames = names) {
    const axes = ['I/E', 'S/N', 'T/F', 'J/P'];
    const groups = axes.map(axis => {
      const items = questionsForReview.map((question, index) => ({ question, index })).filter(item => item.question.axis === axis);
      if (!items.length) return '';
      const matched = items.filter(({ index }) => answerSets.host?.[index] && answerSets.host[index] === answerSets.guest?.[index]).length;
      return `<details class="lm-review-group"><summary><span class="lm-review-group-title"><b>${esc(axis)}</b><strong>${esc(AXIS_INFO[axis].title)}</strong></span><span class="lm-review-group-count">${matched}/${items.length} sama</span><span class="lm-review-chevron" aria-hidden="true">⌄</span></summary><div class="lm-review-items">${items.map(({ question, index }) => {
        const hostAnswer = answerSets.host?.[index];
        const guestAnswer = answerSets.guest?.[index];
        const same = hostAnswer && guestAnswer && hostAnswer === guestAnswer;
        const status = same ? 'Sama' : hostAnswer && guestAnswer ? 'Berbeda' : 'Belum lengkap';
        return `<article class="lm-answer-item"><div class="lm-answer-item-head"><span>PERTANYAAN ${index + 1}</span><span class="lm-answer-axis">${esc(question.axis)}</span><span class="lm-match-pill ${same ? 'is-match' : 'is-different'}">${status}</span></div><h4>${esc(question.prompt)}</h4><div class="lm-answer-player-grid"><div class="lm-answer-player is-pink"><small>${esc(reviewNames.host)}</small><div><b>${esc(hostAnswer || '—')}</b><p>${esc(answerText(question, hostAnswer))}</p></div></div><div class="lm-answer-player is-blue"><small>${esc(reviewNames.guest)}</small><div><b>${esc(guestAnswer || '—')}</b><p>${esc(answerText(question, guestAnswer))}</p></div></div></div></article>`;
      }).join('')}</div></details>`;
    }).join('');
    return `<section class="lm-answer-review"><div class="lm-section-heading"><div><span class="bm-tag">JAWABAN KALIAN</span><h3>Bandingkan pilihan per dimensi</h3><p>Buka setiap dimensi untuk melihat pertanyaan dan jawaban kalian.</p></div><small>${questionsForReview.length} pertanyaan</small></div><div class="lm-review-groups">${groups}</div></section>`;
  }

  function resultView(result, resultNames, answerSets, local) {
    if (!result || !result.hostProfile || !result.guestProfile) return `<section class="bm-panel bm-center-panel"><h2>Menghitung kecocokan…</h2><p>Menyiapkan ringkasan jawaban kalian.</p></section>`;
    const mode = getLoveMatchMode(selectedMode);
    const cards = `${profileCard(resultNames.host, 'is-pink', result.hostProfile)}${profileCard(resultNames.guest, 'is-blue', result.guestProfile)}`;
    const axes = Object.entries(result.axes).map(([axis, value]) => `<article class="lm-axis-explain"><div><strong>${esc(axis)}</strong><b>${value}% jawaban sama</b></div><h4>${esc(AXIS_INFO[axis].title)}</h4><p>${esc(AXIS_INFO[axis].detail)}</p><i><b style="width:${value}%"></b></i></article>`).join('');
    return `<section class="bm-panel lm-result-panel"><header class="lm-result-heading"><div><span class="bm-tag">REKAPAN LOVE MATCH · MODE ${esc(mode.label.toUpperCase())}</span><h2>Hasil kalian sudah siap</h2><p>${mode.count} pertanyaan dari bank 240 soal yang dibagi seimbang ke empat dimensi.</p></div><span class="lm-result-date">${esc(formatDate())}</span></header><div class="lm-score-wrap"><strong>${result.score}%</strong><span>KECOCOKAN JAWABAN</span><small>${result.matched} dari ${result.total} jawaban sama</small><p>Angka ini menunjukkan kesamaan pilihan pada kuis, bukan ukuran kualitas hubungan.</p></div><div class="lm-profile-grid">${cards}</div><div class="lm-result-stat-grid"><article><small>JAWABAN SAMA</small><strong>${result.matched}</strong><span>Pilihan kalian searah</span></article><article><small>JAWABAN BERBEDA</small><strong>${result.total - result.matched}</strong><span>Topik untuk saling mengenal</span></article></div><section class="lm-axis-review"><div class="lm-section-heading"><div><span class="bm-tag">EMPAT DIMENSI</span><h3>Ringkasan kesamaan per dimensi</h3><p>Persentase menunjukkan seberapa sering jawaban kalian sama pada setiap kelompok.</p></div></div><div class="lm-axis-grid">${axes}</div></section>${answerReview(questions, answerSets, resultNames)}<p class="bm-muted lm-disclaimer">Love Match adalah kuis refleksi ringan yang terinspirasi dari preferensi kepribadian. Hasil bukan diagnosis psikologis, bukan label tetap, dan tidak menentukan kualitas hubungan.</p><div class="bm-result-actions lm-export-actions"><button class="button button-primary" data-bm-action="download-pdf">Simpan laporan hasil (PDF) <span>↓</span></button><button class="button button-quiet" data-bm-action="${local ? 'replay' : 'finish'}">${local ? 'Tes lagi' : 'Kembali ke lobi'}</button></div><p class="lm-export-note">Laporan PDF akan dibuka melalui jendela cetak. Pilih “Simpan sebagai PDF” pada perangkatmu.</p></section>`;
  }

  function resultPayload() {
    const answerSets = standalone ? localAnswers : { host: partnerAnswers.host || {}, guest: partnerAnswers.guest || {} };
    const result = calculateLoveMatch(answerSets.host, answerSets.guest, questions);
    const reportNames = standalone ? localNames : names;
    const mode = getLoveMatchMode(selectedMode);
    const answerRows = questions.map((question, index) => ({
      number: index + 1,
      dimension: question.axis,
      question: question.prompt,
      player1: { choice: answerSets.host?.[index] || null, answer: answerText(question, answerSets.host?.[index]) },
      player2: { choice: answerSets.guest?.[index] || null, answer: answerText(question, answerSets.guest?.[index]) },
      same: Boolean(answerSets.host?.[index] && answerSets.host?.[index] === answerSets.guest?.[index])
    }));
    return {
      title: 'Love Match — Laporan Hasil',
      generatedAt: new Date().toISOString(),
      mode: { id: mode.id, label: mode.label, count: mode.count },
      note: 'Kuis refleksi ringan, bukan alat diagnosis psikologis.',
      players: { host: reportNames.host, guest: reportNames.guest },
      match: { score: result.score, matched: result.matched, total: result.total, axes: result.axes },
      personalityProfiles: { host: result.hostProfile, guest: result.guestProfile },
      answers: answerRows
    };
  }

  function printableReport(report) {
    const profileCardPrint = (name, profile, tone) => `<article class="profile ${tone}"><span>${esc(name)}</span><strong>${esc(profile.code)}</strong><h3>${esc(profile.name)}</h3><p>${esc(profile.description)}</p><section><b>Kekuatan yang sering terlihat</b><p>${esc(profile.strengths)}</p></section><section><b>Gaya komunikasi</b><p>${esc(profile.communication)}</p></section><section><b>Dalam hubungan</b><p>${esc(profile.relationship)}</p></section><section><b>Hal yang bisa dikembangkan</b><p>${esc(profile.growth)}</p></section></article>`;
    const axes = Object.entries(report.match.axes).map(([axis, value]) => `<article class="axis"><b>${esc(axis)} · ${esc(AXIS_INFO[axis].title)}</b><strong>${value}%</strong><div class="bar"><i style="width:${value}%"></i></div><p>${esc(AXIS_INFO[axis].detail)}</p></article>`).join('');
    const answers = ['I/E', 'S/N', 'T/F', 'J/P'].map(axis => {
      const rows = report.answers.filter(item => item.dimension === axis);
      if (!rows.length) return '';
      const matched = rows.filter(item => item.same).length;
      return `<section class="answer-group"><h2>${esc(axis)} · ${esc(AXIS_INFO[axis].title)} <small>${matched}/${rows.length} jawaban sama</small></h2>${rows.map(item => `<article class="answer"><header><b>Pertanyaan ${item.number}</b><span class="${item.same ? 'same' : 'different'}">${item.same ? 'Jawaban sama' : 'Jawaban berbeda'}</span></header><h3>${esc(item.question)}</h3><div class="pair"><div class="pink"><small>${esc(report.players.host)}</small><b>${esc(item.player1.choice || '—')}</b><p>${esc(item.player1.answer)}</p></div><div class="blue"><small>${esc(report.players.guest)}</small><b>${esc(item.player2.choice || '—')}</b><p>${esc(item.player2.answer)}</p></div></div></article>`).join('')}</section>`;
    }).join('');
    const generated = new Date(report.generatedAt).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
    return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(report.title)}</title><style>
      *{box-sizing:border-box}body{margin:0;background:#f6f3f7;color:#2c2732;font:14px/1.55 Arial,Helvetica,sans-serif}.toolbar{position:sticky;top:0;z-index:5;display:flex;justify-content:center;gap:10px;padding:12px;background:#30283a;color:#fff}.toolbar button{border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer}.toolbar .print{background:#e45c9b;color:#fff}.toolbar .close{background:#fff;color:#55495c}.report{width:min(100% - 32px,920px);margin:26px auto;padding:36px;background:#fff;border:1px solid #ece4ed;border-radius:22px}.eyebrow{color:#b65a88;font-size:10px;font-weight:800;letter-spacing:.16em}.report h1{margin:7px 0 2px;font-size:32px;letter-spacing:-.04em}.sub{margin:0;color:#817987}.score{display:grid;justify-items:center;margin:25px 0;padding:25px;border-radius:18px;background:linear-gradient(135deg,#fff0f6,#f0edff)}.score strong{color:#d34e8a;font-size:64px;line-height:1}.score span{color:#896a89;font-size:10px;font-weight:800;letter-spacing:.14em}.score p{margin:6px 0 0;color:#756d7a}.profiles{display:grid;grid-template-columns:1fr 1fr;gap:14px}.profile{padding:19px;border:1px solid #eee2ed;border-radius:16px}.profile.pink{background:#fff7fb;border-color:#f1cddd}.profile.blue{background:#f5f8ff;border-color:#d7e4fb}.profile>span{font-size:11px;color:#8a7a90}.profile>strong{display:block;margin:5px 0;color:#a16fa5;font-size:30px;letter-spacing:.08em}.profile h3{margin:0 0 8px}.profile p{margin:4px 0 10px;color:#6f6875;font-size:12px}.profile section{margin-top:12px}.profile section b{font-size:11px}.axis-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:24px 0}.axis{padding:14px;border:1px solid #eee8ef;border-radius:13px}.axis b{font-size:11px}.axis strong{float:right;color:#7a5e91}.bar{height:7px;margin:9px 0;border-radius:99px;background:#f0eaf1;overflow:hidden}.bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#e99aba,#aa99e6)}.axis p{font-size:11px;color:#777;margin:7px 0 0}.answer-group{margin-top:25px;page-break-before:auto}.answer-group>h2{display:flex;justify-content:space-between;gap:12px;padding-bottom:9px;border-bottom:1px solid #eee5ef;font-size:18px}.answer-group>h2 small{font-size:11px;color:#8b7d91;font-weight:600}.answer{margin:12px 0;padding:14px;border:1px solid #eee8ef;border-radius:13px;break-inside:avoid}.answer header{display:flex;justify-content:space-between;gap:10px;font-size:10px;color:#8c7a90}.answer header .same{color:#24845e}.answer header .different{color:#bd6680}.answer h3{margin:8px 0 12px;font-size:13px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pair>div{padding:11px;border-radius:10px}.pair .pink{background:#fff4f8}.pair .blue{background:#f1f6ff}.pair small{font-size:9px;font-weight:800;color:#807484}.pair b{display:inline-grid;margin-left:7px;width:22px;height:22px;place-items:center;border-radius:50%;background:#fff}.pair p{margin:5px 0 0;font-size:11px;color:#605967}.disclaimer{margin-top:25px;padding:14px;background:#f8f5f9;border-radius:12px;color:#756d7a;font-size:11px}.foot{margin-top:20px;color:#99909d;font-size:10px;text-align:center}
      @media(max-width:620px){.report{width:100%;margin:0;padding:18px;border:0;border-radius:0}.profiles,.pair,.axis-grid{grid-template-columns:1fr}.toolbar{position:static}.report h1{font-size:27px}.score strong{font-size:54px}}
      @page{size:A4;margin:12mm}@media print{body{background:#fff;font-size:11px}.toolbar{display:none}.report{width:auto;max-width:none;margin:0;padding:0;border:0;border-radius:0}.score,.profile,.axis,.answer{break-inside:avoid}.answer-group>h2{break-after:avoid}.profiles{grid-template-columns:1fr 1fr}.pair{grid-template-columns:1fr 1fr}.axis-grid{grid-template-columns:repeat(2,1fr)}a{color:inherit}}
      </style></head><body><div class="toolbar"><button class="print" onclick="window.print()">Simpan sebagai PDF</button><button class="close" onclick="window.close()">Tutup</button></div><main class="report"><span class="eyebrow">DIRI. · PERSONALITY MATCH</span><h1>Love Match</h1><p class="sub">Laporan hasil untuk ${esc(report.players.host)} &amp; ${esc(report.players.guest)}</p><p class="sub">Mode ${esc(report.mode.label)} · ${report.mode.count} pertanyaan · ${esc(generated)}</p><section class="score"><strong>${report.match.score}%</strong><span>KECOCOKAN JAWABAN</span><p>${report.match.matched} dari ${report.match.total} pilihan sama</p></section><section class="profiles">${profileCardPrint(report.players.host, report.personalityProfiles.host, 'pink')}${profileCardPrint(report.players.guest, report.personalityProfiles.guest, 'blue')}</section><h2>Kesamaan pada empat dimensi</h2><section class="axis-grid">${axes}</section><h2>Perbandingan setiap jawaban</h2>${answers}<p class="disclaimer">${esc(report.note)} Love Match adalah kuis refleksi ringan yang terinspirasi dari preferensi kepribadian. Hasil bukan diagnosis psikologis, bukan label tetap, dan tidak menentukan kualitas hubungan.</p><p class="foot">Diri. Playroom Date · Love Match</p></main></body></html>`;
  }

  function downloadHtmlFallback(html) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `love-match-laporan-${formatDate()}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function downloadResultPdf() {
    const report = resultPayload();
    const html = printableReport(report);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      downloadHtmlFallback(html);
      toast('Popup diblokir. Laporan visual HTML diunduh; buka file tersebut lalu pilih Simpan sebagai PDF.', 'error');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    window.setTimeout(() => { try { printWindow.focus(); printWindow.print(); } catch { /* User can use the visible print button. */ } }, 450);
    toast('Laporan siap. Pilih Simpan sebagai PDF pada jendela yang terbuka.', 'success');
  }

  async function seedRemote() {
    if (role !== 'host') return;
    const snap = await get(baseRef);
    if (snap.exists()) {
      const current = snap.val() || {};
      setQuestionSet(current.questionIds, current.meta?.modeId);
    }
    render();
  }

  async function startRemote() {
    if (role !== 'host' || startBusy || pub.meta?.phase === 'answering' || pub.meta?.phase === 'result') return;
    if (!room.guest?.uid) { toast('Pemain kedua harus bergabung sebelum Love Match dimulai.', 'error'); return; }
    startBusy = true;
    render();
    try {
      const mode = getLoveMatchMode(selectedMode);
      questions = selectLoveQuestionsForMode(createRandomSeed(), mode.id);
      const initialState = {
        questionIds: questions.map(question => question.id),
        meta: { phase: 'answering', modeId: mode.id, questionIndex: 0, total: questions.length, startedAt: Date.now() },
        submissions: { host: false, guest: false },
        questionStatus: {}
      };
      await set(baseRef, initialState);
      pub = initialState;
      toast(`Love Match dimulai dengan mode ${mode.label} (${mode.count} pertanyaan).`, 'success');
    } catch (error) {
      toast(`Love Match belum dapat dimulai: ${error.message}`, 'error');
    } finally { startBusy = false; render(); }
  }

  async function storeMyAnswers() {
    await set(ref(db, `${privateRoot}/${myUid}/answers`), myAnswers);
    await set(ref(db, `${base}/questionStatus/${pub.meta.questionIndex}/${role}`), true);
  }

  async function maybeAdvanceQuestion() {
    if (role !== 'host' || transitioning || pub.meta?.phase !== 'answering') return;
    const index = Number(pub.meta.questionIndex || 0);
    const status = pub.questionStatus?.[index] || {};
    if (status.host !== true || status.guest !== true) return;
    transitioning = true;
    try {
      await runTransaction(ref(db, `${base}/meta`), current => {
        if (!current || current.phase !== 'answering' || current.questionIndex !== index) return;
        if (index >= questions.length - 1) return { ...current, phase: 'result', finishedAt: Date.now() };
        return { ...current, questionIndex: index + 1 };
      }, { applyLocally: false });
    } catch (error) { toast(`Belum bisa lanjut: ${error.message}`, 'error'); }
    finally { transitioning = false; }
  }

  async function loadPartnerAnswers() {
    if (standalone || pub.meta?.phase !== 'result' || partnerAnswersLoaded || !room.guest?.uid) return;
    try {
      const [mine, theirs] = await Promise.all([
        get(ref(db, `${privateRoot}/${room.host.uid}/answers`)),
        get(ref(db, `${privateRoot}/${room.guest.uid}/answers`))
      ]);
      partnerAnswers.host = mine.val() || {};
      partnerAnswers.guest = theirs.val() || {};
      partnerAnswersLoaded = true;
      render();
    } catch (error) { toast(`Jawaban belum dapat dibuka: ${error.message}`, 'error'); }
  }

  async function submitAnswer() {
    const index = Number(pub.meta?.questionIndex || 0);
    if (busy || (myAnswers[index] !== 'A' && myAnswers[index] !== 'B')) return;
    busy = true;
    try {
      await storeMyAnswers();
      toast('Jawaban tersimpan secara pribadi.', 'success');
    } catch (error) { toast(`Jawaban belum tersimpan: ${error.message}`, 'error'); }
    finally { busy = false; }
  }

  function handleLocalAnswer(value) {
    localAnswers[localTurn][localIndex] = value;
    render();
  }

  function localNext() {
    if (!localAnswers[localTurn][localIndex]) return;
    if (localIndex < questions.length - 1) localIndex += 1;
    else if (localTurn === 'host') { localTurn = 'guest'; localIndex = 0; phase = 'handover'; }
    else phase = 'result';
    render();
  }


  function changeHandler(event) {
    const input = event.target.closest('[data-lm-mode]');
    if (!input) return;
    selectedMode = getLoveMatchMode(input.value).id;
    const mode = getLoveMatchMode(selectedMode);
    root.querySelectorAll('.lm-mode-option').forEach(option => { const selected = option.querySelector('[data-lm-mode]')?.checked === true; option.classList.toggle('is-selected', selected); const indicator = option.querySelector('i'); if (indicator) indicator.textContent = selected ? 'Dipilih' : 'Pilih'; });
    const summary = root.querySelector('[data-lm-mode-summary]');
    if (summary) summary.textContent = `${mode.description} Bank soal dipilih acak dan dibagi seimbang ke empat dimensi.`;
    const startButton = root.querySelector('[data-bm-action="remote-start"]');
    if (startButton) startButton.innerHTML = `Mulai Love Match · ${mode.count} soal <span>→</span>`;
    const localButton = root.querySelector('[data-bm-action="local-start"]');
    if (localButton) localButton.innerHTML = `Mulai tes ${mode.count} pertanyaan <span>→</span>`;
  }

  function clickHandler(event) {
    const button = event.target.closest('[data-bm-action], [data-lm-answer]');
    if (!button) return;
    if (button.dataset.lmAnswer) {
      event.preventDefault();
      if (standalone) handleLocalAnswer(button.dataset.lmAnswer);
      else { myAnswers[Number(pub.meta?.questionIndex || 0)] = button.dataset.lmAnswer; render(); }
      return;
    }
    const action = button.dataset.bmAction;
    if (action === 'back') onBack?.();
    if (action === 'finish') onBack?.({ finished: true });
    if (action === 'local-start') {
      localNames.host = root.querySelector('[data-lm-name="host"]').value.trim() || 'Pemain 1';
      localNames.guest = root.querySelector('[data-lm-name="guest"]').value.trim() || 'Pemain 2';
      questions = selectLoveQuestionsForMode(createRandomSeed(), selectedMode);
      localAnswers = { host: {}, guest: {} }; localTurn = 'host'; localIndex = 0; phase = 'answering'; render();
    }
    if (action === 'local-handover') { phase = 'answering'; render(); }
    if (action === 'local-next') localNext();
    if (action === 'submit-answer') void submitAnswer();
    if (action === 'remote-start') void startRemote();
    if (action === 'download-pdf') downloadResultPdf();
    if (action === 'replay') {
      if (standalone) { phase = 'setup'; questions = selectLoveQuestionsForMode(createRandomSeed(), selectedMode); localAnswers = { host: {}, guest: {} }; localTurn = 'host'; localIndex = 0; }
      else onBack?.({ finished: true });
      render();
    }
  }

  root.addEventListener('click', clickHandler);
  root.addEventListener('change', changeHandler);
  if (!standalone) {
    const myPath = ref(db, `${privateRoot}/${myUid}/answers`);
    unsubscribeMine = onValue(myPath, snap => { myAnswers = snap.val() || {}; render(); });
    unsubscribePublic = onValue(baseRef, snap => {
      pub = snap.val() || {};
      setQuestionSet(pub.questionIds, pub.meta?.modeId);
      if (pub.meta?.phase === 'answering') void maybeAdvanceQuestion();
      if (pub.meta?.phase === 'result') void loadPartnerAnswers();
      render();
    });
    void seedRemote().catch(error => toast(`Sesi belum dapat disiapkan: ${error.message}`, 'error'));
  } else render();

  return { destroy() { destroyed = true; root.removeEventListener('click', clickHandler); root.removeEventListener('change', changeHandler); unsubscribePublic?.(); unsubscribeMine?.(); } };
}
