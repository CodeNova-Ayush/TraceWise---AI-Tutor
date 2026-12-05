import { PRACTICE_ARRAY, PRACTICE_TARGET } from "@/lib/tutoring/concept-card.public";
import type { DsaPatternId, ProblemDifficulty, VisualizerMode } from "@/types/tutoring";

export interface ConceptReelFrame {
  frameTitle: string;
  caption: string;
  visualCue: string;
}

export interface DsaProblemSpec {
  id: string;
  order: number;
  title: string;
  pattern: DsaPatternId;
  difficulty: ProblemDifficulty;
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  prompt: string;
  inputDisplay: string;
  targetDisplay: string;
  requiredChecklist: string[];
  intuitionConcept: string;
  visualizerMode: VisualizerMode;
  initialElements: Array<string | number>;
  pseudocodeLines: string[];
  animatedConceptReel: ConceptReelFrame[];
}

export const DSA_PATTERN_LIST: DsaPatternId[] = [
  "Binary Search",
  "Two Pointers",
  "Sliding Window",
  "Stack & Monotonic Stack",
  "Linked List",
  "Trees & BFS/DFS",
  "Heap / Priority Queue",
  "Dynamic Programming",
  "Backtracking & Graphs",
];

export interface FlowchartStepNode {
  id: string;
  category: "root" | "condition" | "pattern";
  question: string;
  detail: string;
  pattern?: DsaPatternId;
  complexity?: string;
  templateSnippet?: string;
  nextIds: Array<{ label: string; targetId: string }>;
}

export const PATTERN_FLOWCHART_NODES: Record<string, FlowchartStepNode> = {
  start: {
    id: "start",
    category: "root",
    question: "What is the primary input structure?",
    detail:
      "Start by inspecting how the input is organized before writing any code. Input shape dictates which invariants you can exploit.",
    nextIds: [
      { label: "Sorted Array or Search Space", targetId: "sorted-branch" },
      { label: "Linear Array or String (Unsorted)", targetId: "linear-branch" },
      { label: "Linked Nodes / Hierarchy / Grid", targetId: "structural-branch" },
      { label: "Choices / Subproblems / Stream", targetId: "optimization-branch" },
    ],
  },
  "sorted-branch": {
    id: "sorted-branch",
    category: "condition",
    question: "What are you finding inside the sorted input?",
    detail:
      "Sorted order or monotonic feasibility lets you discard half the search space or coordinate converging pointers.",
    nextIds: [
      { label: "Single value, boundary, or monotonic capacity", targetId: "pattern-bs" },
      { label: "Pair or triplet satisfying a sum constraint", targetId: "pattern-tp" },
    ],
  },
  "linear-branch": {
    id: "linear-branch",
    category: "condition",
    question: "How do elements relate across the array or string?",
    detail:
      "Look at whether you are expanding a contiguous sub-range, comparing opposite ends, or tracking nearest greater elements.",
    nextIds: [
      { label: "Contiguous subarray or substring constraint", targetId: "pattern-sw" },
      { label: "Two opposite boundaries shrinking inward", targetId: "pattern-tp" },
      { label: "LIFO matching or next greater/smaller element", targetId: "pattern-stack" },
    ],
  },
  "structural-branch": {
    id: "structural-branch",
    category: "condition",
    question: "Which traversal invariant matches the structure?",
    detail:
      "Pointer manipulation runs in-place on lists; level-order breadth uses queues; trees/grids explore neighbors or depth bounds.",
    nextIds: [
      { label: "In-place pointer rewiring or cycle check", targetId: "pattern-ll" },
      { label: "Level-by-level tree order or BST depth bounds", targetId: "pattern-tree" },
      { label: "Connected grid regions, islands, or paths", targetId: "pattern-graph" },
    ],
  },
  "optimization-branch": {
    id: "optimization-branch",
    category: "condition",
    question: "Are you prioritizing top-K items or combining overlapping subproblems?",
    detail:
      "Distinguish dynamic ordering (Heap) from optimal substructure over overlapping states (Dynamic Programming).",
    nextIds: [
      { label: "Top-K smallest/largest or running stream rank", targetId: "pattern-heap" },
      { label: "Min/Max count or optimal sum over subproblems", targetId: "pattern-dp" },
    ],
  },
  "pattern-bs": {
    id: "pattern-bs",
    category: "pattern",
    pattern: "Binary Search",
    question: "Binary Search & Monotonic Search Space",
    detail:
      "Maintain inclusive boundaries [low, high], inspect mid = floor((low + high) / 2), and eliminate half the candidates per comparison.",
    complexity: "Time O(log n) · Space O(1)",
    templateSnippet:
      "while (low <= high) { mid = Math.floor((low + high) / 2); if (check(mid)) high = mid - 1; else low = mid + 1; }",
    nextIds: [],
  },
  "pattern-tp": {
    id: "pattern-tp",
    category: "pattern",
    pattern: "Two Pointers",
    question: "Converging Two Pointers",
    detail:
      "Place left = 0 and right = n - 1. Move whichever pointer strictly improves feasibility or cannot hold the optimal answer.",
    complexity: "Time O(n) · Space O(1)",
    templateSnippet:
      "while (left < right) { if (sum === target) return [left, right]; sum < target ? left++ : right--; }",
    nextIds: [],
  },
  "pattern-sw": {
    id: "pattern-sw",
    category: "pattern",
    pattern: "Sliding Window",
    question: "Dynamic Sliding Window",
    detail:
      "Expand right pointer to include elements; whenever the window invariant breaks, shrink left pointer until valid again.",
    complexity: "Time O(n) · Space O(k)",
    templateSnippet:
      "for (right = 0; right < n; right++) { add(s[right]); while (invalid()) remove(s[left++]); best = max(best, right - left + 1); }",
    nextIds: [],
  },
  "pattern-stack": {
    id: "pattern-stack",
    category: "pattern",
    pattern: "Stack & Monotonic Stack",
    question: "Monotonic / LIFO Stack",
    detail:
      "Store unresolved indices in monotonic order; when a new value resolves prior entries, pop and record answers in O(n) amortized.",
    complexity: "Time O(n) · Space O(n)",
    templateSnippet:
      "while (stack.length && nums[i] > nums[stack.at(-1)]) { const idx = stack.pop(); ans[idx] = i - idx; } stack.push(i);",
    nextIds: [],
  },
  "pattern-ll": {
    id: "pattern-ll",
    category: "pattern",
    pattern: "Linked List",
    question: "In-Place Pointer Rewiring & Floyd Slow/Fast",
    detail:
      "Track next before flipping curr.next = prev, or advance slow by 1 and fast by 2 to detect cycles in O(1) extra space.",
    complexity: "Time O(n) · Space O(1)",
    templateSnippet:
      "while (curr) { const nxt = curr.next; curr.next = prev; prev = curr; curr = nxt; }",
    nextIds: [],
  },
  "pattern-tree": {
    id: "pattern-tree",
    category: "pattern",
    pattern: "Trees & BFS/DFS",
    question: "Tree BFS Queue & Recursive DFS Bounds",
    detail:
      "Use a FIFO queue capturing level size for breadth-first layers, or pass (min, max) constraints downward in DFS.",
    complexity: "Time O(n) · Space O(w) / O(h)",
    templateSnippet:
      "for (let i = 0; i < levelSize; i++) { const node = queue.shift(); if (node.left) queue.push(node.left); if (node.right) queue.push(node.right); }",
    nextIds: [],
  },
  "pattern-heap": {
    id: "pattern-heap",
    category: "pattern",
    pattern: "Heap / Priority Queue",
    question: "Fixed-Size Min-Heap for Top-K",
    detail:
      "Maintain a min-heap of size k; whenever heap.size > k, evict the smallest root so the root always equals the kth largest.",
    complexity: "Time O(n log k) · Space O(k)",
    templateSnippet:
      "for (const x of nums) { minHeap.push(x); if (minHeap.size() > k) minHeap.pop(); } return minHeap.peek();",
    nextIds: [],
  },
  "pattern-dp": {
    id: "pattern-dp",
    category: "pattern",
    pattern: "Dynamic Programming",
    question: "State Recurrence & Bottom-Up DP",
    detail:
      "Define dp[state] clearly, establish base cases, and compute transitions strictly from already solved smaller subproblems.",
    complexity: "Time O(n · states) · Space O(n)",
    templateSnippet:
      "for (let a = 1; a <= amount; a++) for (const c of coins) if (a >= c) dp[a] = Math.min(dp[a], 1 + dp[a - c]);",
    nextIds: [],
  },
  "pattern-graph": {
    id: "pattern-graph",
    category: "pattern",
    pattern: "Backtracking & Graphs",
    question: "Grid Flood-Fill BFS / DFS",
    detail:
      "Iterate grid coordinates; on each unvisited land cell increment count and flood-fill 4-directional neighbors, marking visited in-place or in a set.",
    complexity: "Time O(R · C) · Space O(min(R, C))",
    templateSnippet:
      "while (queue.length) { const [r, c] = queue.shift(); for (const [dr, dc] of dirs) visitNeighbor(r + dr, c + dc); }",
    nextIds: [],
  },
};

export const DSA_PROBLEM_CATALOG: DsaProblemSpec[] = [
  {
    id: "bs-canonical",
    order: 1,
    title: "Binary Search on Sorted Array",
    pattern: "Binary Search",
    difficulty: "Easy",
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    summary:
      "Trace every midpoint check, boundary update, and comparison to locate 31 in a zero-based sorted array.",
    prompt:
      "Explain step by step how Binary Search locates the target element 31 in the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56].",
    inputDisplay: "[3, 8, 12, 17, 23, 31, 38, 42, 56]",
    targetDisplay: `Target = ${PRACTICE_TARGET}`,
    requiredChecklist: [
      "Initial values of low and high",
      "Every mid index and corresponding array[mid] element",
      "How low or high changes after each comparison",
      "Final index at which the target is found",
      "Number of middle elements inspected",
    ],
    intuitionConcept:
      "Sorted order allows eliminating half the active range in O(1) work per comparison instead of scanning element by element.",
    visualizerMode: "array_pointers",
    initialElements: [...PRACTICE_ARRAY],
    pseudocodeLines: [
      "1. low = 0, high = n - 1",
      "2. while low <= high:",
      "3.   mid = floor((low + high) / 2)",
      "4.   if array[mid] == target: return mid",
      "5.   if array[mid] < target: low = mid + 1",
      "6.   else: high = mid - 1",
      "7. return -1",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Bound Setup",
        caption: "Set inclusive boundaries low = 0 and high = n - 1 across the sorted array.",
        visualCue: "[low ... ... ... high]",
      },
      {
        frameTitle: "Frame 2 · Midpoint Halving",
        caption: "Compute mid = floor((low + high) / 2) to split remaining candidates evenly.",
        visualCue: "low ... [mid] ... high",
      },
      {
        frameTitle: "Frame 3 · Half Elimination",
        caption: "Discard the half that cannot contain target by jumping to mid + 1 or mid - 1.",
        visualCue: "discarded | [active half]",
      },
      {
        frameTitle: "Frame 4 · Exact Convergence",
        caption: "Stop immediately when array[mid] == target or when low > high.",
        visualCue: "array[mid] == target -> DONE",
      },
    ],
  },
  {
    id: "bs-rotated",
    order: 2,
    title: "Search in Rotated Sorted Array",
    pattern: "Binary Search",
    difficulty: "Medium",
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    summary:
      "Determine which half remains strictly sorted at each midpoint to locate 0 inside [4, 5, 6, 7, 0, 1, 2].",
    prompt:
      "Explain how modified Binary Search locates target 0 in the rotated sorted array [4, 5, 6, 7, 0, 1, 2] while preserving O(log n) time.",
    inputDisplay: "[4, 5, 6, 7, 0, 1, 2]",
    targetDisplay: "Target = 0",
    requiredChecklist: [
      "Initial bounds low = 0 and high = 6",
      "How to detect which half [low..mid] or [mid..high] is sorted",
      "Midpoint values inspected and boundary shifts",
      "Final index where 0 is found",
    ],
    intuitionConcept:
      "Even when a sorted array is rotated once at a pivot, at least one of [low..mid] or [mid..high] must be completely sorted.",
    visualizerMode: "array_pointers",
    initialElements: [4, 5, 6, 7, 0, 1, 2],
    pseudocodeLines: [
      "1. low = 0, high = n - 1",
      "2. while low <= high:",
      "3.   mid = floor((low + high) / 2)",
      "4.   if nums[mid] == target: return mid",
      "5.   if nums[low] <= nums[mid]: // left sorted",
      "6.     update high or low using [low..mid] range",
      "7.   else: update low or high using [mid..high] range",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Pivot Split",
        caption: "Any midpoint divides a rotated array into one monotonic half and one pivoted half.",
        visualCue: "[sorted half] | [pivoted half]",
      },
      {
        frameTitle: "Frame 2 · Identify Sorted Side",
        caption: "Compare nums[low] <= nums[mid] to prove whether the left half is ordered.",
        visualCue: "nums[low] <= nums[mid] ?",
      },
      {
        frameTitle: "Frame 3 · Range Membership Check",
        caption: "Check if target falls numerically inside the sorted side; otherwise jump to the other side.",
        visualCue: "low <= target < mid -> left else right",
      },
    ],
  },
  {
    id: "bs-koko",
    order: 3,
    title: "Koko Eating Bananas (Search Space)",
    pattern: "Binary Search",
    difficulty: "Medium",
    timeComplexity: "O(n log M)",
    spaceComplexity: "O(1)",
    summary:
      "Binary search across candidate speeds [1..11] to find the minimum integer eating speed for piles [3, 6, 7, 11] within h = 8 hours.",
    prompt:
      "Explain how Binary Search on the answer space [1..11] finds the minimum valid speed k for piles [3, 6, 7, 11] and h = 8 hours.",
    inputDisplay: "piles = [3, 6, 7, 11], h = 8",
    targetDisplay: "Min speed k",
    requiredChecklist: [
      "Initial speed search bounds low = 1, high = 11",
      "Feasibility check hoursNeeded(k) = sum(ceil(pile / k))",
      "How high = mid (or ans = mid, high = mid - 1) tightens when feasible",
      "Final minimum valid speed k = 4",
    ],
    intuitionConcept:
      "When feasibility transitions monotonically from false to true across candidate integers, Binary Search locates the boundary speed without testing every integer.",
    visualizerMode: "array_pointers",
    initialElements: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    pseudocodeLines: [
      "1. low = 1, high = max(piles), ans = high",
      "2. while low <= high:",
      "3.   mid = floor((low + high) / 2)",
      "4.   hours = sum(ceil(p / mid) for p in piles)",
      "5.   if hours <= h: ans = mid; high = mid - 1",
      "6.   else: low = mid + 1",
      "7. return ans",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Monotonic Predicate",
        caption: "If speed k finishes within h hours, every speed > k also succeeds.",
        visualCue: "F F F [T] T T T",
      },
      {
        frameTitle: "Frame 2 · Record & Tighten",
        caption: "When mid speed works, save mid as a candidate and search slower speeds on the left.",
        visualCue: "feasible -> high = mid - 1",
      },
    ],
  },
  {
    id: "tp-two-sum-sorted",
    order: 4,
    title: "Two Sum II (Sorted Two Pointers)",
    pattern: "Two Pointers",
    difficulty: "Easy",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Use opposite-end pointers left and right on sorted [2, 5, 7, 11, 15] to locate the pair summing to 16.",
    prompt:
      "Trace converging Two Pointers on sorted [2, 5, 7, 11, 15] to locate the two indices whose elements sum to target = 16.",
    inputDisplay: "[2, 5, 7, 11, 15]",
    targetDisplay: "Target Sum = 16",
    requiredChecklist: [
      "Initial left = 0 and right = 4",
      "Sum comparison against target 16 at each step",
      "Why left increments when sum < target and right decrements when sum > target",
      "Final 0-based index pair and values",
    ],
    intuitionConcept:
      "Because values increase from left to right, moving left right strictly raises the sum and moving right left strictly lowers it, avoiding O(n^2) pairs.",
    visualizerMode: "array_pointers",
    initialElements: [2, 5, 7, 11, 15],
    pseudocodeLines: [
      "1. left = 0, right = n - 1",
      "2. while left < right:",
      "3.   sum = nums[left] + nums[right]",
      "4.   if sum == target: return [left, right]",
      "5.   if sum < target: left += 1",
      "6.   else: right -= 1",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Opposite Ends",
        caption: "Start at minimum + maximum values: left = 0, right = n - 1.",
        visualCue: "[L] ... ... [R]",
      },
      {
        frameTitle: "Frame 2 · Directional Squeeze",
        caption: "Too large? Drop R. Too small? Advance L.",
        visualCue: "sum > target -> R-- | sum < target -> L++",
      },
    ],
  },
  {
    id: "tp-container-water",
    order: 5,
    title: "Container With Most Water",
    pattern: "Two Pointers",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Maximize area = min(h[L], h[R]) * (R - L) over [1, 8, 6, 2, 5, 4, 8, 3, 7] by always advancing the shorter wall.",
    prompt:
      "Explain why moving the shorter height pointer in Container With Most Water on [1, 8, 6, 2, 5, 4, 8, 3, 7] safely finds the global maximum area 49.",
    inputDisplay: "[1, 8, 6, 2, 5, 4, 8, 3, 7]",
    targetDisplay: "Max Area = 49",
    requiredChecklist: [
      "Initial boundaries L = 0 (h=1) and R = 8 (h=7)",
      "Why advancing the taller pointer can never increase area while width shrinks",
      "Peak pair L = 1 (8) and R = 8 (7) giving 7 * 7 = 49",
    ],
    intuitionConcept:
      "Width always decreases by 1 per move, and area is bottlenecked by the shorter wall—so keeping the shorter wall can never produce a larger rectangle.",
    visualizerMode: "array_pointers",
    initialElements: [1, 8, 6, 2, 5, 4, 8, 3, 7],
    pseudocodeLines: [
      "1. left = 0, right = n - 1, best = 0",
      "2. while left < right:",
      "3.   area = min(h[left], h[right]) * (right - left)",
      "4.   best = max(best, area)",
      "5.   if h[left] < h[right]: left += 1",
      "6.   else: right -= 1",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Limiting Wall",
        caption: "Water height cannot exceed the shorter of the two boundary bars.",
        visualCue: "area = min(h[L], h[R]) * width",
      },
      {
        frameTitle: "Frame 2 · Discard Bottleneck",
        caption: "Only stepping inward from the shorter bar can ever raise the bottleneck.",
        visualCue: "move shorter side inward",
      },
    ],
  },
  {
    id: "sw-unique-substring",
    order: 6,
    title: "Longest Substring Without Repeating Characters",
    pattern: "Sliding Window",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(min(n, sigma))",
    summary:
      "Expand right pointer through \"abcabcbb\" and jump left pointer past duplicate characters using a character window.",
    prompt:
      "Trace the Sliding Window over \"abcabcbb\" showing how left and right boundaries update to yield longest unique length 3.",
    inputDisplay: "\"abcabcbb\"",
    targetDisplay: "Max Unique Length = 3",
    requiredChecklist: [
      "Expanding right through unique characters 'a', 'b', 'c' -> length 3",
      "How duplicate encounter shifts left forward past prior occurrence",
      "Maximum window length 3 maintained without re-scanning backwards",
    ],
    intuitionConcept:
      "A valid unique window [left..right] never needs left to move backward; tracking last-seen indices advances left in O(1) time.",
    visualizerMode: "array_pointers",
    initialElements: ["a", "b", "c", "a", "b", "c", "b", "b"],
    pseudocodeLines: [
      "1. left = 0, best = 0, lastSeen = {}",
      "2. for right in 0..n-1:",
      "3.   if ch in lastSeen and lastSeen[ch] >= left:",
      "4.     left = lastSeen[ch] + 1",
      "5.   lastSeen[ch] = right",
      "6.   best = max(best, right - left + 1)",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Expand Window",
        caption: "Advance right pointer while every character in [left..right] is unique.",
        visualCue: "[a b c] -> valid len 3",
      },
      {
        frameTitle: "Frame 2 · Contract on Duplicate",
        caption: "On duplicate char, jump left directly past its previous index inside the window.",
        visualCue: "left = lastSeen[ch] + 1",
      },
    ],
  },
  {
    id: "dp-kadane",
    order: 7,
    title: "Maximum Subarray (Kadane's Algorithm)",
    pattern: "Dynamic Programming",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Decide at each index of [-2, 1, -3, 4, -1, 2, 1, -5, 4] whether to extend currSum or start fresh at array[i].",
    prompt:
      "Explain Kadane's recurrence curr = max(nums[i], curr + nums[i]) on [-2, 1, -3, 4, -1, 2, 1, -5, 4] and show how it discovers maximum sum 6.",
    inputDisplay: "[-2, 1, -3, 4, -1, 2, 1, -5, 4]",
    targetDisplay: "Max Sum = 6",
    requiredChecklist: [
      "Handling negative running prefix when nums[i] beats curr + nums[i]",
      "Subarray [4, -1, 2, 1] achieving curr = 6 at index 6",
      "Why global best stays 6 despite -5 and 4 afterward",
    ],
    intuitionConcept:
      "Any prefix with a negative sum can only drag down a future subarray, so resetting curr = nums[i] whenever curr < 0 is optimal.",
    visualizerMode: "array_pointers",
    initialElements: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    pseudocodeLines: [
      "1. curr = nums[0], best = nums[0]",
      "2. for i in 1..n-1:",
      "3.   curr = max(nums[i], curr + nums[i])",
      "4.   best = max(best, curr)",
      "5. return best",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Extend vs Restart",
        caption: "Ask at index i: does adding the previous sum help or hurt nums[i]?",
        visualCue: "curr < 0 -> drop prefix",
      },
      {
        frameTitle: "Frame 2 · Peak Tracking",
        caption: "Update best = max(best, curr) independently of later resets.",
        visualCue: "[4, -1, 2, 1] -> best = 6",
      },
    ],
  },
  {
    id: "st-valid-parens",
    order: 8,
    title: "Valid Parentheses",
    pattern: "Stack & Monotonic Stack",
    difficulty: "Easy",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Use a LIFO stack on \"{ [ ( ) ] }\" to enforce innermost-first bracket matching and final emptiness.",
    prompt:
      "Trace the LIFO stack operations step by step on \"{ [ ( ) ] }\" and explain both mismatch and unclosed-stack edge cases.",
    inputDisplay: "\"{[()]}\"",
    targetDisplay: "Valid = true",
    requiredChecklist: [
      "Pushing opening brackets '{', '[', '(' in order",
      "Matching and popping innermost ')' -> '(' before ']' and '}'",
      "Final stack.length === 0 verification at the end",
    ],
    intuitionConcept:
      "The most recently opened bracket must be closed first (LIFO order), making a stack the exact structural match.",
    visualizerMode: "stack",
    initialElements: ["{", "[", "(", ")", "]", "}"],
    pseudocodeLines: [
      "1. stack = []",
      "2. for ch in s:",
      "3.   if ch is opening: stack.push(ch)",
      "4.   else:",
      "5.     if stack empty or top != match(ch): return false",
      "6.     stack.pop()",
      "7. return stack.length == 0",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Push Openers",
        caption: "Opening delimiters stack upward while awaiting their closing counterparts.",
        visualCue: "push '{', '[', '('",
      },
      {
        frameTitle: "Frame 2 · Pop Matching Pairs",
        caption: "Each closing delimiter validates and pops only the stack top.",
        visualCue: "')' == '(' -> pop",
      },
    ],
  },
  {
    id: "st-daily-temps",
    order: 9,
    title: "Daily Temperatures (Monotonic Stack)",
    pattern: "Stack & Monotonic Stack",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Maintain a decreasing stack of unresolved day indices on [73, 74, 75, 71, 69, 72, 76, 73] to compute wait days in O(n).",
    prompt:
      "Explain how a decreasing Monotonic Stack computes days until a warmer temperature on [73, 74, 75, 71, 69, 72, 76, 73].",
    inputDisplay: "[73, 74, 75, 71, 69, 72, 76, 73]",
    targetDisplay: "[1, 1, 4, 2, 1, 1, 0, 0]",
    requiredChecklist: [
      "Why the stack stores indices (not raw temperatures) in decreasing temp order",
      "How 72 resolves indices 4 (69) and 3 (71) before stopping at 75",
      "Why each index is pushed once and popped at most once -> O(n) total",
    ],
    intuitionConcept:
      "Waiting days form a monotonic decreasing sequence on the stack; the very first warmer temperature resolves every cooler unresolved day at once.",
    visualizerMode: "stack",
    initialElements: [73, 74, 75, 71, 69, 72, 76, 73],
    pseudocodeLines: [
      "1. ans = zeros(n), stack = []",
      "2. for i in 0..n-1:",
      "3.   while stack not empty and T[i] > T[stack.top]:",
      "4.     prev = stack.pop()",
      "5.     ans[prev] = i - prev",
      "6.   stack.push(i)",
      "7. return ans",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Decreasing Invariant",
        caption: "Days cooler than the previous top stack wait cleanly without resolving yet.",
        visualCue: "[75, 71, 69]",
      },
      {
        frameTitle: "Frame 2 · Cascade Pop",
        caption: "Warmer day 72 pops 69 (wait 1) and 71 (wait 2) before pushing itself.",
        visualCue: "72 > 69, 72 > 71 -> pop!",
      },
    ],
  },
  {
    id: "ll-reverse",
    order: 10,
    title: "Reverse Linked List",
    pattern: "Linked List",
    difficulty: "Easy",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Iteratively reverse 1 -> 2 -> 3 -> 4 -> 5 using prev, curr, and next without losing the tail chain.",
    prompt:
      "Trace the three pointers prev, curr, and next step by step to reverse linked list [1, 2, 3, 4, 5] in O(1) space.",
    inputDisplay: "1 -> 2 -> 3 -> 4 -> 5",
    targetDisplay: "5 -> 4 -> 3 -> 2 -> 1",
    requiredChecklist: [
      "Initial prev = null and curr = head (1)",
      "Why next = curr.next must be saved BEFORE curr.next = prev",
      "Advancing prev = curr and curr = next until curr == null",
      "Returning prev as the new head (5)",
    ],
    intuitionConcept:
      "Flipping curr.next to point backward severs the forward link—saving next first ensures the rest of the list remains reachable.",
    visualizerMode: "linked_list",
    initialElements: [1, 2, 3, 4, 5],
    pseudocodeLines: [
      "1. prev = null, curr = head",
      "2. while curr != null:",
      "3.   next = curr.next // save forward link",
      "4.   curr.next = prev // reverse pointer",
      "5.   prev = curr; curr = next",
      "6. return prev",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Save Next",
        caption: "Store next = curr.next before rewiring curr so the remaining chain is safe.",
        visualCue: "prev | curr -> next",
      },
      {
        frameTitle: "Frame 2 · Flip & Advance",
        caption: "Point curr.next = prev, then shift prev and curr one step forward.",
        visualCue: "prev <- curr   next",
      },
    ],
  },
  {
    id: "ll-cycle",
    order: 11,
    title: "Linked List Cycle (Floyd's Slow & Fast)",
    pattern: "Linked List",
    difficulty: "Easy",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    summary:
      "Detect the cycle linking node -4 back to node 2 in [3, 2, 0, -4] using slow (+1) and fast (+2) pointers.",
    prompt:
      "Trace Floyd's slow (+1) and fast (+2) pointers on [3, 2, 0, -4] (tail connects to index 1) and show where they meet.",
    inputDisplay: "3 -> 2 -> 0 -> -4 (-> index 1)",
    targetDisplay: "Cycle = true",
    requiredChecklist: [
      "Initial slow = head and fast = head",
      "Step-by-step positions of slow (+1) and fast (+2)",
      "Exact meeting node inside the cycle (node at index 1 or cycle node)",
      "Why O(1) space beats HashSet O(n) space",
    ],
    intuitionConcept:
      "Inside a cycle, fast closes the gap to slow by exactly 1 step per iteration—guaranteeing collision without extra memory.",
    visualizerMode: "linked_list",
    initialElements: [3, 2, 0, -4],
    pseudocodeLines: [
      "1. slow = head, fast = head",
      "2. while fast != null and fast.next != null:",
      "3.   slow = slow.next",
      "4.   fast = fast.next.next",
      "5.   if slow == fast: return true",
      "6. return false",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Speed Differential",
        caption: "Fast advances two hops while slow advances one hop.",
        visualCue: "slow +1 vs fast +2",
      },
      {
        frameTitle: "Frame 2 · Guaranteed Catch-Up",
        caption: "Relative speed inside the loop is 1 step/turn, so fast cannot hop over slow.",
        visualCue: "slow == fast -> CYCLE",
      },
    ],
  },
  {
    id: "tr-level-order",
    order: 12,
    title: "Binary Tree Level Order Traversal (BFS)",
    pattern: "Trees & BFS/DFS",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    summary:
      "Use a FIFO queue snapshot loop on [3, 9, 20, null, null, 15, 7] to group nodes cleanly into [[3], [9, 20], [15, 7]].",
    prompt:
      "Explain how BFS with a queue processes [3, 9, 20, 15, 7] into level layers [[3], [9, 20], [15, 7]].",
    inputDisplay: "Tree: root 3 -> (9, 20 -> (15, 7))",
    targetDisplay: "[[3], [9, 20], [15, 7]]",
    requiredChecklist: [
      "Pushing root 3 initially into FIFO queue",
      "Capturing levelSize = queue.length at the start of each level loop",
      "Enqueuing children (9, 20 then 15, 7) strictly after dequeueing parent",
    ],
    intuitionConcept:
      "Freezing levelSize before processing a level isolates current-depth nodes from newly enqueued children of the next depth.",
    visualizerMode: "tree_graph",
    initialElements: [3, 9, 20, 15, 7],
    pseudocodeLines: [
      "1. if !root: return []; queue = [root], res = []",
      "2. while queue.length > 0:",
      "3.   size = queue.length, level = []",
      "4.   for i in 0..size-1:",
      "5.     node = queue.shift(); level.push(node.val)",
      "6.     enqueue non-null node.left and node.right",
      "7.   res.push(level)",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Freeze Level Width",
        caption: "Read size = queue.length once so newly added children belong to the next wave.",
        visualCue: "levelSize = 1 -> 2 -> 2",
      },
      {
        frameTitle: "Frame 2 · FIFO Expansion",
        caption: "Pop left-to-right and append children cleanly to preserve depth layers.",
        visualCue: "[3] -> [9,20] -> [15,7]",
      },
    ],
  },
  {
    id: "tr-validate-bst",
    order: 13,
    title: "Validate Binary Search Tree (DFS Bounds)",
    pattern: "Trees & BFS/DFS",
    difficulty: "Medium",
    timeComplexity: "O(n)",
    spaceComplexity: "O(h)",
    summary:
      "Verify BST ordering on [5, 1, 7, 6, 8] using valid ancestor bounds (min, max) rather than immediate child checks alone.",
    prompt:
      "Explain why DFS passes (min, max) ancestor bounds to validate BST [5, 1, 7, 6, 8] and why checking only direct children fails.",
    inputDisplay: "Tree: 5 -> (1, 7 -> (6, 8))",
    targetDisplay: "Valid BST = true",
    requiredChecklist: [
      "Initial root bounds (-Infinity, +Infinity)",
      "Left child tightens upper bound (min, node.val); right tightens lower bound (node.val, max)",
      "Why checking node.left < node < node.right alone fails deeper violations",
    ],
    intuitionConcept:
      "Every node in a right subtree must exceed not only its parent, but every ancestor on whose right branch it sits.",
    visualizerMode: "tree_graph",
    initialElements: [5, 1, 7, 6, 8],
    pseudocodeLines: [
      "1. function valid(node, low, high):",
      "2.   if node == null: return true",
      "3.   if node.val <= low or node.val >= high: return false",
      "4.   return valid(node.left, low, node.val) and",
      "5.          valid(node.right, node.val, high)",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Propagate Constraints",
        caption: "Going left narrows max = node.val; going right narrows min = node.val.",
        visualCue: "(low, node.val) | (node.val, high)",
      },
    ],
  },
  {
    id: "hp-kth-largest",
    order: 14,
    title: "Kth Largest Element (Min-Heap)",
    pattern: "Heap / Priority Queue",
    difficulty: "Medium",
    timeComplexity: "O(n log k)",
    spaceComplexity: "O(k)",
    summary:
      "Keep a min-heap of size k = 2 while streaming [3, 2, 1, 5, 6, 4] to obtain 5 without full O(n log n) sorting.",
    prompt:
      "Trace a size-k (k = 2) Min-Heap over stream [3, 2, 1, 5, 6, 4] and explain why the heap root yields the 2nd largest element 5.",
    inputDisplay: "nums = [3, 2, 1, 5, 6, 4], k = 2",
    targetDisplay: "2nd Largest = 5",
    requiredChecklist: [
      "Maintaining heap.size <= k by popping minimum whenever size > k",
      "Why popping smaller values leaves the top k largest values inside the heap",
      "Heap contents [5, 6] with root 5 at the end",
    ],
    intuitionConcept:
      "In a min-heap holding only the top k elements seen so far, the root is automatically the smallest among those top k—the kth largest overall.",
    visualizerMode: "dp_table",
    initialElements: [3, 2, 1, 5, 6, 4],
    pseudocodeLines: [
      "1. minHeap = []",
      "2. for num in nums:",
      "3.   minHeap.push(num)",
      "4.   if minHeap.size > k: minHeap.popMin()",
      "5. return minHeap.peekMin()",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Bounded Heap",
        caption: "Evict the minimum root whenever heap size exceeds k.",
        visualCue: "size > k -> pop min",
      },
      {
        frameTitle: "Frame 2 · Top-K Survivors",
        caption: "Only the k largest values survive; the root is the kth largest.",
        visualCue: "heap = [5, 6] -> root 5",
      },
    ],
  },
  {
    id: "dp-coin-change",
    order: 15,
    title: "Coin Change (Bottom-Up DP)",
    pattern: "Dynamic Programming",
    difficulty: "Medium",
    timeComplexity: "O(amount * coins)",
    spaceComplexity: "O(amount)",
    summary:
      "Fill dp[0..6] with coins [1, 2, 5] using dp[a] = min(dp[a], 1 + dp[a - c]) to discover minimum coins = 2.",
    prompt:
      "Explain the Bottom-Up DP table construction for coins = [1, 2, 5] and amount = 6, showing why dp[6] = 2 (not greedy 3).",
    inputDisplay: "coins = [1, 2, 5], amount = 6",
    targetDisplay: "Min Coins = 2",
    requiredChecklist: [
      "Base case dp[0] = 0 and initial Infinity for dp[1..6]",
      "Recurrence dp[a] = min(dp[a], 1 + dp[a - coin])",
      "Final dp[6] = 2 using 5 + 1",
    ],
    intuitionConcept:
      "Optimal subproblems compose cleanly: solving every smaller amount dp[a - c] lets us test adding each coin in O(1).",
    visualizerMode: "dp_table",
    initialElements: [0, 1, 2, 3, 4, 5, 6],
    pseudocodeLines: [
      "1. dp = fill(amount + 1, INF); dp[0] = 0",
      "2. for a in 1..amount:",
      "3.   for c in coins:",
      "4.     if a >= c: dp[a] = min(dp[a], 1 + dp[a - c])",
      "5. return dp[amount] == INF ? -1 : dp[amount]",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Base Case",
        caption: "0 coins needed for amount 0; initialize amounts 1..N as unreachable INF.",
        visualCue: "dp[0] = 0, dp[1..6] = INF",
      },
      {
        frameTitle: "Frame 2 · Transition Lookup",
        caption: "Check 1 + dp[a - coin] across all coins and keep the minimum.",
        visualCue: "dp[6] = min(1+dp[5], 1+dp[4], 1+dp[1]) = 2",
      },
    ],
  },
  {
    id: "gr-num-islands",
    order: 16,
    title: "Number of Islands (Grid BFS Flood Fill)",
    pattern: "Backtracking & Graphs",
    difficulty: "Medium",
    timeComplexity: "O(R * C)",
    spaceComplexity: "O(R * C)",
    summary:
      "Scan a 4x4 grid of land (1) and water (0), triggering BFS flood fill on unvisited land to count 3 islands.",
    prompt:
      "Explain how Grid BFS/DFS counts distinct connected land components in a 4x4 grid [1,1,0,0 / 1,0,0,0 / 0,0,1,0 / 0,0,0,1] yielding 3 islands.",
    inputDisplay: "4x4 Grid (1 = Land, 0 = Water)",
    targetDisplay: "Islands = 3",
    requiredChecklist: [
      "Scanning cells row by row and incrementing island count only on unvisited '1'",
      "Marking visited cells immediately upon enqueuing/visiting to prevent re-counting",
      "Exploring 4 orthogonal directions (up, down, left, right) -> 3 distinct components",
    ],
    intuitionConcept:
      "Each unvisited land cell represents a new connected component; flooding all reachable 4-neighbors turns the whole island visited before the outer scan continues.",
    visualizerMode: "tree_graph",
    initialElements: [1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    pseudocodeLines: [
      "1. count = 0",
      "2. for each cell (r, c) in grid:",
      "3.   if grid[r][c] == '1':",
      "4.     count += 1",
      "5.     floodFillBFS(grid, r, c) // mark component visited",
      "6. return count",
    ],
    animatedConceptReel: [
      {
        frameTitle: "Frame 1 · Discover Land Seed",
        caption: "When grid scan hits unvisited '1', increment island count once.",
        visualCue: "hit '1' -> islands++",
      },
      {
        frameTitle: "Frame 2 · Sink Connected Component",
        caption: "Mark neighbors visited in BFS queue so the same island isn't counted twice.",
        visualCue: "4-dir BFS -> mark visited",
      },
    ],
  },
];

export function getDsaProblemById(problemId?: string | null): DsaProblemSpec {
  if (!problemId) return DSA_PROBLEM_CATALOG[0];
  return DSA_PROBLEM_CATALOG.find((p) => p.id === problemId) ?? DSA_PROBLEM_CATALOG[0];
}
