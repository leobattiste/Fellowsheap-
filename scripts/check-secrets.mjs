import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Scan repository files, including new files, without displaying matched secrets.
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const patterns = [/\b(?:sk|rk|rkcs)_(?:live|test)_[A-Za-z0-9]{20,}\b/, /\bwhsec_[A-Za-z0-9]{20,}\b/];
let failures = 0;
for (const file of new Set(files)) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch { continue; }
  if (text.includes('\0')) continue;
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    if (patterns.some((pattern) => pattern.test(line))) {
      console.error(`Possible Stripe secret in ${file}:${index + 1}. Remove it before committing.`);
      failures++;
    }
  });
}
if (failures) process.exitCode = 1;
else console.log('No Stripe server keys or webhook signing secrets found in repository files.');
