/**
 * 独立的日新分享卡片排版组件。只创建 DOM，不连接分享路由、不生成文件。
 * entry: { sharedAt, sharer, title, content, repostedAt }
 * 真实项目可在点击“分享”后的预览层中调用 createShareCard(entry)。
 * sharedAt / sharer 是原分享条目的字段；repostedAt 才是本次转发发生的时间。
 * 二维码直接生成在卡片中，指向日新知识库网站。
 */
(function (global) {
  'use strict';
  const svgNS = 'http://www.w3.org/2000/svg';
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  const siteUrl = 'https://rixin-knowledge-starfield.rightpika23.chatgpt.site/index.html';
  const qrSize = 33;
  const qrDataCodewords = 80;
  const qrEccCodewords = 20;
  function qrGfMultiply(x, y) {
    let result = 0;
    while (y > 0) {
      if (y & 1) result ^= x;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
      y >>>= 1;
    }
    return result;
  }
  function qrBchDigit(value) {
    let digit = 0;
    while (value) { digit += 1; value >>>= 1; }
    return digit;
  }
  function qrBchTypeInfo(value) {
    let data = value << 10;
    const generator = 0x537;
    while (qrBchDigit(data) >= qrBchDigit(generator)) {
      data ^= generator << (qrBchDigit(data) - qrBchDigit(generator));
    }
    return ((value << 10) | data) ^ 0x5412;
  }
  function qrGeneratorPolynomial(degree) {
    let polynomial = [1];
    let factor = 1;
    for (let i = 0; i < degree; i += 1) {
      const next = Array(polynomial.length + 1).fill(0);
      for (let j = 0; j < polynomial.length; j += 1) {
        next[j] ^= polynomial[j];
        next[j + 1] ^= qrGfMultiply(polynomial[j], factor);
      }
      polynomial = next;
      factor = qrGfMultiply(factor, 2);
    }
    return polynomial;
  }
  function qrAppendBits(bits, value, length) {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  }
  function qrCodewords(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    if (bytes.length > 78) throw new Error('二维码内容过长');
    const bits = [];
    qrAppendBits(bits, 0x4, 4);
    qrAppendBits(bits, bytes.length, 8);
    bytes.forEach(byte => qrAppendBits(bits, byte, 8));
    for (let i = 0; i < Math.min(4, qrDataCodewords * 8 - bits.length); i += 1) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, bit) => (n << 1) | bit, 0));
    let pad = 0;
    while (data.length < qrDataCodewords) data.push((pad++ % 2) ? 0x11 : 0xec);
    const generator = qrGeneratorPolynomial(qrEccCodewords);
    const remainder = Array(qrEccCodewords).fill(0);
    data.forEach(byte => {
      const factor = byte ^ remainder[0];
      remainder.shift();
      remainder.push(0);
      for (let i = 0; i < qrEccCodewords; i += 1) remainder[i] ^= qrGfMultiply(generator[i + 1], factor);
    });
    return data.concat(remainder);
  }
  function qrMask(mask, row, col) {
    switch (mask) {
      case 0: return (row + col) % 2 === 0;
      case 1: return row % 2 === 0;
      case 2: return col % 3 === 0;
      case 3: return (row + col) % 3 === 0;
      case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      case 5: return (row * col) % 2 + (row * col) % 3 === 0;
      case 6: return ((row * col) % 2 + (row * col) % 3) % 2 === 0;
      default: return ((row * col) % 3 + (row + col) % 2) % 2 === 0;
    }
  }
  function qrBaseMatrix() {
    const matrix = Array.from({ length: qrSize }, () => Array(qrSize).fill(null));
    const set = (x, y, value) => { if (x >= 0 && x < qrSize && y >= 0 && y < qrSize) matrix[y][x] = value; };
    const finder = (x, y) => {
      for (let dy = -1; dy <= 7; dy += 1) for (let dx = -1; dx <= 7; dx += 1) {
        const dark = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 && (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
        set(x + dx, y + dy, dark);
      }
    };
    finder(0, 0); finder(qrSize - 7, 0); finder(0, qrSize - 7);
    for (let i = 8; i < qrSize - 8; i += 1) {
      if (matrix[6][i] === null) set(i, 6, i % 2 === 0);
      if (matrix[i][6] === null) set(6, i, i % 2 === 0);
    }
    for (let y = 24; y <= 28; y += 1) for (let x = 24; x <= 28; x += 1) matrix[y][x] = Math.max(Math.abs(x - 26), Math.abs(y - 26)) !== 1;
    for (let i = 0; i < 6; i += 1) matrix[i][8] = false;
    matrix[6][8] = false; matrix[7][8] = false; matrix[8][8] = false;
    for (let i = 26; i < qrSize; i += 1) matrix[i][8] = false;
    for (let i = 0; i < 6; i += 1) matrix[8][i] = false;
    matrix[8][7] = false;
    matrix[8][8] = false;
    for (let i = 25; i < qrSize; i += 1) matrix[8][i] = false;
    matrix[qrSize - 8][8] = true;
    return matrix;
  }
  function qrSetFormat(matrix, mask) {
    const bits = qrBchTypeInfo(8 | mask);
    const bit = index => ((bits >>> index) & 1) === 1;
    for (let i = 0; i < 15; i += 1) {
      const value = bit(i);
      if (i < 6) matrix[i][8] = value;
      else if (i < 8) matrix[i + 1][8] = value;
      else matrix[qrSize - 15 + i][8] = value;
      if (i < 8) matrix[8][qrSize - i - 1] = value;
      else if (i < 9) matrix[8][15 - i] = value;
      else matrix[8][15 - i - 1] = value;
    }
    matrix[qrSize - 8][8] = true;
  }
  function qrPlaceData(matrix, codewords, mask) {
    const bits = [];
    codewords.forEach(byte => qrAppendBits(bits, byte, 8));
    let bitIndex = 0, row = qrSize - 1, direction = -1;
    for (let col = qrSize - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      while (true) {
        for (let offset = 0; offset < 2; offset += 1) {
          const x = col - offset;
          if (matrix[row][x] === null) {
            const dark = bitIndex < bits.length ? bits[bitIndex] === 1 : false;
            matrix[row][x] = dark !== qrMask(mask, row, x);
            bitIndex += 1;
          }
        }
        row += direction;
        if (row < 0 || row >= qrSize) {
          row -= direction;
          direction = -direction;
          break;
        }
      }
    }
  }
  function qrPenalty(matrix) {
    let score = 0;
    const linePenalty = line => {
      let color = line[0], length = 1;
      for (let i = 1; i < line.length; i += 1) {
        if (line[i] === color) length += 1;
        else { if (length >= 5) score += 3 + length - 5; color = line[i]; length = 1; }
      }
      if (length >= 5) score += 3 + length - 5;
      const text = line.map(value => value ? '1' : '0').join('');
      score += (text.match(/10111010000/g) || []).length * 40;
      score += (text.match(/00001011101/g) || []).length * 40;
    };
    matrix.forEach(row => linePenalty(row));
    for (let x = 0; x < qrSize; x += 1) linePenalty(matrix.map(row => row[x]));
    for (let y = 0; y < qrSize - 1; y += 1) for (let x = 0; x < qrSize - 1; x += 1) {
      if (matrix[y][x] === matrix[y + 1][x] && matrix[y][x] === matrix[y][x + 1] && matrix[y][x] === matrix[y + 1][x + 1]) score += 3;
    }
    const dark = matrix.flat().filter(Boolean).length;
    return score + Math.floor(Math.abs(dark * 100 / (qrSize * qrSize) - 50) / 5) * 10;
  }
  function buildQrSvg(text) {
    const codewords = qrCodewords(text);
    let best = null;
    for (let mask = 0; mask < 8; mask += 1) {
      const matrix = qrBaseMatrix();
      qrSetFormat(matrix, mask);
      qrPlaceData(matrix, codewords, mask);
      const score = qrPenalty(matrix);
      if (!best || score < best.score) best = { matrix, score };
    }
    const wrap = node('div', 'share-card__qr');
    wrap.setAttribute('aria-label', '扫描二维码进入日新知识库');
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (qrSize + 8) + ' ' + (qrSize + 8));
    svg.setAttribute('aria-hidden', 'true');
    const background = document.createElementNS(svgNS, 'rect');
    background.setAttribute('width', qrSize + 8); background.setAttribute('height', qrSize + 8); background.setAttribute('fill', '#fff');
    svg.appendChild(background);
    best.matrix.forEach((row, y) => row.forEach((dark, x) => {
      if (!dark) return;
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', x + 4); rect.setAttribute('y', y + 4); rect.setAttribute('width', 1); rect.setAttribute('height', 1); rect.setAttribute('fill', '#000');
      svg.appendChild(rect);
    }));
    wrap.appendChild(svg);
    return wrap;
  }
  function mockQr() {
    return buildQrSvg(siteUrl);
  }
  function firstPresent(...values) {
    return values.find(value => value !== undefined && value !== null && String(value).trim() !== '');
  }
  function displayName(value) {
    if (value && typeof value === 'object') {
      return firstPresent(value.name, value.displayName, value.nickname);
    }
    return value;
  }
  function originalSharedAt(entry) {
    return firstPresent(
      entry.originalSharedAt,
      entry.original?.sharedAt,
      entry.original?.shareTime,
      entry.sourceEntry?.sharedAt,
      entry.sourceEntry?.shareTime,
      entry.sharedAt,
      entry.shareTime,
      entry.createdAt,
      entry.date
    ) || '时间未提供';
  }
  function originalSharer(entry) {
    return firstPresent(
      displayName(entry.originalSharer),
      displayName(entry.original?.sharer),
      displayName(entry.sourceEntry?.sharer),
      displayName(entry.sharer),
      displayName(entry.author),
      displayName(entry.original?.author),
      displayName(entry.sourceEntry?.author),
      displayName(entry.user)
    ) || '匿名';
  }
  function createShareCard(data) {
    if (!data || typeof data !== 'object') throw new TypeError('createShareCard(data) 需要内容对象');
    const card=node('article','share-card');
    if(String(data.content||'').length>320)card.dataset.length='long';
    card.setAttribute('aria-label',`日新星空分享卡片：${data.title||'未命名分享'}`);
    const header=node('header','share-card__header');
    const roof=node('img','share-card__roof');roof.src='./assets/roof.png';roof.alt='';
    roof.setAttribute('aria-hidden','true');
    const intro=node('p','share-card__intro');
    intro.append(document.createTextNode(`${originalSharedAt(data)}，${originalSharer(data)}\n在复旦文理学社关注：`));
    const title=node('h2','share-card__title',data.title||'未命名分享');
    const lead=node('p','share-card__lead','TA写道：');
    header.append(roof,intro,title,lead);
    const body=node('div','share-card__body',String(data.content||''));
    const footer=node('footer','share-card__footer');
    const resurfaced=node('p','share-card__resurfaced',`我在${data.repostedAt||'今天'}读到了TA的这篇分享。\n我觉得这些思考依然值得被看见。`);
    const label=node('p','share-card__qr-label','扫描二维码进入学社星空\n让曾经发生的思考不再被遗忘');
    footer.append(resurfaced,mockQr(),label);
    card.append(header,body,footer);
    const titleLength=Array.from(String(data.title||'')).length;
    if (titleLength > 14) card.dataset.titleSize='small';
    if (titleLength > 22) card.dataset.titleSize='tiny';
    if (titleLength > 32) card.dataset.titleSize='micro';
    document.fonts.ready.then(()=>requestAnimationFrame(()=>fitShareCard(card)));
    return card;
  }
  async function fitShareCard(card){
    if(!card.isConnected)return;
    await document.fonts.ready;
    const title=card.querySelector('.share-card__title'),lead=card.querySelector('.share-card__lead');
    let size=parseFloat(getComputedStyle(title).fontSize);
    while(size>24&&(title.getBoundingClientRect().bottom>lead.getBoundingClientRect().top-30||title.scrollWidth>title.clientWidth+1)){
      size-=1;title.style.fontSize=size+'px';
    }
    const intro=card.querySelector('.share-card__intro');
    let introSize=32;
    while(introSize>20&&intro.getBoundingClientRect().bottom>title.getBoundingClientRect().top-24){intro.style.fontSize=(--introSize)+'px';}
  }
  global.fitShareCard=fitShareCard;
  global.createShareCard=createShareCard;
})(window);
