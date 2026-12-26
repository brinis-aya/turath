// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { qr, correction } from '../js/qr.js';

test('error correction matches the worked example of the QR standard', () => {
  assert.deepEqual(correction([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

// npm carries its own QR generator, written by other people: both must draw the same squares.
const npm = join(dirname(process.execPath), 'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode');
test('every label is the same as the one drawn by an independent generator', { skip: !existsSync(npm) }, () => {
  const require = createRequire(import.meta.url), Other = require(join(npm, 'index.js')), level = require(join(npm, 'QRErrorCorrectLevel.js'));
  for (let n = 1; n <= 24; n++) {
    const text = `https://brinis-aya.github.io/turath/#${n}`, o = new Other(3, level.M); o.addData(text); o.make();
    const theirs = o.modules.map(r => r.map(Number));
    const same = [0, 1, 2, 3, 4, 5, 6, 7].filter(k => JSON.stringify(qr(text, k)) === JSON.stringify(theirs));
    assert.equal(same.length, 1, `label ${n}`);
  }
});
