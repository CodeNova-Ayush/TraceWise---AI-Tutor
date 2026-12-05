import "server-only";

import {
  CANONICAL_FINAL_INDEX,
  CANONICAL_INSPECTIONS,
  CANONICAL_MID_SEQUENCE,
  CANONICAL_STEPS_EN,
  CONCEPT_CARD_EXTENSION_NEXT_STEPS,
  getCanonicalSolution,
} from "@/lib/tutoring/reference-solution.server";
import type { AlgorithmVisualStep, CanonicalSolutionPayload } from "@/types/tutoring";

export interface ProblemPedagogyProfile {
  requiredTokens: Array<{ pattern: RegExp; label: string }>;
  misconceptionPatterns: Array<{
    pattern: RegExp;
    label: string;
    hint: string;
  }>;
  hint1: string;
  hint2: string;
  nextStep: string;
  solution: CanonicalSolutionPayload;
}

const BS_CANONICAL_VISUAL_STEPS: AlgorithmVisualStep[] = [
  {
    iteration: 1,
    pseudocodeLine: 3,
    title: "Iteration 1 · First Midpoint Halving",
    decision:
      "low = 0, high = 8, mid = floor((0 + 8) / 2) = 4. array[4] = 23 < 31, so eliminate indices 0..4 and set low = 5.",
    variables: { low: 0, high: 8, mid: 4, "array[mid]": 23, target: 31 },
    activeIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    eliminatedIndices: [],
    foundIndices: [],
    pointerLabels: { 0: "low", 4: "mid", 8: "high" },
  },
  {
    iteration: 2,
    pseudocodeLine: 6,
    title: "Iteration 2 · Narrowing Upper Bound",
    decision:
      "low = 5, high = 8, mid = floor((5 + 8) / 2) = 6. array[6] = 38 > 31, so eliminate indices 6..8 and set high = 5.",
    variables: { low: 5, high: 8, mid: 6, "array[mid]": 38, target: 31 },
    activeIndices: [5, 6, 7, 8],
    eliminatedIndices: [0, 1, 2, 3, 4],
    foundIndices: [],
    pointerLabels: { 5: "low", 6: "mid", 8: "high" },
  },
  {
    iteration: 3,
    pseudocodeLine: 4,
    title: "Iteration 3 · Exact Target Match",
    decision:
      "low = 5, high = 5, mid = floor((5 + 5) / 2) = 5. array[5] = 31 == 31! Found at index 5 after 3 middle elements inspected.",
    variables: { low: 5, high: 5, mid: 5, "array[mid]": 31, target: 31 },
    activeIndices: [5],
    eliminatedIndices: [0, 1, 2, 3, 4, 6, 7, 8],
    foundIndices: [5],
    pointerLabels: { 5: "FOUND" },
  },
];

const REGISTRY: Record<string, ProblemPedagogyProfile> = {
  "bs-canonical": {
    requiredTokens: [],
    misconceptionPatterns: [],
    hint1: "",
    hint2: "",
    nextStep: CONCEPT_CARD_EXTENSION_NEXT_STEPS.en,
    solution: {
      ...getCanonicalSolution("en"),
      steps: CANONICAL_STEPS_EN,
      visualSteps: BS_CANONICAL_VISUAL_STEPS,
      finalIndex: CANONICAL_FINAL_INDEX,
      inspections: CANONICAL_INSPECTIONS,
      midSequence: [...CANONICAL_MID_SEQUENCE],
      codeSolutions: {
        typescript: `function binarySearch(nums: number[], target: number): number {
  let low = 0, high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
        python: `def binary_search(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
        cpp: `int binarySearch(const vector<int>& nums, int target) {
    int low = 0, high = (int)nums.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
      },
    },
  },
  "bs-rotated": {
    requiredTokens: [
      { pattern: /\b(0|low)\b.*\b(6|high)\b/i, label: "initial bounds (low=0, high=6)" },
      { pattern: /\bmid\s*[=:]?\s*3\b|\b7\b/i, label: "first mid=3 (val 7)" },
      { pattern: /(sorted|left|right|half|nums\[low\])/i, label: "sorted-half detection" },
      { pattern: /\b4\b/i, label: "final index 4" },
    ],
    misconceptionPatterns: [
      {
        pattern: /\b(sort|linear|scan|every|one by one)\b/i,
        label: "Avoiding O(n) scan or re-sorting",
        hint: "Re-sorting or scanning costs O(n log n) or O(n). Compare nums[low] with nums[mid]—why must at least one half already be sorted?",
      },
    ],
    hint1:
      "At any midpoint in a rotated sorted array, compare nums[low] against nums[mid]: which half [low..mid] or [mid..high] is guaranteed to be ordered?",
    hint2:
      "Trace mid=3 (value 7): [4, 5, 6, 7] is sorted! Does target 0 lie inside [4..7]? If not, update low = mid + 1 and trace the remaining right half.",
    nextStep: "Try finding target 3 (absent) or pivot duplicates to see how sorted-half bounds behave.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 6, mid: 3, value: 7, decision: "Left [4..7] sorted, 0 not in [4..7] -> low = 4" },
        { iteration: 2, low: 4, high: 6, mid: 5, value: 1, decision: "Right [1..2] sorted, 0 not in [1..2] -> high = 4" },
        { iteration: 3, low: 4, high: 4, mid: 4, value: 0, decision: "nums[4] == 0 -> Found at index 4" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 5,
          title: "Step 1 · Left Half [0..3] Is Sorted",
          decision: "low=0, high=6, mid=3 (val=7). nums[0]=4 <= nums[3]=7 so left is sorted, but 0 is outside [4..7] -> jump right (low=4).",
          variables: { low: 0, high: 6, mid: 3, val: 7 },
          activeIndices: [0, 1, 2, 3, 4, 5, 6],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "low", 3: "mid", 6: "high" },
        },
        {
          iteration: 2,
          pseudocodeLine: 7,
          title: "Step 2 · Narrow Into Right Sorted Half",
          decision: "low=4, high=6, mid=5 (val=1). nums[4]=0 > nums[5]=1 so right [1..2] is sorted; 0 is not in [1..2] -> high=4.",
          variables: { low: 4, high: 6, mid: 5, val: 1 },
          activeIndices: [4, 5, 6],
          eliminatedIndices: [0, 1, 2, 3],
          foundIndices: [],
          pointerLabels: { 4: "low", 5: "mid", 6: "high" },
        },
        {
          iteration: 3,
          pseudocodeLine: 4,
          title: "Step 3 · Target Located at Index 4",
          decision: "low=4, high=4, mid=4 (val=0) matches target 0! Return index 4.",
          variables: { low: 4, high: 4, mid: 4, val: 0 },
          activeIndices: [4],
          eliminatedIndices: [0, 1, 2, 3, 5, 6],
          foundIndices: [4],
          pointerLabels: { 4: "FOUND" },
        },
      ],
      finalIndex: 4,
      inspections: 3,
      midSequence: [3, 5, 4],
      explanation:
        "Modified Binary Search checks which half is monotonically sorted at each midpoint: mid=3 (7) -> low=4, mid=5 (1) -> high=4, mid=4 (0) -> found at index 4.",
      codeSolutions: {
        typescript: `function searchRotated(nums: number[], target: number): number {
  let low = 0, high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[low] <= nums[mid]) {
      if (nums[low] <= target && target < nums[mid]) high = mid - 1;
      else low = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[high]) low = mid + 1;
      else high = mid - 1;
    }
  }
  return -1;
}`,
        python: `def search_rotated(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[low] <= nums[mid]:
            if nums[low] <= target < nums[mid]: high = mid - 1
            else: low = mid + 1
        else:
            if nums[mid] < target <= nums[high]: low = mid + 1
            else: high = mid - 1
    return -1`,
        cpp: `int searchRotated(const vector<int>& nums, int target) {
    int low = 0, high = (int)nums.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        if (nums[low] <= nums[mid]) {
            if (nums[low] <= target && target < nums[mid]) high = mid - 1;
            else low = mid + 1;
        } else {
            if (nums[mid] < target && target <= nums[high]) low = mid + 1;
            else high = mid - 1;
        }
    }
    return -1;
}`,
      },
    },
  },
  "bs-koko": {
    requiredTokens: [
      { pattern: /\b(1|low)\b.*\b(11|high|max)\b/i, label: "speed range [1..11]" },
      { pattern: /(ceil|hour|hours|division)/i, label: "hoursNeeded ceiling check" },
      { pattern: /\b4\b/, label: "minimum speed 4" },
    ],
    misconceptionPatterns: [],
    hint1:
      "What is the smallest and largest possible eating speed? Notice feasibility switches monotonically from too-slow (hours > 8) to fast-enough (hours <= 8).",
    hint2:
      "Test candidate speed mid = 6 -> ceil(3/6)+ceil(6/6)+ceil(7/6)+ceil(11/6) = 6 <= 8, so save 6 and shrink high = 5 to see if slower speeds still finish within 8 hours.",
    nextStep: "Apply Binary Search on Answer to Capacity To Ship Packages Within D Days.",
    solution: {
      steps: [
        { iteration: 1, low: 1, high: 11, mid: 6, value: 6, decision: "hours(6) = 6 <= 8 -> feasible, ans=6, high=5" },
        { iteration: 2, low: 1, high: 5, mid: 3, value: 10, decision: "hours(3) = 10 > 8 -> too slow, low=4" },
        { iteration: 3, low: 4, high: 5, mid: 4, value: 8, decision: "hours(4) = 8 <= 8 -> feasible, ans=4, high=3 -> stop!" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 5,
          title: "Test Speed mid = 6",
          decision: "Range [1..11]: speed 6 takes 1+1+2+2 = 6h <= 8h. Record ans = 6 and search slower left half [1..5].",
          variables: { low: 1, high: 11, mid: 6, hours: 6, ans: 6 },
          activeIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "low", 5: "mid", 10: "high" },
        },
        {
          iteration: 2,
          pseudocodeLine: 6,
          title: "Test Speed mid = 3",
          decision: "Range [1..5]: speed 3 takes 1+2+3+4 = 10h > 8h. Too slow! Discard [1..3] via low = 4.",
          variables: { low: 1, high: 5, mid: 3, hours: 10, ans: 6 },
          activeIndices: [0, 1, 2, 3, 4],
          eliminatedIndices: [5, 6, 7, 8, 9, 10],
          foundIndices: [],
          pointerLabels: { 0: "low", 2: "mid", 4: "high" },
        },
        {
          iteration: 3,
          pseudocodeLine: 5,
          title: "Minimum Valid Speed = 4",
          decision: "Range [4..5]: mid=4 takes 1+2+2+3 = 8h <= 8h! Save ans = 4, high = 3 ends loop.",
          variables: { low: 4, high: 5, mid: 4, hours: 8, ans: 4 },
          activeIndices: [3, 4],
          eliminatedIndices: [0, 1, 2, 5, 6, 7, 8, 9, 10],
          foundIndices: [3],
          pointerLabels: { 3: "ANS=4" },
        },
      ],
      finalIndex: 4,
      inspections: 3,
      midSequence: [6, 3, 4],
      explanation:
        "Testing midpoint speeds in [1..11]: k=6 takes 6h (tighten high=5), k=3 takes 10h (raise low=4), k=4 takes 8h -> minimum valid speed is 4.",
      codeSolutions: {
        typescript: `function minEatingSpeed(piles: number[], h: number): number {
  let low = 1, high = Math.max(...piles), ans = high;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const hours = piles.reduce((acc, p) => acc + Math.ceil(p / mid), 0);
    if (hours <= h) { ans = mid; high = mid - 1; }
    else low = mid + 1;
  }
  return ans;
}`,
        python: `import math
def min_eating_speed(piles: list[int], h: int) -> int:
    low, high, ans = 1, max(piles), max(piles)
    while low <= high:
        mid = (low + high) // 2
        if sum(math.ceil(p / mid) for p in piles) <= h:
            ans, high = mid, mid - 1
        else:
            low = mid + 1
    return ans`,
        cpp: `int minEatingSpeed(const vector<int>& piles, int h) {
    int low = 1, high = *max_element(piles.begin(), piles.end()), ans = high;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        long long hours = 0;
        for (int p : piles) hours += (p + mid - 1) / mid;
        if (hours <= h) { ans = mid; high = mid - 1; }
        else low = mid + 1;
    }
    return ans;
}`,
      },
    },
  },
  "tp-two-sum-sorted": {
    requiredTokens: [
      { pattern: /\b(0|left)\b.*\b(4|right)\b/i, label: "initial pointers left=0, right=4" },
      { pattern: /\b(17|13|16)\b/, label: "intermediate sum checks" },
      { pattern: /(\b1\b.*\b3\b|\b5\b.*\b11\b)/, label: "indices [1, 3] (values 5 and 11)" },
    ],
    misconceptionPatterns: [
      {
        pattern: /\b(nested|brute|map|hash)\b/i,
        label: "Using O(n^2) pairs or extra HashMap memory",
        hint: "A sorted array does not need a HashMap! Why can opposite pointers left=0 and right=4 find the pair in O(1) space?",
      },
    ],
    hint1:
      "Start with left = 0 (value 2) and right = 4 (value 15). Compare 2 + 15 = 17 against 16—which pointer should move and why?",
    hint2:
      "When 2 + 15 = 17 > 16, moving right inward gives right = 3 (value 11): 2 + 11 = 13 < 16. Show the next step to reach 16.",
    nextStep: "Extend sorted Two Pointers to 3Sum by fixing one element and squeezing two pointers.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 4, mid: 0, value: 17, decision: "2 + 15 = 17 > 16 -> decrement right = 3" },
        { iteration: 2, low: 0, high: 3, mid: 0, value: 13, decision: "2 + 11 = 13 < 16 -> increment left = 1" },
        { iteration: 3, low: 1, high: 3, mid: 1, value: 16, decision: "5 + 11 = 16 == 16 -> Found pair [1, 3]" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 6,
          title: "Step 1 · Sum Too Large (17 > 16)",
          decision: "left=0 (2) + right=4 (15) = 17 > 16. Moving right leftward guarantees a smaller sum: right = 3.",
          variables: { left: 0, right: 4, sum: 17, target: 16 },
          activeIndices: [0, 1, 2, 3, 4],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "L", 4: "R" },
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Step 2 · Sum Too Small (13 < 16)",
          decision: "left=0 (2) + right=3 (11) = 13 < 16. Moving left rightward raises the sum: left = 1.",
          variables: { left: 0, right: 3, sum: 13, target: 16 },
          activeIndices: [0, 1, 2, 3],
          eliminatedIndices: [4],
          foundIndices: [],
          pointerLabels: { 0: "L", 3: "R" },
        },
        {
          iteration: 3,
          pseudocodeLine: 4,
          title: "Step 3 · Exact Pair Match [1, 3]",
          decision: "left=1 (5) + right=3 (11) = 16 == target! Return indices [1, 3].",
          variables: { left: 1, right: 3, sum: 16, target: 16 },
          activeIndices: [1, 3],
          eliminatedIndices: [0, 2, 4],
          foundIndices: [1, 3],
          pointerLabels: { 1: "L*", 3: "R*" },
        },
      ],
      finalIndex: 1,
      inspections: 3,
      midSequence: [0, 3, 1],
      explanation: "Converging Two Pointers checks 2+15=17 (R=3), 2+11=13 (L=1), and matches 5+11=16 at indices [1, 3] in O(n) time and O(1) space.",
      codeSolutions: {
        typescript: `function twoSumSorted(nums: number[], target: number): [number, number] {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1];
}`,
        python: `def two_sum_sorted(nums: list[int], target: int) -> list[int]:
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target: return [left, right]
        if s < target: left += 1
        else: right -= 1
    return [-1, -1]`,
        cpp: `vector<int> twoSumSorted(const vector<int>& nums, int target) {
    int left = 0, right = (int)nums.size() - 1;
    while (left < right) {
        int s = nums[left] + nums[right];
        if (s == target) return {left, right};
        if (s < target) left++;
        else right--;
    }
    return {-1, -1};
}`,
      },
    },
  },
  "tp-container-water": {
    requiredTokens: [
      { pattern: /\b(0|left)\b.*\b(8|right)\b/i, label: "outer boundaries 0 and 8" },
      { pattern: /(shorter|min|bottleneck)/i, label: "moving shorter wall rationale" },
      { pattern: /\b49\b/, label: "maximum area 49" },
    ],
    misconceptionPatterns: [],
    hint1:
      "At L=0 (height 1) and R=8 (height 7), area is min(1,7) * 8 = 8. Could moving R inward ever improve height while L stays at height 1?",
    hint2:
      "Moving the shorter bar inward from L=0 gives L=1 (height 8) and R=8 (height 7): compute min(8, 7) * (8 - 1) and trace why keeping R=8 preserves max area.",
    nextStep: "Practice Trapping Rain Water to compare boundary two pointers with prefix/suffix heights.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 8, mid: 0, value: 8, decision: "min(1, 7) * 8 = 8 -> advance shorter left = 1" },
        { iteration: 2, low: 1, high: 8, mid: 8, value: 49, decision: "min(8, 7) * 7 = 49 -> new best! Advance shorter right" },
        { iteration: 3, low: 1, high: 6, mid: 6, value: 40, decision: "min(8, 8) * 5 = 40; best remains 49" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 5,
          title: "L=0 (h=1), R=8 (h=7) -> Area 8",
          decision: "Bottleneck is h[0]=1; any move from R shrinks width without raising min height -> step L to 1.",
          variables: { L: 0, R: 8, area: 8, best: 8 },
          activeIndices: [0, 8],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "L(1)", 8: "R(7)" },
        },
        {
          iteration: 2,
          pseudocodeLine: 4,
          title: "Peak Container Area = 49",
          decision: "L=1 (h=8), R=8 (h=7) -> min(8, 7) * (8 - 1) = 49! Record best=49 and advance shorter wall R=7.",
          variables: { L: 1, R: 8, area: 49, best: 49 },
          activeIndices: [1, 8],
          eliminatedIndices: [0],
          foundIndices: [1, 8],
          pointerLabels: { 1: "L(8)", 8: "R(7)" },
        },
      ],
      finalIndex: 1,
      inspections: 8,
      midSequence: [0, 1],
      explanation: "Advancing the shorter wall skips impossible rectangles and finds max area 7 * 7 = 49 between indices 1 (height 8) and 8 (height 7).",
      codeSolutions: {
        typescript: `function maxArea(h: number[]): number {
  let l = 0, r = h.length - 1, best = 0;
  while (l < r) {
    best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
    if (h[l] < h[r]) l++; else r--;
  }
  return best;
}`,
        python: `def max_area(h: list[int]) -> int:
    l, r, best = 0, len(h) - 1, 0
    while l < r:
        best = max(best, min(h[l], h[r]) * (r - l))
        if h[l] < h[r]: l += 1
        else: r -= 1
    return best`,
        cpp: `int maxArea(const vector<int>& h) {
    int l = 0, r = (int)h.size() - 1, best = 0;
    while (l < r) {
        best = max(best, min(h[l], h[r]) * (r - l));
        if (h[l] < h[r]) l++; else r--;
    }
    return best;
}`,
      },
    },
  },
  "sw-unique-substring": {
    requiredTokens: [
      { pattern: /(left|window|right)/i, label: "sliding window pointers" },
      { pattern: /(duplicate|repeat|seen|map|set)/i, label: "duplicate handling" },
      { pattern: /\b3\b/, label: "max length 3" },
    ],
    misconceptionPatterns: [],
    hint1:
      "After scanning 'a', 'b', 'c' (window length 3), right reaches index 3 ('a'). Where should left jump so the window stays duplicate-free?",
    hint2:
      "Track lastSeen['a'] = 0 so left moves directly to 0 + 1 = 1 (window 'bca', length 3). Note why left never moves backward.",
    nextStep: "Practice Minimum Window Substring to handle target character frequency counts.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 2, mid: 2, value: 3, decision: "right 0..2 adds a,b,c -> window [0..2], best = 3" },
        { iteration: 2, low: 1, high: 3, mid: 3, value: 3, decision: "right=3 sees 'a' (last=0) -> left jumps to 1 ('bca'), len=3" },
        { iteration: 3, low: 2, high: 4, mid: 4, value: 3, decision: "right=4..7 keeps jumping left past duplicates, best stays 3" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 6,
          title: "Unique Prefix 'abc' -> Length 3",
          decision: "Window [0..2] contains 'a', 'b', 'c' with zero repeats. Update best = 3.",
          variables: { left: 0, right: 2, window: "abc", best: 3 },
          activeIndices: [0, 1, 2],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "L", 2: "R" },
        },
        {
          iteration: 2,
          pseudocodeLine: 4,
          title: "Duplicate 'a' at Index 3 -> Jump left = 1",
          decision: "lastSeen['a']=0 >= left=0, so left jumps directly to 1. Active window 'bca' keeps length 3.",
          variables: { left: 1, right: 3, window: "bca", best: 3 },
          activeIndices: [1, 2, 3],
          eliminatedIndices: [0],
          foundIndices: [1, 2, 3],
          pointerLabels: { 1: "L", 3: "R" },
        },
      ],
      finalIndex: 3,
      inspections: 8,
      midSequence: [2, 3],
      explanation: "Sliding window with last-seen map keeps window [left..right] duplicate-free in O(n) time, peaking at length 3 ('abc').",
      codeSolutions: {
        typescript: `function lengthOfLongestSubstring(s: string): number {
  const seen = new Map<string, number>();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const prev = seen.get(s[right]);
    if (prev !== undefined && prev >= left) left = prev + 1;
    seen.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
        python: `def length_of_longest_substring(s: str) -> int:
    seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in seen and seen[ch] >= left:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
    return best`,
        cpp: `int lengthOfLongestSubstring(const string& s) {
    vector<int> seen(256, -1);
    int left = 0, best = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        if (seen[s[r]] >= left) left = seen[s[r]] + 1;
        seen[s[r]] = r;
        best = max(best, r - left + 1);
    }
    return best;
}`,
      },
    },
  },
  "dp-kadane": {
    requiredTokens: [
      { pattern: /(curr|max|reset|negative)/i, label: "extend-vs-restart recurrence" },
      { pattern: /\b6\b/, label: "maximum sum 6" },
    ],
    misconceptionPatterns: [],
    hint1:
      "At index 3 (value 4), the previous running sum over [-2, 1, -3] became -2. Should index 3 keep -2 or restart fresh at 4?",
    hint2:
      "Trace curr from index 3..6: 4 -> 3 -> 5 -> 6, setting best = 6. Check what happens to curr vs best afterward at index 7 (-5).",
    nextStep: "Try Maximum Product Subarray to see why negative multiplication needs both min and max state.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 2, mid: 2, value: -2, decision: "Indices 0..2 yield curr = -2, best = 1" },
        { iteration: 2, low: 3, high: 6, mid: 6, value: 6, decision: "Index 3 restarts at 4 (since 4 > -2+4), extends [4,-1,2,1] -> best = 6" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 3,
          title: "Negative Prefix Discarded at Index 3",
          decision: "curr before index 3 was -2 (< 0), so max(4, -2 + 4) = 4 starts a clean subarray at index 3.",
          variables: { index: 3, curr: 4, best: 4 },
          activeIndices: [3],
          eliminatedIndices: [0, 1, 2],
          foundIndices: [],
          pointerLabels: { 3: "restart" },
        },
        {
          iteration: 2,
          pseudocodeLine: 4,
          title: "Optimal Subarray [4, -1, 2, 1] -> Sum 6",
          decision: "Extending 4 + (-1) + 2 + 1 reaches curr = 6 -> global best = 6. Later -5 drops curr to 1 while best stays 6.",
          variables: { start: 3, end: 6, curr: 6, best: 6 },
          activeIndices: [3, 4, 5, 6],
          eliminatedIndices: [0, 1, 2, 7, 8],
          foundIndices: [3, 4, 5, 6],
          pointerLabels: { 3: "start", 6: "peak=6" },
        },
      ],
      finalIndex: 6,
      inspections: 9,
      midSequence: [3, 6],
      explanation: "Kadane drops negative running sums via curr = max(nums[i], curr + nums[i]), capturing [4, -1, 2, 1] with max sum 6.",
      codeSolutions: {
        typescript: `function maxSubArray(nums: number[]): number {
  let curr = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    curr = Math.max(nums[i], curr + nums[i]);
    best = Math.max(best, curr);
  }
  return best;
}`,
        python: `def max_sub_array(nums: list[int]) -> int:
    curr = best = nums[0]
    for x in nums[1:]:
        curr = max(x, curr + x)
        best = max(best, curr)
    return best`,
        cpp: `int maxSubArray(const vector<int>& nums) {
    int curr = nums[0], best = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        curr = max(nums[i], curr + nums[i]);
        best = max(best, curr);
    }
    return best;
}`,
      },
    },
  },
  "st-valid-parens": {
    requiredTokens: [
      { pattern: /(push|stack)/i, label: "stack LIFO push" },
      { pattern: /(pop|match)/i, label: "LIFO pop verification" },
      { pattern: /(empty|true)/i, label: "final empty check" },
    ],
    misconceptionPatterns: [],
    hint1: "Why isn't simply counting each bracket type enough (think about '([)]')?",
    hint2: "Trace pushing '{', '[', '(' onto the stack, then show each closing character popping only the top element until empty.",
    nextStep: "Practice Min Stack to support getMin() in O(1) alongside push/pop.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 2, mid: 2, value: 3, decision: "Push '{', '[', '(' -> stack ['{','[','(']" },
        { iteration: 2, low: 3, high: 5, mid: 5, value: 0, decision: "')' pops '(', ']' pops '[', '}' pops '{' -> empty -> true" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 3,
          title: "Push Unclosed Openers",
          decision: "Indices 0..2 push '{', '[', '(' onto the LIFO stack cleanly.",
          variables: { index: 2, stackSize: 3 },
          activeIndices: [0, 1, 2],
          eliminatedIndices: [],
          foundIndices: [],
          auxiliaryStructure: { label: "LIFO Stack", items: ["{", "[", "("] },
        },
        {
          iteration: 2,
          pseudocodeLine: 7,
          title: "Pop Innermost Pairs -> Empty Valid",
          decision: "')' matches '(' top, ']' matches '[', '}' matches '{'. Empty stack confirms valid nesting.",
          variables: { index: 5, valid: "true" },
          activeIndices: [3, 4, 5],
          eliminatedIndices: [0, 1, 2],
          foundIndices: [0, 1, 2, 3, 4, 5],
          auxiliaryStructure: { label: "LIFO Stack", items: [] },
        },
      ],
      finalIndex: 5,
      inspections: 6,
      midSequence: [2, 5],
      explanation: "LIFO stack enforces strict innermost-first bracket closure and returns true only when stack.length === 0.",
      codeSolutions: {
        typescript: `function isValidParens(s: string): boolean {
  const match: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of s) {
    if (!(ch in match)) stack.push(ch);
    else if (stack.pop() !== match[ch]) return false;
  }
  return stack.length === 0;
}`,
        python: `def is_valid(s: str) -> bool:
    match = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch not in match: stack.append(ch)
        elif not stack or stack.pop() != match[ch]: return False
    return not stack`,
        cpp: `bool isValid(const string& s) {
    vector<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push_back(c);
        else {
            if (st.empty()) return false;
            char t = st.back(); st.pop_back();
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) return false;
        }
    }
    return st.empty();
}`,
      },
    },
  },
  "st-daily-temps": {
    requiredTokens: [
      { pattern: /(stack|monotonic|decreasing)/i, label: "decreasing monotonic stack" },
      { pattern: /(index|indices|i -)/i, label: "index difference calculation" },
      { pattern: /(72|76|4)/, label: "resolving stacked days on warmer temperature" },
    ],
    misconceptionPatterns: [],
    hint1: "If day 0 is 73 and day 1 is 74 (> 73), day 1 immediately gives day 0 its answer (1 - 0 = 1). What happens on cooler days like 75 -> 71 -> 69?",
    hint2: "Store unresolved indices [2(75), 3(71), 4(69)] on a decreasing stack. When day 5 (72) arrives, pop 4 and 3 before pushing 5.",
    nextStep: "Apply Monotonic Stack to Next Greater Element or Largest Rectangle in Histogram.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 4, mid: 2, value: 75, decision: "74 pops 73 (wait 1); 75 stays with 71, 69 stacked -> [2, 3, 4]" },
        { iteration: 2, low: 5, high: 7, mid: 6, value: 76, decision: "72 pops 69 (wait 1) & 71 (wait 2); 76 pops 72 & 75 (wait 4)" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 6,
          title: "Cooler Days Stack Up [75, 71, 69]",
          decision: "Days 2 (75), 3 (71), 4 (69) form a decreasing unresolved stack of indices [2, 3, 4].",
          variables: { day: 4, temp: 69 },
          activeIndices: [2, 3, 4],
          eliminatedIndices: [0, 1],
          foundIndices: [],
          auxiliaryStructure: { label: "Stack Indices", items: ["2(75)", "3(71)", "4(69)"] },
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Day 5 (72) & Day 6 (76) Resolve Stack",
          decision: "72 resolves day 4 (5-4=1) and day 3 (5-3=2). Then 76 resolves day 5 (1) and day 2 (6-2=4) -> [1,1,4,2,1,1,0,0].",
          variables: { day: 6, temp: 76, result: "[1,1,4,2,1,1,0,0]" },
          activeIndices: [5, 6],
          eliminatedIndices: [],
          foundIndices: [0, 1, 2, 3, 4, 5, 6, 7],
          auxiliaryStructure: { label: "Result Wait Days", items: [1, 1, 4, 2, 1, 1, 0, 0] },
        },
      ],
      finalIndex: 6,
      inspections: 8,
      midSequence: [4, 6],
      explanation: "A decreasing monotonic stack resolves cooler prior days in O(1) amortized per index -> [1, 1, 4, 2, 1, 1, 0, 0].",
      codeSolutions: {
        typescript: `function dailyTemperatures(T: number[]): number[] {
  const ans = new Array(T.length).fill(0);
  const stack: number[] = [];
  for (let i = 0; i < T.length; i++) {
    while (stack.length && T[i] > T[stack[stack.length - 1]]) {
      const prev = stack.pop()!;
      ans[prev] = i - prev;
    }
    stack.push(i);
  }
  return ans;
}`,
        python: `def daily_temperatures(T: list[int]) -> list[int]:
    ans, stack = [0] * len(T), []
    for i, t in enumerate(T):
        while stack and t > T[stack[-1]]:
            prev = stack.pop()
            ans[prev] = i - prev
        stack.append(i)
    return ans`,
        cpp: `vector<int> dailyTemperatures(const vector<int>& T) {
    vector<int> ans(T.size(), 0), st;
    for (int i = 0; i < (int)T.size(); i++) {
        while (!st.empty() && T[i] > T[st.back()]) {
            int p = st.back(); st.pop_back();
            ans[p] = i - p;
        }
        st.push_back(i);
    }
    return ans;
}`,
      },
    },
  },
  "ll-reverse": {
    requiredTokens: [
      { pattern: /(prev|null)/i, label: "prev = null initialization" },
      { pattern: /(next|save|temp)/i, label: "saving curr.next before rewiring" },
      { pattern: /\b5\b/, label: "returning prev = 5" },
    ],
    misconceptionPatterns: [],
    hint1: "If you execute curr.next = prev immediately without saving another variable first, what happens to nodes 2 -> 3 -> 4 -> 5?",
    hint2: "At each step: nxt = curr.next; curr.next = prev; prev = curr; curr = nxt. Walk through nodes 1 -> 5 to show prev ends at 5.",
    nextStep: "Practice Reverse Linked List II (reversing only nodes m..n) with a dummy head.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 4, mid: 0, value: 1, decision: "prev=null, curr=1: save next=2, point 1->null, advance prev=1, curr=2" },
        { iteration: 2, low: 1, high: 4, mid: 4, value: 5, decision: "Flip each node in turn until curr=null; return prev=5 (5->4->3->2->1)" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 4,
          title: "Step 1 · Save Next & Reverse Head (1)",
          decision: "Store next=2, set 1.next = null, shift prev=1 and curr=2.",
          variables: { prev: "null->1", curr: 2, next: 2 },
          activeIndices: [0, 1],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 0: "prev", 1: "curr" },
        },
        {
          iteration: 2,
          pseudocodeLine: 6,
          title: "Reversed Chain Complete · Head = 5",
          decision: "After reversing node 5 -> 4 -> 3 -> 2 -> 1 -> null, curr reaches null and prev is returned as new head 5.",
          variables: { prev: 5, curr: "null" },
          activeIndices: [0, 1, 2, 3, 4],
          eliminatedIndices: [],
          foundIndices: [4],
          pointerLabels: { 4: "newHead(prev)" },
        },
      ],
      finalIndex: 4,
      inspections: 5,
      midSequence: [0, 4],
      explanation: "Saving curr.next before flipping curr.next = prev reverses all links cleanly in O(n) time and O(1) extra memory.",
      codeSolutions: {
        typescript: `function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null, curr = head;
  while (curr !== null) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`,
        python: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev, curr = curr, nxt
    return prev`,
        cpp: `ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *curr = head;
    while (curr) {
        ListNode* nxt = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
      },
    },
  },
  "ll-cycle": {
    requiredTokens: [
      { pattern: /(slow|fast)/i, label: "slow (+1) and fast (+2) pointers" },
      { pattern: /(meet|collide|equal|same|-4)/i, label: "meeting inside cycle" },
    ],
    misconceptionPatterns: [],
    hint1: "Start both slow and fast at index 0 (value 3). On step 1, slow moves to index 1 (2) and fast moves to index 2 (0). Keep stepping!",
    hint2: "Step 2: slow=index 2 (0), fast=index 1 (2). Step 3: slow=index 3 (-4), fast=index 3 (-4) -> slow === fast!",
    nextStep: "Try Linked List Cycle II to find the exact cycle entry node by resetting one pointer to head.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 3, mid: 1, value: 2, decision: "Step 1: slow->idx 1 (2), fast->idx 2 (0)" },
        { iteration: 2, low: 1, high: 3, mid: 2, value: 0, decision: "Step 2: slow->idx 2 (0), fast->idx 1 (2)" },
        { iteration: 3, low: 3, high: 3, mid: 3, value: -4, decision: "Step 3: slow==fast at idx 3 (-4) -> Cycle detected!" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 4,
          title: "Step 1 · Slow=2, Fast=0",
          decision: "slow steps +1 to node 2 (index 1); fast steps +2 to node 0 (index 2).",
          variables: { slow: "idx 1 (2)", fast: "idx 2 (0)" },
          activeIndices: [1, 2],
          eliminatedIndices: [],
          foundIndices: [],
          pointerLabels: { 1: "slow", 2: "fast" },
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Step 3 · Collision at Index 3 (-4)",
          decision: "Relative speed is 1 node/step inside the cycle, so slow and fast meet cleanly at node -4 -> return true.",
          variables: { slow: "idx 3 (-4)", fast: "idx 3 (-4)", cycle: "true" },
          activeIndices: [1, 2, 3],
          eliminatedIndices: [0],
          foundIndices: [3],
          pointerLabels: { 3: "MEET!" },
        },
      ],
      finalIndex: 3,
      inspections: 3,
      midSequence: [1, 3],
      explanation: "Floyd's slow (+1) and fast (+2) pointers meet at node -4 (index 3) inside the cycle in O(n) time and O(1) space.",
      codeSolutions: {
        typescript: `function hasCycle(head: ListNode | null): boolean {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}`,
        python: `def has_cycle(head) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False`,
        cpp: `bool hasCycle(ListNode *head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}`,
      },
    },
  },
  "tr-level-order": {
    requiredTokens: [
      { pattern: /(queue|fifo)/i, label: "FIFO queue usage" },
      { pattern: /(size|length|level)/i, label: "levelSize snapshot loop" },
      { pattern: /(9.*20|15.*7)/, label: "levels [[3],[9,20],[15,7]]" },
    ],
    misconceptionPatterns: [],
    hint1: "If you simply loop `while (queue.length > 0)` popping one node at a time, how do you know where Level 1 stops and Level 2 begins?",
    hint2: "Capture `size = queue.length` at the top of each iteration (`1`, then `2`, then `2`) so each inner loop pops exactly one full level.",
    nextStep: "Practice Binary Tree Zigzag Level Order Traversal using level index parity.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 0, mid: 0, value: 3, decision: "Level 0 size=1: pop 3, enqueue 9, 20" },
        { iteration: 2, low: 1, high: 2, mid: 1, value: 9, decision: "Level 1 size=2: pop 9, 20; enqueue 15, 7 -> final Level 2 [15, 7]" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 3,
          title: "Level 0 · Root [3]",
          decision: "Queue=[3], snapshot size=1 -> pop 3, output [3], enqueue children [9, 20].",
          variables: { level: 0, levelSize: 1, out: "[[3]]" },
          activeIndices: [0],
          eliminatedIndices: [],
          foundIndices: [0],
          auxiliaryStructure: { label: "BFS Queue", items: [9, 20] },
        },
        {
          iteration: 2,
          pseudocodeLine: 6,
          title: "Level 1 [9, 20] -> Level 2 [15, 7]",
          decision: "Snapshot size=2 pops [9, 20] and queues [15, 7]. Next size=2 outputs [15, 7] -> [[3],[9,20],[15,7]].",
          variables: { level: 2, out: "[[3],[9,20],[15,7]]" },
          activeIndices: [1, 2, 3, 4],
          eliminatedIndices: [],
          foundIndices: [0, 1, 2, 3, 4],
          auxiliaryStructure: { label: "Collected Levels", items: ["[3]", "[9,20]", "[15,7]"] },
        },
      ],
      finalIndex: 4,
      inspections: 5,
      midSequence: [0, 2, 4],
      explanation: "Capturing levelSize before each queue drain isolates depths cleanly -> [[3], [9, 20], [15, 7]].",
      codeSolutions: {
        typescript: `function levelOrder(root: TreeNode | null): number[][] {
  if (!root) return [];
  const queue: TreeNode[] = [root], res: number[][] = [];
  while (queue.length) {
    const size = queue.length, level: number[] = [];
    for (let i = 0; i < size; i++) {
      const node = queue.shift()!;
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    res.push(level);
  }
  return res;
}`,
        python: `from collections import deque
def level_order(root) -> list[list[int]]:
    if not root: return []
    q, res = deque([root]), []
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        res.append(level)
    return res`,
        cpp: `vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> res;
    if (!root) return res;
    queue<TreeNode*> q; q.push(root);
    while (!q.empty()) {
        int sz = q.size();
        vector<int> lvl;
        while (sz--) {
            TreeNode* n = q.front(); q.pop();
            lvl.push_back(n->val);
            if (n->left) q.push(n->left);
            if (n->right) q.push(n->right);
        }
        res.push_back(lvl);
    }
    return res;
}`,
      },
    },
  },
  "tr-validate-bst": {
    requiredTokens: [
      { pattern: /(min|low|bound|range|high|max|inf)/i, label: "ancestor (min, max) bounds" },
      { pattern: /(ancestor|subtree|every|all)/i, label: "why direct-child check alone fails" },
    ],
    misconceptionPatterns: [],
    hint1: "Suppose node 5 has right child 7, and 7 has left child 3: 3 < 7 passes a local check, yet violates node 5! How does DFS catch that?",
    hint2: "Pass (low, high) bounds recursively: root uses (-INF, +INF), going left tightens high = node.val, going right tightens low = node.val.",
    nextStep: "Practice Lowest Common Ancestor in a BST using monotonic ordering splits.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 4, mid: 0, value: 5, decision: "Root 5 checks (-INF, +INF); left child 1 checks (-INF, 5)" },
        { iteration: 2, low: 2, high: 4, mid: 2, value: 7, decision: "Right child 7 checks (5, +INF); 6 checks (5, 7) and 8 checks (7, +INF) -> true" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 4,
          title: "Root 5 & Left Subtree (-INF, 5)",
          decision: "Node 5 in (-INF, +INF) is valid; child 1 satisfies (-INF < 1 < 5).",
          variables: { node: 5, bounds: "(-INF, +INF)" },
          activeIndices: [0, 1],
          eliminatedIndices: [],
          foundIndices: [0, 1],
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Right Subtree Bounds (5, +INF)",
          decision: "Node 7 checks (5, +INF); its left child 6 strictly satisfies (5 < 6 < 7) and 8 satisfies (7 < 8 < +INF) -> valid BST.",
          variables: { node6Bounds: "(5, 7)", valid: "true" },
          activeIndices: [2, 3, 4],
          eliminatedIndices: [],
          foundIndices: [0, 1, 2, 3, 4],
        },
      ],
      finalIndex: 4,
      inspections: 5,
      midSequence: [0, 2, 3],
      explanation: "Passing (low, high) ancestor constraints verifies every subtree value respects all ancestor inequalities -> Valid BST = true.",
      codeSolutions: {
        typescript: `function isValidBST(node: TreeNode | null, low = -Infinity, high = Infinity): boolean {
  if (!node) return true;
  if (node.val <= low || node.val >= high) return false;
  return isValidBST(node.left, low, node.val) && isValidBST(node.right, node.val, high);
}`,
        python: `def is_valid_bst(node, low=float("-inf"), high=float("inf")) -> bool:
    if not node: return True
    if not (low < node.val < high): return False
    return is_valid_bst(node.left, low, node.val) and is_valid_bst(node.right, node.val, high)`,
        cpp: `bool isValidBST(TreeNode* n, long low = LONG_MIN, long high = LONG_MAX) {
    if (!n) return true;
    if (n->val <= low || n->val >= high) return false;
    return isValidBST(n->left, low, n->val) && isValidBST(n->right, n->val, high);
}`,
      },
    },
  },
  "hp-kth-largest": {
    requiredTokens: [
      { pattern: /(min.?heap|heap|priority)/i, label: "min-heap of size k" },
      { pattern: /(pop|evict|remove|size\s*>\s*k|>\s*2)/i, label: "evicting smallest root when size > k" },
      { pattern: /\b5\b/, label: "final root 5" },
    ],
    misconceptionPatterns: [],
    hint1: "Why use a MIN-heap instead of a MAX-heap when finding the Kth LARGEST element in a stream?",
    hint2: "Keep heap size capped at k=2. Streaming [3,2,1,5,6,4] pops 1, 2, 3, 4 leaving [5, 6]—making root 5 the 2nd largest.",
    nextStep: "Practice Merge K Sorted Lists using a size-K min-heap of list heads.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 2, mid: 1, value: 3, decision: "Push 3, 2; push 1 -> size 3 > 2, pop min 1 -> [2, 3]" },
        { iteration: 2, low: 3, high: 5, mid: 4, value: 5, decision: "Push 5,6 (pop 2,3) -> [5,6]; push 4 (pop 4) -> root 5!" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 4,
          title: "Cap Min-Heap at k = 2",
          decision: "After processing 3, 2, 1, size reaches 3 > k=2 so minimum 1 is evicted, keeping [2, 3].",
          variables: { k: 2, popped: 1 },
          activeIndices: [0, 1, 2],
          eliminatedIndices: [],
          foundIndices: [],
          auxiliaryStructure: { label: "Min-Heap (k=2)", items: [2, 3] },
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Final Min-Heap [5, 6] -> Root = 5",
          decision: "5 and 6 evict 2 and 3; 4 is immediately evicted against root 5. Return root 5!",
          variables: { kthLargest: 5 },
          activeIndices: [3, 4, 5],
          eliminatedIndices: [0, 1, 2],
          foundIndices: [3],
          auxiliaryStructure: { label: "Min-Heap (k=2)", items: [5, 6] },
        },
      ],
      finalIndex: 3,
      inspections: 6,
      midSequence: [2, 5],
      explanation: "Evicting the smallest element whenever min-heap size exceeds k leaves only the top k largest values; the root 5 is 2nd largest.",
      codeSolutions: {
        typescript: `function findKthLargest(nums: number[], k: number): number {
  const heap: number[] = [];
  const swap = (i: number, j: number) => { [heap[i], heap[j]] = [heap[j], heap[i]]; };
  const push = (val: number) => {
    heap.push(val);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= heap[i]) break;
      swap(p, i);
      i = p;
    }
  };
  const pop = () => {
    heap[0] = heap[heap.length - 1];
    heap.pop();
    let i = 0;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < heap.length && heap[l] < heap[smallest]) smallest = l;
      if (r < heap.length && heap[r] < heap[smallest]) smallest = r;
      if (smallest === i) break;
      swap(i, smallest);
      i = smallest;
    }
  };
  for (const x of nums) {
    push(x);
    if (heap.length > k) pop();
  }
  return heap[0];
}`,
        python: `import heapq
def find_kth_largest(nums: list[int], k: int) -> int:
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]`,
        cpp: `int findKthLargest(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> pq;
    for (int x : nums) {
        pq.push(x);
        if ((int)pq.size() > k) pq.pop();
    }
    return pq.top();
}`,
      },
    },
  },
  "dp-coin-change": {
    requiredTokens: [
      { pattern: /(dp\[0\]\s*=\s*0|base\s*case)/i, label: "base case dp[0] = 0" },
      { pattern: /(dp\[|recurrence|min|subproblem)/i, label: "DP transition recurrence" },
      { pattern: /\b2\b/, label: "minimum 2 coins (5 + 1)" },
    ],
    misconceptionPatterns: [],
    hint1: "Start with dp[0] = 0 and INF elsewhere. To build dp[a], compare 1 + dp[a - coin] for every coin <= a.",
    hint2: "Show dp[1]=1, dp[2]=1, dp[3]=2, dp[4]=2, dp[5]=1, and compute dp[6] = min(1+dp[5], 1+dp[4], 1+dp[1]) = 2.",
    nextStep: "Test greedy-breaking coins [1, 3, 4] for amount 6 to see why DP beats greedy.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 4, mid: 2, value: 1, decision: "dp[0]=0, dp[1]=1, dp[2]=1, dp[3]=2, dp[4]=2, dp[5]=1" },
        { iteration: 2, low: 5, high: 6, mid: 6, value: 2, decision: "dp[6] = min(1+dp[5]=2, 1+dp[4]=3, 1+dp[1]=2) = 2 coins" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 4,
          title: "Subproblems dp[0..5] Solved",
          decision: "dp = [0, 1, 1, 2, 2, 1, INF]. Base case dp[0]=0 enables building amounts bottom-up.",
          variables: { amount: 5, "dp[5]": 1 },
          activeIndices: [0, 1, 2, 3, 4, 5],
          eliminatedIndices: [],
          foundIndices: [],
          auxiliaryStructure: { label: "DP[0..6]", items: [0, 1, 1, 2, 2, 1, "INF"] },
        },
        {
          iteration: 2,
          pseudocodeLine: 5,
          title: "Optimal dp[6] = 2 Coins (5 + 1)",
          decision: "Trying coins [1, 2, 5] at amount 6 gives min(1+dp[5], 1+dp[4], 1+dp[1]) = 2!",
          variables: { amount: 6, "dp[6]": 2 },
          activeIndices: [1, 4, 5, 6],
          eliminatedIndices: [],
          foundIndices: [6],
          auxiliaryStructure: { label: "DP[0..6]", items: [0, 1, 1, 2, 2, 1, 2] },
        },
      ],
      finalIndex: 6,
      inspections: 6,
      midSequence: [5, 6],
      explanation: "Bottom-up DP fills dp[0..6] = [0, 1, 1, 2, 2, 1, 2], giving optimal 2 coins (5 + 1) for amount 6.",
      codeSolutions: {
        typescript: `function coinChange(coins: number[], amount: number): number {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (a >= c) dp[a] = Math.min(dp[a], 1 + dp[a - c]);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
        python: `def coin_change(coins: list[int], amount: int) -> int:
    dp = [float("inf")] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if a >= c:
                dp[a] = min(dp[a], 1 + dp[a - c])
    return -1 if dp[amount] == float("inf") else dp[amount]`,
        cpp: `int coinChange(const vector<int>& coins, int amount) {
    vector<int> dp(amount + 1, amount + 1);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++) {
        for (int c : coins) if (a >= c) dp[a] = min(dp[a], 1 + dp[a - c]);
    }
    return dp[amount] > amount ? -1 : dp[amount];
}`,
      },
    },
  },
  "gr-num-islands": {
    requiredTokens: [
      { pattern: /(visited|sink|mark|0)/i, label: "marking visited cells" },
      { pattern: /(bfs|dfs|queue|4|neighbor)/i, label: "4-directional flood fill" },
      { pattern: /\b3\b/, label: "count = 3 islands" },
    ],
    misconceptionPatterns: [],
    hint1: "When scanning row by row and hitting unvisited land '1' at (0,0), how do you ensure cells (0,1) and (1,0) aren't counted as separate islands?",
    hint2: "Launch 4-directional BFS/DFS from (0,0) marking connected land visited immediately upon discovery, then scan onward to find islands at (2,2) and (3,3).",
    nextStep: "Apply Flood Fill BFS to Max Area of Island by summing cells popped per BFS.",
    solution: {
      steps: [
        { iteration: 1, low: 0, high: 15, mid: 0, value: 1, decision: "Seed (0,0) -> flood-fill {(0,0),(0,1),(1,0)} -> islands = 1" },
        { iteration: 2, low: 10, high: 15, mid: 10, value: 3, decision: "Seeds (2,2) and (3,3) each trigger flood-fill -> total 3 islands" },
      ],
      visualSteps: [
        {
          iteration: 1,
          pseudocodeLine: 5,
          title: "Island #1 Discovered at (0, 0)",
          decision: "Unvisited '1' at index 0 triggers BFS visiting connected cells 0, 1, 4. Islands = 1.",
          variables: { islands: 1, visitedSeed: "(0,0)" },
          activeIndices: [0, 1, 4],
          eliminatedIndices: [],
          foundIndices: [0, 1, 4],
          auxiliaryStructure: { label: "Component Cells", items: ["(0,0)", "(0,1)", "(1,0)"] },
        },
        {
          iteration: 2,
          pseudocodeLine: 6,
          title: "Total Connected Islands = 3",
          decision: "Outer scan hits unvisited seeds at (2,2) [idx 10] and (3,3) [idx 15], counting 3 islands total.",
          variables: { islands: 3 },
          activeIndices: [10, 15],
          eliminatedIndices: [],
          foundIndices: [0, 1, 4, 10, 15],
          auxiliaryStructure: { label: "Islands Found", items: ["Island 1", "Island 2", "Island 3"] },
        },
      ],
      finalIndex: 15,
      inspections: 16,
      midSequence: [0, 10, 15],
      explanation: "Scanning every cell and running 4-directional flood fill whenever unvisited '1' is hit discovers 3 distinct islands in O(R * C) time.",
      codeSolutions: {
        typescript: `function numIslands(grid: string[][]): number {
  let count = 0;
  const rows = grid.length, cols = grid[0].length;
  const flood = (r: number, c: number) => {
    const q: [number, number][] = [[r, c]];
    grid[r][c] = "0";
    while (q.length) {
      const [cr, cc] = q.shift()!;
      for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nr = cr + dr, nc = cc + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === "1") {
          grid[nr][nc] = "0";
          q.push([nr, nc]);
        }
      }
    }
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") { count++; flood(r, c); }
  return count;
}`,
        python: `from collections import deque
def num_islands(grid: list[list[str]]) -> int:
    rows, cols, count = len(grid), len(grid[0]), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                grid[r][c] = "0"
                q = deque([(r, c)])
                while q:
                    cr, cc = q.popleft()
                    for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
                        nr, nc = cr + dr, cc + dc
                        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "1":
                            grid[nr][nc] = "0"
                            q.append((nr, nc))
    return count`,
        cpp: `int numIslands(vector<vector<char>>& grid) {
    int R = grid.size(), C = grid[0].size(), cnt = 0;
    int dirs[4][2] = {{1,0},{-1,0},{0,1},{0,-1}};
    for (int r = 0; r < R; r++) {
        for (int c = 0; c < C; c++) {
            if (grid[r][c] == '1') {
                cnt++; grid[r][c] = '0';
                queue<pair<int,int>> q; q.push({r, c});
                while (!q.empty()) {
                    auto [cr, cc] = q.front(); q.pop();
                    for (auto& d : dirs) {
                        int nr = cr + d[0], nc = cc + d[1];
                        if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] == '1') {
                            grid[nr][nc] = '0'; q.push({nr, nc});
                        }
                    }
                }
            }
        }
    }
    return cnt;
}`,
      },
    },
  },
};

export function getProblemPedagogy(problemId?: string | null): ProblemPedagogyProfile {
  if (!problemId) return REGISTRY["bs-canonical"];
  return REGISTRY[problemId] ?? REGISTRY["bs-canonical"];
}
