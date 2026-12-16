export interface DsaTestCase {
  input: string;
  expectedOutput: string;
  hidden?: boolean;
}

export interface DsaProblem {
  id: string;
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topics: string[];
  companies: string[];
  statement: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  signature: string;
  hints: string[];
  testCases: DsaTestCase[];
  expectedTimeComplexity: string;
  expectedSpaceComplexity: string;
  starterCode: Record<string, string>;
}

export const DSA_PROBLEM_BANK: DsaProblem[] = [
  {
    id: 'dsa-two-sum',
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    topics: ['Array', 'Hash Table'],
    companies: ['MNC', 'Startup', 'Service-based'],
    statement:
      'Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. You may assume each input has exactly one solution, and you may not use the same element twice.',
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 9' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Exactly one valid answer exists.'],
    signature: 'def two_sum(nums: list[int], target: int) -> list[int]',
    hints: [
      'A brute-force nested loop checks all pairs in O(n^2).',
      'Store each visited number and its index in a hash map so you can check `target - num` in O(1).',
    ],
    testCases: [
      { input: '2 7 11 15\n9', expectedOutput: '0 1' },
      { input: '3 2 4\n6', expectedOutput: '1 2' },
      { input: '3 3\n6', expectedOutput: '0 1', hidden: true },
    ],
    expectedTimeComplexity: 'O(n)',
    expectedSpaceComplexity: 'O(n)',
    starterCode: {
      python: `import sys

def two_sum(nums, target):
    # Write your solution here
    pass

lines = sys.stdin.read().strip().splitlines()
if len(lines) >= 2:
    nums = list(map(int, lines[0].split()))
    target = int(lines[1])
    res = two_sum(nums, target)
    if res:
        print(f"{res[0]} {res[1]}")
`,
      javascript: `const fs = require('fs');

function twoSum(nums, target) {
  // Write your solution here
  return [];
}

const lines = fs.readFileSync(0, 'utf8').trim().split('\\n');
if (lines.length >= 2) {
  const nums = lines[0].trim().split(/\\s+/).map(Number);
  const target = Number(lines[1]);
  const res = twoSum(nums, target);
  if (res.length === 2) console.log(res[0] + ' ' + res[1]);
}
`,
    },
  },
  {
    id: 'dsa-valid-parentheses',
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topics: ['String', 'Stack'],
    companies: ['MNC', 'Service-based'],
    statement:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, print `true` if the input string is valid and `false` otherwise. Brackets must close in the correct order.',
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only.'],
    signature: 'def is_valid(s: str) -> bool',
    hints: ['Use a stack to push opening brackets and match closing brackets against the top of the stack.'],
    testCases: [
      { input: '()[]{}', expectedOutput: 'true' },
      { input: '(]', expectedOutput: 'false' },
      { input: '([{}])', expectedOutput: 'true', hidden: true },
    ],
    expectedTimeComplexity: 'O(n)',
    expectedSpaceComplexity: 'O(n)',
    starterCode: {
      python: `import sys

def is_valid(s):
    # Write your solution here
    pass

s = sys.stdin.read().strip()
if s:
    res = is_valid(s)
    if res is not None:
        print('true' if res else 'false')
`,
      javascript: `const fs = require('fs');

function isValid(s) {
  // Write your solution here
  return false;
}

const s = fs.readFileSync(0, 'utf8').trim();
if (s) console.log(isValid(s) ? 'true' : 'false');
`,
    },
  },
  {
    id: 'dsa-max-subarray',
    slug: 'maximum-subarray',
    title: 'Maximum Subarray (Kadane’s Algorithm)',
    difficulty: 'Medium',
    topics: ['Array', 'Dynamic Programming'],
    companies: ['MNC', 'Startup'],
    statement:
      'Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and print its sum.',
    examples: [
      { input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]', output: '6', explanation: '[4, -1, 2, 1] has the largest sum 6.' },
      { input: 'nums = [1]', output: '1' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    signature: 'def max_subarray(nums: list[int]) -> int',
    hints: ['Track current running sum; reset to `num` whenever `cur + num < num`.'],
    testCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { input: '1', expectedOutput: '1' },
      { input: '5 4 -1 7 8', expectedOutput: '23', hidden: true },
    ],
    expectedTimeComplexity: 'O(n)',
    expectedSpaceComplexity: 'O(1)',
    starterCode: {
      python: `import sys

def max_subarray(nums):
    # Write your solution here
    pass

data = sys.stdin.read().strip()
if data:
    nums = list(map(int, data.split()))
    res = max_subarray(nums)
    if res is not None:
        print(res)
`,
      javascript: `const fs = require('fs');

function maxSubarray(nums) {
  // Write your solution here
  return 0;
}

const data = fs.readFileSync(0, 'utf8').trim();
if (data) console.log(maxSubarray(data.split(/\\s+/).map(Number)));
`,
    },
  },
  {
    id: 'dsa-binary-search',
    slug: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    topics: ['Array', 'Binary Search'],
    companies: ['MNC', 'Service-based', 'Startup'],
    statement:
      'Given a sorted array of integers `nums` in ascending order and an integer `target`, print the index of `target` if it exists, otherwise print `-1`. Your algorithm must run in O(log n) time.',
    examples: [
      { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 9', output: '4' },
      { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 2', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 10^4', 'All integers in nums are unique and sorted ascending.'],
    signature: 'def search(nums: list[int], target: int) -> int',
    hints: ['Maintain `lo` and `hi` pointers and halve the search interval each step.'],
    testCases: [
      { input: '-1 0 3 5 9 12\n9', expectedOutput: '4' },
      { input: '-1 0 3 5 9 12\n2', expectedOutput: '-1' },
      { input: '5\n5', expectedOutput: '0', hidden: true },
    ],
    expectedTimeComplexity: 'O(log n)',
    expectedSpaceComplexity: 'O(1)',
    starterCode: {
      python: `import sys

def search(nums, target):
    # Write your solution here
    return -1

lines = sys.stdin.read().strip().splitlines()
if len(lines) >= 2:
    nums = list(map(int, lines[0].split()))
    target = int(lines[1])
    print(search(nums, target))
`,
      javascript: `const fs = require('fs');

function search(nums, target) {
  // Write your solution here
  return -1;
}

const lines = fs.readFileSync(0, 'utf8').trim().split('\\n');
if (lines.length >= 2) {
  console.log(search(lines[0].trim().split(/\\s+/).map(Number), Number(lines[1])));
}
`,
    },
  },
];
