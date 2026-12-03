// ✅ 全局试卷数据（初始为空，由 data.js 或用户上传填充）
let PAPERS = [];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  renderPaperList();
  setupEventListeners();
});

function setupEventListeners() {
  // 上传按钮
  document.getElementById('upload-btn').addEventListener('click', () => {
    document.getElementById('file-input').click();
  });

  // 文件选择
  document.getElementById('file-input').addEventListener('change', handleFileUpload);

  // 答题提交事件委托（动态生成的按钮）
  document.getElementById('paper-detail').addEventListener('click', e => {
    if (e.target.classList.contains('submit-btn')) {
      submitPaper();
    }
    if (e.target.classList.contains('reset-btn')) {
      resetPaper();
    }
  });
}

// 渲染试卷列表
function renderPaperList() {
  const listEl = document.getElementById('paper-list');
  listEl.innerHTML = '';
  if (PAPERS.length === 0) {
    listEl.innerHTML = '<li class="no-data">暂无试卷，点击「上传新试卷」添加</li>';
    return;
  }
  PAPERS.forEach((paper, idx) => {
    const li = document.createElement('li');
    li.textContent = paper.title || `试卷 #${idx + 1}`;
    li.dataset.index = idx;
    li.addEventListener('click', () => renderPaperDetail(idx));
    listEl.appendChild(li);
  });
}

// 渲染试卷详情（含答题界面）
function renderPaperDetail(paperIndex) {
  const paper = PAPERS[paperIndex];
  if (!paper || !paper.questions || paper.questions.length === 0) {
    document.getElementById('paper-detail').innerHTML =
      '<div class="placeholder">⚠️ 试卷数据异常，请检查 JSON 格式</div>';
    return;
  }

  let html = `
    <h2 class="paper-title">${paper.title}</h2>
    <p class="paper-meta">📝 ${paper.subject || '语文'}｜⏱️ ${paper.duration || '不限时'}｜共 ${paper.questions.length} 题</p>
    <form id="paper-form">
  `;

  paper.questions.forEach((q, qIdx) => {
    const userAns = localStorage.getItem(`paper_${paperIndex}_q_${qIdx}`) || '';
    const isMultiple = Array.isArray(q.answer); // 多选题标记
    const selectedOptions = isMultiple ? (userAns ? userAns.split(',') : []) : [userAns];

    html += `<div class="question" data-qid="${qIdx}">`;
    html += `<div class="q-title">第 ${qIdx + 1} 题（${q.type || '单选'}）</div>`;
    html += `<div class="q-body">${q.stem}</div>`;

    if (q.type === 'choice' || q.type === 'multi-choice') {
      html += `<div class="options">`;
      (q.options || []).forEach((opt, optIdx) => {
        const key = String.fromCharCode(65 + optIdx); // A, B, C...
        const isChecked = isMultiple 
          ? selectedOptions.includes(key)
          : selectedOptions[0] === key;
        html += `
          <label class="option-btn ${isChecked ? 'selected' : ''}">
            <input type="${isMultiple ? 'checkbox' : 'radio'}"
                   name="q${qIdx}" value="${key}" ${isChecked ? 'checked' : ''}>
            ${key}. ${opt}
          </label>
        `;
      });
      html += `</div>`;
    } else if (q.type === 'fill') {
      html += `<input type="text" class="answer-input" 
                      name="q${qIdx}" 
                      placeholder="请输入答案..." 
                      value="${userAns}">`;
    } else if (q.type === 'judge') {
      const yesChecked = userAns === 'true';
      const noChecked = userAns === 'false';
      html += `<div class="options">`;
      html += `<label class="option-btn ${yesChecked ? 'selected' : ''}">
                 <input type="radio" name="q${qIdx}" value="true" ${yesChecked ? 'checked' : ''}> ✅ 正确
               </label>`;
      html += `<label class="option-btn ${noChecked ? 'selected' : ''}">
                 <input type="radio" name="q${qIdx}" value="false" ${noChecked ? 'checked' : ''}> ❌ 错误
               </label>`;
      html += `</div>`;
    }

    html += `</div>`;
  });

  html += `
      <div style="margin-top: 1.5rem;">
        <button type="button" class="btn btn-primary submit-btn">✅ 提交判分</button>
        <button type="button" class="btn btn-secondary reset-btn" style="margin-left: 12px;">🔄 重置作答</button>
      </div>
    </form>
  `;

  document.getElementById('paper-detail').innerHTML = html;

  // 高亮当前试卷项
  document.querySelectorAll('#paper-list li').forEach(li => {
    li.classList.remove('active');
    if (li.dataset.index == paperIndex) li.classList.add('active');
  });
}

// 提交判分
function submitPaper() {
  const form = document.getElementById('paper-form');
  if (!form) return;

  const paperIndex = parseInt(document.querySelector('#paper-list li.active')?.dataset.index);
  const paper = PAPERS[paperIndex];
  if (!paper) return;

  let score = 0;
  const total = paper.questions.length;
  const results = [];

  paper.questions.forEach((q, qIdx) => {
    const inputs = form.querySelectorAll(`input[name="q${qIdx}"]`);
    let userAns = null;

    if (q.type === 'choice') {
      const checked = [...inputs].find(i => i.checked);
      userAns = checked ? checked.value : '';
    } else if (q.type === 'multi-choice') {
      const checked = [...inputs].filter(i => i.checked).map(i => i.value);
      userAns = checked.length > 0 ? checked.join(',') : '';
    } else if (q.type === 'fill') {
      const input = form.querySelector(`input[name="q${qIdx}"]`);
      userAns = input ? input.value.trim() : '';
    } else if (q.type === 'judge') {
      const checked = [...inputs].find(i => i.checked);
      userAns = checked ? checked.value : '';
    }

    // 保存到 localStorage（持久化）
    localStorage.setItem(`paper_${paperIndex}_q_${qIdx}`, String(userAns));

    // 判分逻辑（严格字符串匹配，填空题忽略首尾空格）
    let correct = false;
    if (q.type === 'fill') {
      correct = userAns && String(q.answer).trim() === userAns.trim();
    } else if (Array.isArray(q.answer)) {
      // 多选：答案数组 vs 用户提交的逗号分隔字符串
      const ansSet = new Set(q.answer.map(a => String(a)));
      const userSet = new Set(userAns ? userAns.split(',').map(s => s.trim()) : []);
      correct = ansSet.size === userSet.size && [...ansSet].every(a => userSet.has(a));
    } else {
      correct = String(q.answer) === String(userAns);
    }

    results.push({ qIdx, userAns, correct, answer: q.answer });
    if (correct) score++;
  });

  // 渲染结果
  const resultHtml = `
    <h3>📊 判分结果</h3>
    <p class="score-result ${score === total ? 'correct' : score === 0 ? 'wrong' : ''}">
      你答对了 <strong>${score}/${total}</strong> 题（得分：${Math.round((score / total) * 100)} 分）
    </p>
    <h4>详细解析：</h4>
    <ul style="padding-left:1.5rem;margin-top:1rem;">
  ` + results.map(r => `
      <li style="margin: 0.6rem 0; line-height: 1.5;">
        <strong>第 ${r.qIdx + 1} 题：</strong>
        ${r.correct ? '✅ 正确' : `❌ 错误（你的答案：${r.userAns || '未作答'}｜参考答案：${JSON.stringify(r.answer)}）`}
      </li>
    `).join('') + '</ul>';

  document.getElementById('paper-detail').innerHTML = resultHtml;
}

// 重置作答
function resetPaper() {
  const paperIndex = parseInt(document.querySelector('#paper-list li.active')?.dataset.index);
  if (paperIndex == null) return;
  const paper = PAPERS[paperIndex];
  for (let i = 0; i < paper.questions.length; i++) {
    localStorage.removeItem(`paper_${paperIndex}_q_${i}`);
  }
  renderPaperDetail(paperIndex);
}

// 处理上传的 JSON / JSONL 试卷文件
function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (event) {
    try {
      const text = (event.target.result || '').trim();
      if (!text) {
        alert('❌ 文件为空');
        return;
      }

      let papers = [];

      // 判断是否为 JSONL（每行一个独立 JSON 对象）
      const isJsonl = file.name.toLowerCase().endsWith('.jsonl') ||
                      (text.includes('\n') && !text.trimStart().startsWith('['));

      if (isJsonl) {
        // 按行解析 JSONL
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l);
        for (let i = 0; i < lines.length; i++) {
          try {
            const obj = JSON.parse(lines[i]);
            if (obj && obj.questions && Array.isArray(obj.questions)) {
              papers.push(obj);
            } else {
              console.warn(`第 ${i + 1} 行缺少 questions 字段，已跳过`);
            }
          } catch (lineErr) {
            console.warn(`第 ${i + 1} 行解析失败:`, lineErr.message);
          }
        }
        if (papers.length === 0) {
          alert('❌ JSONL 中没有解析出有效试卷（每行需要是一个包含 questions 的对象）');
          return;
        }
      } else {
        // 标准 JSON 解析
        const json = JSON.parse(text);
        if (Array.isArray(json)) {
          papers = json;
        } else if (json && json.questions) {
          // 兼容单份试卷对象
          papers = [json];
        } else {
          alert('❌ 无效试卷格式：请确保是试卷数组，或单个包含 questions 的对象');
          return;
        }
      }

      // 最终校验
      const valid = papers.filter(p => p && Array.isArray(p.questions) && p.questions.length > 0);
      if (valid.length === 0) {
        alert('❌ 没有找到有效试卷（需要包含 questions 数组）');
        return;
      }

      PAPERS = [...PAPERS, ...valid];
      localStorage.setItem('PAPERS', JSON.stringify(PAPERS));
      renderPaperList();
      alert(`✅ 成功导入 ${valid.length} 份试卷！`);
    } catch (err) {
      alert('❌ 解析失败：' + err.message);
    }
  };
  reader.readAsText(file, 'UTF-8');
}

// 尝试从 localStorage 恢复试卷（首次加载时）
if (typeof localStorage !== 'undefined') {
  const saved = localStorage.getItem('PAPERS');
  if (saved) {
    try {
      PAPERS = JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load saved papers', e);
    }
  }
}
