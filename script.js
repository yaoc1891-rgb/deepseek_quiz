document.addEventListener('DOMContentLoaded', () => {
  const problemListEl = document.getElementById('problem-list');
  const detailEl = document.getElementById('problem-detail');

  // 渲染题目列表
  function renderProblemList() {
    problemListEl.innerHTML = '';
    window.PROBLEMS.forEach(problem => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = `${problem.id}. ${problem.title}`;
      a.dataset.id = problem.id;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        renderProblemDetail(problem);
      });
      li.appendChild(a);
      problemListEl.appendChild(li);
    });
  }

  // 渲染题目详情
  function renderProblemDetail(problem) {
    const diffClass = `diff-${problem.difficulty}`;
    detailEl.innerHTML = `
      <h2 class="problem-title">
        ${problem.id}. ${problem.title}
        <span class="problem-difficulty ${diffClass}">${problem.difficulty}</span>
      </h2>
      <p class="problem-desc">${problem.description.replace(/\n/g, '<br>')}</p>
      <div class="problem-input-output">
        <strong>示例输入：</strong><br>${problem.input}<br><br>
        <strong>输出：</strong>${problem.output}
      </div>
      <div class="problem-answer">
        <button class="answer-toggle">🔍 查看思路与代码</button>
        <pre class="answer-content" style="display:none;">${problem.answer}</pre>
      </div>
    `;

    // 绑定按钮事件
    const toggleBtn = detailEl.querySelector('.answer-toggle');
    const answerContent = detailEl.querySelector('.answer-content');
    toggleBtn.addEventListener('click', () => {
      answerContent.style.display = answerContent.style.display === 'none' ? 'block' : 'none';
      toggleBtn.textContent = answerContent.style.display === 'none' 
        ? '🔍 查看思路与代码' 
        : '✅ 已展开 —— 点击收起';
    });
  }

  // 初始化
  renderProblemList();
  // 默认显示第一题（可选）
  if (window.PROBLEMS.length > 0) {
    renderProblemDetail(window.PROBLEMS[0]);
  }
});
