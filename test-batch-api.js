const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const token = 'your-mineru-api-token-here';
const BATCH_URL = 'https://mineru.net/api/v4/file-urls/batch';

const OUTPUT_DIR = path.join(__dirname, 'test-batch-results');

function httpRequest(method, urlStr, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(urlStr);
    const isHttps = urlObj.protocol === 'https:';
    const mod = isHttps ? https : http;
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method,
      headers: {
        ...headers,
        ...(body ? { 'Content-Length': typeof body === 'string' ? Buffer.byteLength(body) : body.length } : {}),
      },
    };
    const req = mod.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks);
        try { resolve({ status: res.statusCode, data: JSON.parse(raw.toString()) }); }
        catch (e) { resolve({ status: res.statusCode, data: raw, raw }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function downloadFile(urlStr, savePath) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(urlStr);
    const isHttps = urlObj.protocol === 'https:';
    const mod = isHttps ? https : http;
    const file = fs.createWriteStream(savePath);
    mod.get(urlObj.href, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        downloadFile(res.headers.location, savePath).then(resolve, reject);
        return;
      }
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => { fs.unlinkSync(savePath); reject(err); });
  });
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const uploadsDir = path.join(__dirname, 'uploads');
  const pdfFiles = fs.readdirSync(uploadsDir).filter(f => f.endsWith('.pdf'));
  if (pdfFiles.length === 0) { console.log('没有找到 PDF 文件'); return; }

  const testFile = pdfFiles[1];
  const filePath = path.join(uploadsDir, testFile);
  console.log(`测试文件: ${testFile} (${(fs.statSync(filePath).size / 1024).toFixed(1)} KB)\n`);

  // 1. 申请上传链接（关闭公式，开启表格）
  console.log('=== 1. 申请上传链接 ===');
  console.log('参数: enable_formula=false, enable_table=true\n');
  const response = await httpRequest('POST', BATCH_URL, {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  }, JSON.stringify({
    files: [{ name: testFile, data_id: 'test_001' }],
    model_version: 'vlm',
    enable_formula: false,
    enable_table: true,
  }));

  if (response.status !== 200 || response.data.code !== 0) {
    console.log(`申请失败: ${JSON.stringify(response.data)}`);
    return;
  }

  const { batch_id, file_urls } = response.data.data;
  console.log(`batch_id: ${batch_id}`);
  console.log(`上传链接已获取\n`);

  // 2. 上传文件
  console.log('=== 2. 上传文件 ===');
  for (let i = 0; i < file_urls.length; i++) {
    const fileBuffer = fs.readFileSync(filePath);
    const uploadRes = await httpRequest('PUT', file_urls[i], {
      'Content-Length': fileBuffer.length,
    }, fileBuffer);
    if (uploadRes.status === 200) {
      console.log(`上传成功!`);
    } else {
      console.log(`上传失败: ${uploadRes.status}`);
      return;
    }
  }

  // 3. 轮询解析结果
  console.log('\n=== 3. 轮询解析结果 ===');
  const queryUrl = `https://mineru.net/api/v4/extract-results/batch/${batch_id}`;
  let zipUrl = null;

  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 5000));
    const res = await httpRequest('GET', queryUrl, {
      'Authorization': `Bearer ${token}`,
    });
    if (res.data.code !== 0) {
      console.log(`  [${i + 1}] 查询失败: ${JSON.stringify(res.data)}`);
      continue;
    }
    const results = res.data.data.extract_result;
    for (const r of results) {
      if (r.state === 'done') {
        zipUrl = r.full_zip_url;
        console.log(`  解析完成!`);
        break;
      } else if (r.state === 'running' && r.extract_progress) {
        const p = r.extract_progress;
        console.log(`  [${i + 1}] 解析中: ${p.extracted_pages}/${p.total_pages} 页`);
      } else if (r.state === 'failed') {
        console.log(`  解析失败: ${r.err_msg}`);
        return;
      } else {
        console.log(`  [${i + 1}] 状态: ${r.state}`);
      }
    }
    if (zipUrl) break;
  }
  if (!zipUrl) { console.log('查询超时'); return; }

  // 4. 下载 zip
  console.log('\n=== 4. 下载结果压缩包 ===');
  const zipPath = path.join(OUTPUT_DIR, `result-${Date.now()}.zip`);
  await downloadFile(zipUrl, zipPath);
  const zipSize = fs.statSync(zipPath).size;
  console.log(`已下载: ${zipPath} (${(zipSize / 1024).toFixed(1)} KB)`);

  // 5. 解压
  console.log('\n=== 5. 解压 ===');
  const extractDir = zipPath.replace('.zip', '');
  fs.mkdirSync(extractDir, { recursive: true });
  execSync(`tar -xf "${zipPath}" -C "${extractDir}"`, { stdio: 'inherit' });
  console.log(`已解压到: ${extractDir}`);

  // 6. 列出结果
  console.log('\n=== 6. 解压结果 ===');
  function listFiles(dir, prefix = '') {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        listFiles(fullPath, prefix + item.name + '/');
      } else {
        const size = fs.statSync(fullPath).size;
        console.log(`  ${prefix}${item.name} (${(size / 1024).toFixed(1)} KB)`);
      }
    }
  }
  listFiles(extractDir);

  // 7. 读取并输出 markdown
  console.log('\n=== 7. Markdown 内容 ===');
  const mdFiles = [];
  function findMd(dir) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) findMd(full);
      else if (item.name === 'full.md') mdFiles.push(full);
    }
  }
  findMd(extractDir);

  if (mdFiles.length > 0) {
    const mdContent = fs.readFileSync(mdFiles[0], 'utf-8');
    console.log(`文件: ${mdFiles[0]}`);
    console.log(`长度: ${mdContent.length} 字符`);
    console.log('--- 内容预览 (前2000字) ---');
    console.log(mdContent.substring(0, 2000));
    if (mdContent.length > 2000) console.log('... (省略)');

    // 统计图片引用
    const imgRefs = mdContent.match(/!\[.*?\]\(.*?\)/g) || [];
    console.log(`\nMarkdown 中图片引用数: ${imgRefs.length}`);
    if (imgRefs.length > 0) {
      console.log('图片引用:');
      imgRefs.forEach(r => console.log(`  ${r}`));
    }
  } else {
    console.log('未找到 full.md 文件');
  }

  // 8. 统计图片文件
  console.log('\n=== 8. 图片文件 ===');
  const imgFiles = [];
  function findImages(dir) {
    const imgExts = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) findImages(full);
      else if (imgExts.some(ext => item.name.toLowerCase().endsWith(ext))) {
        imgFiles.push(full);
      }
    }
  }
  findImages(extractDir);
  if (imgFiles.length > 0) {
    console.log(`共 ${imgFiles.length} 个图片:`);
    imgFiles.forEach(f => {
      const size = fs.statSync(f).size;
      console.log(`  ${path.relative(extractDir, f)} (${(size / 1024).toFixed(1)} KB)`);
    });
  } else {
    console.log('未找到图片文件');
  }

  console.log('\n完成!');
}

main().catch(err => console.error('出错了:', err.message));
