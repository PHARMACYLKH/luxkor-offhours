// ── Local Mirror ตัวกลาง (2026-12-04) — ใช้ร่วมกันทุกหน้าใน portal ─────────────────────────────────────
// ต้นแบบ: LKHMirror ใน stockvalue.html (2026-12-02, SQL_Replica_Design.md หัวข้อ 11–12)
// PC ห้องยาที่มีสำเนาข้อมูล (127.0.0.1:8796) อ่านได้ < 0.1 วิ ; ไม่มี/ไม่ได้อนุญาต/มือถือ → Google (GAS) ตามเดิมทันที
// ใช้เฉพาะ "อ่านข้อมูลอ้างอิง" (รายชื่อ, รายการยา, ยาในกล่อง) — การบันทึก, คิวพิมพ์, สถานะสด ห้ามผ่านตัวนี้
// opts.autoAsk = ขอสิทธิ์ Chrome "เข้าถึงอุปกรณ์ในเครื่อง" ให้เอง (เฉพาะหน้าห้องยา) ; ไม่ตั้ง = ไม่ถาม
//   (สิทธิ์ผูกกับ pharmacylkh.github.io ทั้งเว็บ — FOFOFLINT/LKPC-08 อนุญาตไว้แล้วจากหน้า dispense/stockvalue)
// LKH.wrote() = เพิ่งบันทึก → 90 วิถัดไปอ่านจาก Google (สำเนาตามหลัง ~15 วิ กันเห็นข้อมูลก่อนบันทึก)
function LKHMirror(BASE, opts) {
  opts = opts || {};
  var L = 'http://127.0.0.1:8796/exec', mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  var stat = { local: 0, cloud: 0 }, pc = null, asked = false, freshUntil = 0;
  async function perm() {
    if (pc && Date.now() - pc.t < 30000) return pc.s;
    var s = 'unsupported', names = ['loopback-network', 'local-network-access', 'local-network'];
    for (var i = 0; i < names.length; i++) { try { s = (await navigator.permissions.query({ name: names[i] })).state; break; } catch (e) { } }
    pc = { s: s, t: Date.now() };
    return s;
  }
  function badge(state) {
    if (mobile) return;
    if (state === 'prompt') {
      if (opts.autoAsk && !asked) { asked = true; fetch(L + '?action=ping&_lkh=1', { cache: 'no-store' }).then(function () { pc = null; }, function () { pc = null; }); }
      return;
    }
    if (state !== 'granted' && !stat.local) return;
    var b = document.getElementById('lkhBadge');
    if (!b) {
      if (!document.body) return;
      b = document.createElement('div'); b.id = 'lkhBadge';
      b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;font:600 12px/1.2 Sarabun,Arial,sans-serif;padding:6px 10px;border-radius:999px;background:#fff;border:1px solid #d6e4dc;color:#0f613b;box-shadow:0 1px 3px rgba(0,0,0,.08)';
      b.title = 'จำนวนการโหลดข้อมูลจากสำเนาในเครื่อง (เร็ว) เทียบกับจาก Google (ช้า) ตั้งแต่เปิดหน้านี้';
      document.body.appendChild(b);
    }
    b.textContent = '⚡ ในเครื่อง ' + stat.local + ' · Google ' + stat.cloud;
  }
  async function tryLocal(url, st) {
    if (mobile || !(st === 'granted' || st === 'unsupported')) return null;
    var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, st === 'granted' ? 4000 : 1500);
    try {
      var r = await fetch(url, { cache: 'no-store', signal: ac.signal });
      clearTimeout(tm);
      if (r.ok && r.headers.get('X-LKH-Source') === 'local') return r;
    } catch (e) { clearTimeout(tm); }
    return null;
  }
  return {
    get: async function (url, init) {
      var isGet = !init || !init.method || String(init.method).toUpperCase() === 'GET';
      if (!isGet || typeof url !== 'string' || url.indexOf(BASE + '?') !== 0 || Date.now() < freshUntil) return fetch(url, init);
      var st = await perm(), r = await tryLocal(L + url.slice(BASE.length) + '&_lkh=1', st);
      if (r) { stat.local++; badge(st); return r; }
      stat.cloud++; badge(st); return fetch(url, init);
    },
    wrote: function () { freshUntil = Date.now() + 90000; }
  };
}
