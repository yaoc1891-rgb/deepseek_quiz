// 📚 题目数据（格式：数组，每项为对象）
window.PROBLEMS = [
  {
    id: 1,
    title: "两数之和",
    difficulty: "easy",
    description: "给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出和为目标值 target 的那两个整数，并返回它们的数组下标。\n\n你可以假设每种输入只会对应一个答案。但是，数组中同一个元素在答案里不能重复出现。",
    input: "nums = [2,7,11,15], target = 9",
    output: "[0,1]",
    answer: "使用哈希表存储已遍历数字及其索引。遍历数组，对每个 nums[i]，检查 target - nums[i] 是否已在哈希表中。若存在，返回 [map[target-nums[i]], i]；否则将 nums[i] 存入哈希表。\n\n时间复杂度：O(n)；空间复杂度：O(n)\n\nJavaScript 示例：\nconst twoSum = (nums, target) => {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (map.has(complement)) return [map.get(complement), i];\n    map.set(nums[i], i);\n  }\n};"
  },
  {
    id: 2,
    title: "反转链表",
    difficulty: "easy",
    description: "给你单链表的头节点 head ，请你反转链表，并返回反转后的链表。",
    input: "head = [1,2,3,4,5]",
    output: "[5,4,3,2,1]",
    answer: "迭代法：维护 prev（前驱）、curr（当前）、nextTemp（暂存下一节点）。遍历链表，每次将 curr.next 指向 prev，然后 prev = curr，curr = nextTemp。\n\n时间复杂度：O(n)；空间复杂度：O(1)\n\nJavaScript 示例：\nconst reverseList = (head) => {\n  let prev = null;\n  let curr = head;\n  while (curr) {\n    const nextTemp = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = nextTemp;\n  }\n  return prev;\n};"
  },
  {
    id: 3,
    title: "有效的括号",
    difficulty: "easy",
    description: "给定一个只包括 '('，')'，'{'，'}'，'['，']' 的字符串 s ，判断字符串是否有效。\n\n有效字符串需满足：\n1. 左括号必须用相同类型的右括号闭合。\n2. 左括号必须以正确的顺序闭合。",
    input: "s = \"()[]{}\"",
    output: "true",
    answer: "使用栈：遍历字符串，遇到左括号入栈；遇到右括号，检查栈顶是否为匹配的左括号（并出栈），否则无效。最后栈为空则有效。\n\n时间复杂度：O(n)；空间复杂度：O(n)\n\nJavaScript 示例：\nconst isValid = (s) => {\n  const stack = [];\n  const map = { ')': '(', '}': '{', ']': '[' };\n  for (const char of s) {\n    if (char in map) {\n      if (stack.pop() !== map[char]) return false;\n    } else {\n      stack.push(char);\n    }\n  }\n  return stack.length === 0;\n};"
  }
];
