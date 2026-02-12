
export interface QAPair {
  question: string;
  answer: string;
}

export interface PreprocessingLog {
  step: string;
  input: string;
  output: string;
}

export const PREDEFINED_ACADEMIC_MISTAKES: Record<string, string> = {
  nottion: "notation",
  algoritm: "algorithm",
  functon: "function",
  thred: "thread",
  procs: "process",
  diff: "difference",
  btw: "between",
  wrking: "working",
  "cn u": "can you",
  "tel me": "tell me",
  tel: "tell",
  "u": "you",
  "cn": "can",
};

export const INFORMAL_STOPWORDS = new Set([
  "pls", "please", "sir", "bro", "kindly", "tell", "explain", "can", "you", "me", "do", "ka", "samjha", "isko"
]);

export const HINGLISH_MAPPINGS: Record<string, string> = {
  "mera code kyu run nahi ho raha": "why is my code not running",
  "isko simple me samjhao": "explain this in simple terms",
  "samjha do": "explain",
  "kyu": "why",
  "nahi": "not",
  "ho raha": "is happening/working",
};

export function preprocessQuery(query: string): string[] {
  // 1. Lowercasing
  let processed = query.toLowerCase();

  // 2. Hinglish to English Normalization (Key Innovation)
  // Check for full phrase matches first
  for (const [hinglish, english] of Object.entries(HINGLISH_MAPPINGS)) {
    if (processed.includes(hinglish)) {
      processed = processed.replace(hinglish, english);
    }
  }

  // 3. Noise, Emoji & Punctuation Handling
  // Remove emojis and common noise
  processed = processed.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F200}-\u{1F2FF}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}]/gu, '');
  // Remove repeated punctuation but preserve academic symbols
  processed = processed.replace(/[?!!]{2,}/g, '');
  // Replace symbols like '&' with words if preferred, or just leave for now
  processed = processed.replace(/&/g, 'and');
  
  // 4. Tokenization
  let tokens = processed.split(/\s+/).filter(t => t.length > 0);

  // 5. Spelling Normalization & Stopword Removal
  const result: string[] = [];
  
  for (let token of tokens) {
    // Remove punctuation from token ends
    token = token.replace(/[.,!?]$/, "");
    
    // Normalize spelling
    if (PREDEFINED_ACADEMIC_MISTAKES[token]) {
      token = PREDEFINED_ACADEMIC_MISTAKES[token];
    }

    // Skip informal stopwords
    if (!INFORMAL_STOPWORDS.has(token) && token.length > 0) {
      result.push(token);
    }
  }

  return result;
}

export function preprocessQueryWithLogs(query: string): { tokens: string[]; logs: PreprocessingLog[] } {
  const logs: PreprocessingLog[] = [];
  
  // 1. Lowercasing
  let processed = query.toLowerCase();
  logs.push({ step: "Lowercasing", input: query, output: processed });

  // 2. Hinglish to English Normalization
  const beforeHinglish = processed;
  for (const [hinglish, english] of Object.entries(HINGLISH_MAPPINGS)) {
    if (processed.includes(hinglish)) {
      processed = processed.replace(hinglish, english);
    }
  }
  if (beforeHinglish !== processed) {
    logs.push({ step: "Hinglish Normalization", input: beforeHinglish, output: processed });
  }

  // 3. Noise, Emoji & Punctuation Handling
  const beforeNoise = processed;
  processed = processed.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F200}-\u{1F2FF}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}]/gu, '');
  processed = processed.replace(/[?!!]{2,}/g, '');
  processed = processed.replace(/&/g, 'and');
  if (beforeNoise !== processed) {
    logs.push({ step: "Noise/Emoji Removal", input: beforeNoise, output: processed });
  }

  // 4. Tokenization
  let tokens = processed.split(/\s+/).filter(t => t.length > 0);
  logs.push({ step: "Tokenization", input: processed, output: JSON.stringify(tokens) });

  // 5. Spelling Normalization & Stopword Removal
  const result: string[] = [];
  const spellingChanges: string[] = [];
  const removedStopwords: string[] = [];
  
  for (let token of tokens) {
    token = token.replace(/[.,!?]$/, "");
    const originalToken = token;
    
    if (PREDEFINED_ACADEMIC_MISTAKES[token]) {
      token = PREDEFINED_ACADEMIC_MISTAKES[token];
      spellingChanges.push(`${originalToken} → ${token}`);
    }

    if (!INFORMAL_STOPWORDS.has(token) && token.length > 0) {
      result.push(token);
    } else if (INFORMAL_STOPWORDS.has(token)) {
      removedStopwords.push(token);
    }
  }

  if (spellingChanges.length > 0) {
    logs.push({ step: "Spelling Normalization", input: spellingChanges.join(", "), output: "Corrected" });
  }
  if (removedStopwords.length > 0) {
    logs.push({ step: "Stopword Removal", input: removedStopwords.join(", "), output: "Removed" });
  }

  logs.push({ step: "Final Tokens", input: JSON.stringify(tokens), output: JSON.stringify(result) });

  return { tokens: result, logs };
}

// Similarity scoring using Jaccard similarity
export function calculateSimilarity(tokens1: string[], tokens2: string[]): number {
  const set1 = new Set(tokens1);
  const set2 = new Set(tokens2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

// Find best matching question from Q&A pairs
export function findBestMatch(
  queryTokens: string[], 
  qaPairs: QAPair[]
): { match: QAPair | null; score: number; allScores: { question: string; score: number }[] } {
  let bestMatch: QAPair | null = null;
  let bestScore = 0;
  const allScores: { question: string; score: number }[] = [];

  for (const qa of qaPairs) {
    const questionTokens = preprocessQuery(qa.question);
    const score = calculateSimilarity(queryTokens, questionTokens);
    allScores.push({ question: qa.question, score });
    
    if (score > bestScore) {
      bestScore = score;
      bestMatch = qa;
    }
  }

  // Threshold: require at least 30% similarity
  if (bestScore < 0.3) {
    return { match: null, score: bestScore, allScores };
  }

  return { match: bestMatch, score: bestScore, allScores };
}
