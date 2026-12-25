import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const INPUT_DIR = path.resolve('fotos-novas');
const OUTPUT_DIR = path.resolve('public', 'images');
const MAX_WIDTH = 1200;
const QUALITY = 80;
const VALID_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.jfif', '.tiff', '.tif', '.avif']);

const shouldClean = process.argv.includes('--clean');

function slugifyFileName(baseName) {
  return baseName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'imagem';
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function run() {
  await fs.mkdir(INPUT_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const entries = await fs.readdir(INPUT_DIR, { withFileTypes: true });
  const imageFiles = entries
    .filter((entry) => entry.isFile() && VALID_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));

  if (imageFiles.length === 0) {
    console.log('\nNenhuma imagem encontrada na pasta "fotos-novas/".');
    console.log('Coloque arquivos .jpg, .jpeg ou .png em fotos-novas/ e rode novamente: npm run convert-images\n');
    return;
  }

  console.log(`\nConvertendo ${imageFiles.length} imagem(ns) para WebP (largura max. ${MAX_WIDTH}px, qualidade ${QUALITY}%)...\n`);

  const exportedPaths = [];
  let totalBefore = 0;
  let totalAfter = 0;

  for (const fileName of imageFiles) {
    const inputPath = path.join(INPUT_DIR, fileName);
    const parsed = path.parse(fileName);
    const slug = slugifyFileName(parsed.name);
    const outputFileName = `${slug}.webp`;
    const outputPath = path.join(OUTPUT_DIR, outputFileName);

    try {
      const statBefore = await fs.stat(inputPath);
      await sharp(inputPath)
        .rotate() // corrige orientacao automatica de fotos de celular (EXIF)
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toFile(outputPath);

      const statAfter = await fs.stat(outputPath);
      totalBefore += statBefore.size;
      totalAfter += statAfter.size;

      const savedPct = statBefore.size > 0
        ? Math.round((1 - statAfter.size / statBefore.size) * 100)
        : 0;

      console.log(`  OK  ${fileName} -> public/images/${outputFileName} (${formatKB(statBefore.size)} -> ${formatKB(statAfter.size)}, -${savedPct}%)`);
      exportedPaths.push(`./images/${outputFileName}`);

      if (shouldClean) {
        await fs.unlink(inputPath);
      }
    } catch (err) {
      console.error(`  ERRO ao converter ${fileName}:`, err.message);
    }
  }

  const totalSavedPct = totalBefore > 0 ? Math.round((1 - totalAfter / totalBefore) * 100) : 0;
  console.log(`\nConcluido! ${exportedPaths.length} foto(s) salva(s) em public/images/ (${formatKB(totalBefore)} -> ${formatKB(totalAfter)}, -${totalSavedPct}%).`);
  if (shouldClean) {
    console.log('Arquivos originais removidos de fotos-novas/ (--clean).');
  }

  if (exportedPaths.length > 0) {
    console.log('\nCaminhos prontos para colar no public/data/vehicles.json:');
    console.log(JSON.stringify(exportedPaths, null, 2));
    console.log('');
  }
}

run().catch((err) => {
  console.error('Erro fatal na conversao:', err);
  process.exit(1);
});
