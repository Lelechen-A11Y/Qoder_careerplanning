import { existsSync, lstatSync, readFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const lock = join(root, 'pnpm-lock.yaml');
if (!existsSync(lock) || !/^lockfileVersion:/m.test(readFileSync(lock, 'utf8'))) {
  throw new Error('未找到有效的 pnpm-lock.yaml，停止清理。');
}
const apply = process.argv.includes('--apply');
// 仅删除两个已知的冗余锁文件，不递归搜索、不删除依赖目录。
for (const relative of ['package-lock.json', 'apps/web/package-lock.json']) {
  const target = join(root, relative);
  if (!existsSync(target)) continue;
  if (!lstatSync(target).isFile()) throw new Error(`${relative} 不是普通文件，停止清理。`);
  console.log(`${apply ? '删除' : '[预览] 将删除'} ${relative}`);
  if (apply) unlinkSync(target);
}
if (!apply) console.log('确认上面的文件后，运行 pnpm locks:clean --apply 执行清理。');
