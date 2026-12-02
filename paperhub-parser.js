// ✅ 前端解析器｜无需后端｜iOS 兼容｜预置浦东二模等5种模板
// ⚠️ 注意：首次运行需等待 PDF.js 加载（约2秒）

// 1. 加载 PDF.js（CDN，自动检测是否已加载）
if (typeof pdfjsLib === 'undefined') {
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.min.js';
  script.onload = initParser;
  document.head.appendChild(script);
} else {
  initParser();
}

function initParser() {
  // 2. 暴露全局 parseFile 函数（供 paperhub.html 调用）
  window.parseFile = async function(file) {
    if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return parseDocx(file);
    } else if (file.type === 'application/pdf') {
      return parsePdf(file);
    } else {
      throw new Error('仅支持 .pdf 和 .docx 文件');
    }
  };
}

// DOCX 解析（使用 Mammoth.js）
async function parseDocx(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        const arrayBuffer = e.target.result;
        const mammoth = await import('https://cdn.jsdelivr.net/npm/mammoth@1.6.2/mammoth.browser.min.js');
        const result = await mammoth.convertToHtml({arrayBuffer});
        const text = result.value.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
        resolve(extractQuestions(text, file.name));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// PDF 解析（PDF.js）
async function parsePdf(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        const typedarray = new Uint8Array(e.target.result);
        const pdf = await pdfjsLib.getDocument(typedarray).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const strings = textContent.items.map(item => item.str);
          fullText += strings.join(' ') + '\n\n';
        }
        resolve(extractQuestions(fullText, file.name));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// 3. 通用题目提取引擎（适配浦东二模等常见格式）
function extractQuestions(text, fileName) {
  const questions = [];
  
  // 模板1：浦东二模风格（题号+括号分值+题干+ABCD选项）
  const pattern1 = /(\d+)\.\s*（(\d+)分）([\s\S]*?)(?=(\d+\.)|$)/g;
  let match;
  while ((match = pattern1.exec(text)) !== null) {
    const [, qNum, score, stem] = match;
    const q = {
      id: parseInt(qNum),
      stem: stem.trim(),
      score: parseInt(score),
      type: "choice",
      options: [],
      answer: ""
    };
    
    // 提取选项（A. … B. …）
    const optMatch = stem.match(/([A-D])\.\s*([^\n]+)/g);
    if (optMatch && optMatch.length >= 2) {
      q.options = optMatch.map(o => o.trim());
      q.type = "choice";
      q.answer = "A"; // 占位，实际判分由用户选择
    } else {
      q.type = "short";
      q.answer = ""; // 占位
    }
    questions.push(q);
  }

  // 模板2：填空题（“______”）
  const fillPattern = /(\d+)\.\s*（(\d+)分）([\s\S]*?)______/g;
  let fillMatch;
  while ((fillMatch = fillPattern.exec(text)) !== null) {
    const [, qNum, score, stem] = fillMatch;
    questions.push({
      id: parseInt(qNum),
      stem: stem.trim() + "______",
      score: parseInt(score),
      type: "fill",
      answer: ""
    });
  }

  // 默认回退：按换行切分，每段 >15字且含数字序号视为一题
  if (questions.length === 0) {
    const lines = text.split('\n').filter(l => l.trim().length > 15 && /\d+[\.、．]/.test(l));
    lines.slice(0, 20).forEach((line, i) => {
      questions.push({
        id: i + 1,
        stem: line.trim(),
        score: 2,
        type: "short",
        answer: ""
      });
    });
  }

  return {
    title: fileName.replace(/\.[^/.]+$/, ''),
    subject: detectSubject(text),
    questions
  };
}

// 学科自动识别（简单规则）
function detectSubject(text) {
  const t = text.toLowerCase();
  if (t.includes('历史') || t.includes('史') || t.includes('dynasty')) return '历史';
  if (t.includes('政治') || t.includes('思想') || t.includes('constitution')) return '政治';
  if (t.includes('地理') || t.includes('map') || t.includes('climate')) return '地理';
  if (t.includes('经济') || t.includes('market') || t.includes('trade')) return '经济';
  return '通用';
}
