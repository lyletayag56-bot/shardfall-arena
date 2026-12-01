// The editor's own model (the first half of its script: everything before the 'UI' mark), run in node beside the game's rules.
const fs = require('fs');
module.exports = function model(file, day) {
  const html = fs.readFileSync(file, 'utf8'), m = /<script>\n(?:\(\(\)=>\{\n)?(const DAY=[\s\S]*?)\n'UI';\n/.exec(html); if (!m) throw new Error('no model in ' + file);
  const src = m[1].replace("const DAY='@DAY@'", 'const DAY=' + JSON.stringify(day || '')).replace(/^const DAY='[^']*'/, 'const DAY=' + JSON.stringify(day || ''));
  return new Function(src + `
    ;return { load, code, check, fresh, tp, cry, anc, spn, lp, ol, proj, along, plen, shape, tur0, CT, WP, WO, RIMF, TL, BEAD, LW, CK, CKN, GN, GC, CAMP, get S() { return S; }, set S(v) { S = v; } };`)();
};
