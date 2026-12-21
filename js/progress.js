// Learning and creation progress, kept only in this browser (localStorage).
// Badges are computed from activities the site itself can check (quiz scores, auto-checked
// challenges, Design Lab experiments) or that the person records on their own projects.
// Nothing is sent anywhere. window.apnamaProgress is used by Learn, Create and About.
(function () {
  const KEY = 'apnama-progress', PROJ = 'apnama-projects';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function data() {
    const p = read(KEY, {});
    p.quiz ||= {}; p.daily ||= {}; p.challenges ||= {}; p.weekly ||= {};
    return p;
  }
  const subs = new Set();
  const api = {
    day,
    get: data,
    // Quiz result for one subject level. Keeps the best score.
    quiz(id, score, total) {
      const p = data(); const prev = p.quiz[id];
      if (!prev || score > prev.score) p.quiz[id] = { score, total, date: day() };
      write(KEY, p); subs.forEach(f => f());
    },
    passed(id) { const q = data().quiz[id]; return !!q && q.score / q.total >= 2 / 3; },
    dailyDone(correct) { const p = data(); p.daily[day()] = correct ? 'right' : 'tried'; write(KEY, p); subs.forEach(f => f()); },
    challenge(id) { const p = data(); p.challenges[id] = day(); write(KEY, p); subs.forEach(f => f()); },
    streak() {
      const d = data().daily; let n = 0; const t = new Date();
      if (!d[day(t)]) t.setDate(t.getDate() - 1); // today not done yet: count up to yesterday
      while (d[day(t)]) { n++; t.setDate(t.getDate() - 1); }
      return n;
    },
    projects: () => read(PROJ, []),
    saveProjects(list) { write(PROJ, list); subs.forEach(f => f()); },
    onChange(fn) { subs.add(fn); },
    badges() {
      const p = data(), projs = api.projects();
      const passedIds = Object.keys(p.quiz).filter(api.passed);
      const subjects = {}; passedIds.forEach(id => { const s = id.split(':')[0]; subjects[s] = (subjects[s] || 0) + 1; });
      const fullSubjects = Object.values(subjects).filter(n => n >= 3).length;
      const advanced = passedIds.filter(id => id.endsWith(':2')).length;
      const ms = projs.reduce((a, x) => a + (x.milestones || []).filter(m => m.done).length, 0);
      const completed = projs.filter(x => x.milestones?.length && x.milestones.every(m => m.done)).length;
      let dlab = 0; try { dlab = Object.values(JSON.parse(localStorage.getItem('apnama-dlab') || '{}').done || {}).filter(Boolean).length; } catch { /* none */ }
      const streak = api.streak(), challenges = Object.keys(p.challenges).length, weekly = projs.filter(x => x.challenge).length;
      const B = (id, icon, name, how, have, need) => ({ id, icon, name, how, have: Math.min(have, need), need, earned: have >= need });
      return [
        B('q1', '🎯', 'First steps', 'Pass any quiz (2 of 3 right)', passedIds.length, 1),
        B('q10', '📚', 'Steady learner', 'Pass 10 quizzes', passedIds.length, 10),
        B('sub', '🏛️', 'Subject complete', 'Pass Beginner, Intermediate and Advanced in one subject', fullSubjects, 1),
        B('adv', '🚀', 'Advanced thinker', 'Pass 3 Advanced quizzes', advanced, 3),
        B('poly', '🌍', 'Polymath', 'Pass a quiz in 6 different subjects', Object.keys(subjects).length, 6),
        B('s3', '🔥', '3-day streak', 'Answer the daily challenge 3 days in a row', streak, 3),
        B('s7', '⚡', '7-day streak', 'Answer the daily challenge 7 days in a row', streak, 7),
        B('ch3', '🧩', 'Problem solver', 'Solve 3 practice challenges (checked automatically)', challenges, 3),
        B('dl', '🛠️', 'Hands-on engineer', 'Pass 3 experiments in the 3D Design Lab', dlab, 3),
        B('p1', '💡', 'Builder', 'Create your first project', projs.length, 1),
        B('m5', '🧱', 'Milestone maker', 'Tick off 5 project milestones', ms, 5),
        B('pc', '🏆', 'Shipped it', 'Complete every milestone of a project', completed, 1),
        B('wk', '🌱', 'Innovator', 'Start a weekly innovation challenge as a project', weekly, 1),
      ];
    },
  };
  window.apnamaProgress = api;
})();
