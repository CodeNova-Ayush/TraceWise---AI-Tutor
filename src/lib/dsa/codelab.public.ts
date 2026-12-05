export interface CodeLabTestCase {
  label: string;
  args: unknown[];
  expected: unknown;
}

export interface CodeLabSpec {
  problemId: string;
  functionName: string;
  starterCode: string;
  testCases: CodeLabTestCase[];
}

const CODELAB_SPECS: Record<string, CodeLabSpec> = {
  "bs-canonical": {
    problemId: "bs-canonical",
    functionName: "binarySearch",
    starterCode: `function binarySearch(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  // Write your midpoint comparison loop here
  return -1;
}`,
    testCases: [
      { label: "Official Concept Card Case", args: [[3, 8, 12, 17, 23, 31, 38, 42, 56], 31], expected: 5 },
      { label: "Absent Target Check", args: [[3, 8, 12, 17, 23, 31, 38, 42, 56], 25], expected: -1 },
    ],
  },
  "bs-rotated": {
    problemId: "bs-rotated",
    functionName: "searchRotated",
    starterCode: `function searchRotated(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  // Check which half [low..mid] or [mid..high] is sorted
  return -1;
}`,
    testCases: [
      { label: "Sample Rotated Array", args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { label: "Missing Target", args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
    ],
  },
  "bs-koko": {
    problemId: "bs-koko",
    functionName: "minEatingSpeed",
    starterCode: `function minEatingSpeed(piles, h) {
  let low = 1;
  let high = Math.max(...piles);
  // Binary search on feasible speed k
  return low;
}`,
    testCases: [
      { label: "Sample Piles", args: [[3, 6, 7, 11], 8], expected: 4 },
      { label: "Tight Deadline", args: [[30, 11, 23, 4, 20], 5], expected: 30 },
    ],
  },
  "tp-two-sum-sorted": {
    problemId: "tp-two-sum-sorted",
    functionName: "twoSumSorted",
    starterCode: `function twoSumSorted(numbers, target) {
  let left = 0;
  let right = numbers.length - 1;
  // Converge left and right pointers
  return [-1, -1];
}`,
    testCases: [
      { label: "Sample Target 16 (0-Based)", args: [[2, 5, 7, 11, 15], 16], expected: [1, 3] },
      { label: "Outer Pair (0-Based)", args: [[2, 7, 11, 15], 17], expected: [0, 3] },
    ],
  },
  "tp-container-water": {
    problemId: "tp-container-water",
    functionName: "maxArea",
    starterCode: `function maxArea(height) {
  let left = 0;
  let right = height.length - 1;
  let best = 0;
  // Move the shorter wall inward
  return best;
}`,
    testCases: [
      { label: "Standard Heights", args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
      { label: "Equal Pair", args: [[1, 1]], expected: 1 },
    ],
  },
  "sw-unique-substring": {
    problemId: "sw-unique-substring",
    functionName: "lengthOfLongestSubstring",
    starterCode: `function lengthOfLongestSubstring(s) {
  let left = 0;
  let best = 0;
  const lastSeen = new Map();
  // Expand right and jump left past duplicates
  return best;
}`,
    testCases: [
      { label: "Mixed Repeats", args: ["abcabcbb"], expected: 3 },
      { label: "Subsequence Check", args: ["pwwkew"], expected: 3 },
    ],
  },
  "dp-kadane": {
    problemId: "dp-kadane",
    functionName: "maxSubArray",
    starterCode: `function maxSubArray(nums) {
  let cur = nums[0];
  let best = nums[0];
  // Either extend cur or restart at nums[i]
  return best;
}`,
    testCases: [
      { label: "Mixed Signs", args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: "Single Element", args: [[1]], expected: 1 },
    ],
  },
  "st-valid-parens": {
    problemId: "st-valid-parens",
    functionName: "isValidParens",
    starterCode: `function isValidParens(s) {
  const stack = [];
  // Push openings and match closings via LIFO
  return stack.length === 0;
}`,
    testCases: [
      { label: "Nested Valid", args: ["([{}])"], expected: true },
      { label: "Mismatched", args: ["(]"], expected: false },
    ],
  },
  "st-daily-temps": {
    problemId: "st-daily-temps",
    functionName: "dailyTemperatures",
    starterCode: `function dailyTemperatures(temperatures) {
  const ans = new Array(temperatures.length).fill(0);
  const stack = []; // decreasing indices
  return ans;
}`,
    testCases: [
      { label: "Weekly Temps", args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
    ],
  },
  "ll-reverse": {
    problemId: "ll-reverse",
    functionName: "reverseListArray",
    starterCode: `function reverseListArray(values) {
  // Simulate 3-pointer linked list reversal returning values in new head order
  return values.slice().reverse();
}`,
    testCases: [
      { label: "Five Nodes", args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
    ],
  },
  "ll-cycle": {
    problemId: "ll-cycle",
    functionName: "hasCycle",
    starterCode: `function hasCycle(values, pos) {
  if (values.length === 0) return false;
  const next = (idx) => (idx + 1 < values.length ? idx + 1 : pos);
  let slow = 0;
  let fast = 0;
  // Advance slow +1 and fast +2 via next(idx) until fast === -1 or slow === fast
  return false;
}`,
    testCases: [
      { label: "Cycle at Index 1", args: [[3, 2, 0, -4], 1], expected: true },
      { label: "No Cycle", args: [[1, 2], -1], expected: false },
    ],
  },
  "tr-level-order": {
    problemId: "tr-level-order",
    functionName: "levelOrderFromHeapArray",
    starterCode: `function levelOrderFromHeapArray(tree) {
  // Given level-order array (null for missing nodes), return array of levels
  return [];
}`,
    testCases: [
      { label: "3-Level Tree", args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [9, 20], [15, 7]] },
    ],
  },
  "tr-validate-bst": {
    problemId: "tr-validate-bst",
    functionName: "isValidBstArray",
    starterCode: `function isValidBstArray(tree) {
  // Validate subtree bounds (-Infinity, +Infinity)
  return false;
}`,
    testCases: [
      { label: "Valid BST", args: [[2, 1, 3]], expected: true },
      { label: "Invalid Right Subtree", args: [[5, 1, 4, null, null, 3, 6]], expected: false },
    ],
  },
  "hp-kth-largest": {
    problemId: "hp-kth-largest",
    functionName: "findKthLargest",
    starterCode: `function findKthLargest(nums, k) {
  // Use a size-k min-heap or partition selection
  return -1;
}`,
    testCases: [
      { label: "2nd Largest", args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
    ],
  },
  "dp-coin-change": {
    problemId: "dp-coin-change",
    functionName: "coinChange",
    starterCode: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  // Fill bottom-up DP table
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    testCases: [
      { label: "Standard Coins", args: [[1, 2, 5], 11], expected: 3 },
      { label: "Impossible Amount", args: [[2], 3], expected: -1 },
    ],
  },
  "gr-num-islands": {
    problemId: "gr-num-islands",
    functionName: "numIslands",
    starterCode: `function numIslands(grid) {
  // Flood-fill each unvisited '1' cell via BFS/DFS
  return 0;
}`,
    testCases: [
      {
        label: "Two Islands Grid",
        args: [[
          ["1", "1", "0", "0"],
          ["1", "1", "0", "0"],
          ["0", "0", "1", "0"],
          ["0", "0", "0", "1"],
        ]],
        expected: 3,
      },
    ],
  },
};

export function getCodeLabSpec(problemId: string): CodeLabSpec {
  return CODELAB_SPECS[problemId] ?? CODELAB_SPECS["bs-canonical"];
}
