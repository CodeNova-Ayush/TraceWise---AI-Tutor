import type { TutorLanguage } from "@/types/tutoring";

export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const PRACTICE_TARGET = 31 as const;

export const MAX_LEARNER_TURNS = 3 as const;
export const MAX_HINTS = 2 as const;
export const MAX_CLARIFICATIONS = 1 as const;
export const MAX_INPUT_LENGTH = 4000 as const;

export interface ConceptCardContent {
  title: string;
  learningObjective: string;
  whatIsBinarySearch: string;
  howItWorks: string[];
  importantPoints: string[];
  practicePrompt: string;
  requiredChecklist: string[];
}

export const CONCEPT_CARD_BY_LANG: Record<TutorLanguage, ConceptCardContent> = {
  en: {
    title: "Binary Search — Concept Card",
    learningObjective:
      "Explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.",
    whatIsBinarySearch:
      "Binary Search is an efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.",
    howItWorks: [
      "Initialise low to the first index and high to the last index.",
      "Calculate the middle index: mid = floor((low + high) / 2).",
      "Compare array[mid] with the target:",
      "  • If array[mid] == target, the element has been found.",
      "  • If array[mid] < target, search the right half by updating low = mid + 1.",
      "  • If array[mid] > target, search the left half by updating high = mid - 1.",
      "Repeat while low <= high. If low > high, the target is not present.",
    ],
    importantPoints: [
      "Input must be sorted in ascending order.",
      "Array indexing starts from zero (0-based).",
      "Each iteration eliminates approximately half of the remaining search range.",
      "Time complexity: O(log n) · Iterative auxiliary space: O(1).",
      "All array elements are assumed to be distinct.",
    ],
    practicePrompt:
      "Explain step by step how Binary Search locates the target element 31 in the sorted array below.",
    requiredChecklist: [
      "Initial values of low and high",
      "Every mid index and corresponding array[mid] element",
      "How low or high changes after each comparison",
      "Final index at which the target is found",
      "Number of middle elements inspected",
    ],
  },
  hi: {
    title: "बाइनरी सर्च (Binary Search) — कॉन्सेप्ट कार्ड",
    learningObjective:
      "बताएँ कि Binary Search एक सॉर्टेड ऐरे पर कैसे काम करता है, खोज सीमाओं (low/high) में बदलाव को ट्रेस करें, और टारगेट एलिमेंट का सही इंडेक्स पहचानें।",
    whatIsBinarySearch:
      "Binary Search एक कुशल खोज एल्गोरिदम है जो सॉर्टेड संग्रह में एलिमेंट खोजता है। हर एलिमेंट को एक-एक करके जाँचने के बजाय यह खोज सीमा को बार-बार दो हिस्सों में बाँटता है।",
    howItWorks: [
      "low को पहले इंडेक्स और high को अंतिम इंडेक्स पर सेट करें।",
      "मध्य इंडेक्स की गणना करें: mid = floor((low + high) / 2)।",
      "array[mid] की तुलना टारगेट से करें:",
      "  • यदि array[mid] == target, तो एलिमेंट मिल गया है।",
      "  • यदि array[mid] < target, तो दाएँ हिस्से में खोजें: low = mid + 1।",
      "  • यदि array[mid] > target, तो बाएँ हिस्से में खोजें: high = mid - 1।",
      "जब तक low <= high हो दोहराएँ। यदि low > high हो जाए, तो टारगेट मौजूद नहीं है।",
    ],
    importantPoints: [
      "इनपुट आरोही क्रम (ascending order) में सॉर्टेड होना चाहिए।",
      "ऐरे की इंडेक्सिंग 0 से शुरू होती है (zero-based)।",
      "हर चरण में बची हुई खोज सीमा का लगभग आधा हिस्सा हट जाता है।",
      "समय जटिलता: O(log n) · इटरेटिव अतिरिक्त स्थान: O(1)।",
      "सभी ऐरे एलिमेंट भिन्न (distinct) माने गए हैं।",
    ],
    practicePrompt:
      "नीचे दिए गए सॉर्टेड ऐरे में Binary Search टारगेट 31 को कैसे खोजता है, इसे चरण-दर-चरण समझाएँ।",
    requiredChecklist: [
      "low और high के शुरुआती मान",
      "हर चरण में mid इंडेक्स और array[mid] का मान",
      "प्रत्येक तुलना के बाद low या high में बदलाव",
      "अंतिम इंडेक्स जहाँ टारगेट मिलता है",
      "जाँचे गए मध्य (middle) एलिमेंट्स की कुल संख्या",
    ],
  },
};
