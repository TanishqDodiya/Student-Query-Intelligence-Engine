"use client";

import { useState, useEffect } from "react";
import { 
  preprocessQueryWithLogs, 
  findBestMatch, 
  QAPair, 
  PreprocessingLog 
} from "@/lib/sqie";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trash2, 
  Sparkles, 
  ArrowRight, 
  MessageSquare, 
  Info,
  GraduationCap,
  CheckCircle2,
  XCircle,
  BookOpen,
  Terminal
} from "lucide-react";

interface IndexEntry {
  category: string;
  files: string[];
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [tokens, setTokens] = useState<string[] | null>(null);
  const [logs, setLogs] = useState<PreprocessingLog[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const [matchedQuestion, setMatchedQuestion] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [qaPairs, setQaPairs] = useState<QAPair[]>([]);

  // Load all Q&A pairs on mount
  useEffect(() => {
    async function loadQAPairs() {
      try {
        const indexRes = await fetch("/data/index.json");
        const index: IndexEntry[] = await indexRes.json();
        
        const pairs: QAPair[] = [];
        for (const entry of index) {
          for (const file of entry.files) {
            const res = await fetch(`/data/${entry.category}/${file}`);
            const qa: QAPair = await res.json();
            pairs.push(qa);
          }
        }
        setQaPairs(pairs);
        console.log(`[SQIE] Loaded ${pairs.length} Q&A pairs from database`);
      } catch (error) {
        console.error("[SQIE] Failed to load Q&A pairs:", error);
      }
    }
    loadQAPairs();
  }, []);

  const handleProcess = () => {
    if (!query.trim()) return;
    setIsLoading(true);

    // Log original query
    console.log("\n%c========== SQIE PREPROCESSING ==========", "color: #818cf8; font-weight: bold");
    console.log("%cOriginal Query:", "color: #f59e0b", query);

    // Process with logs
    const { tokens: processedTokens, logs: processingLogs } = preprocessQueryWithLogs(query);
    
    // Log each step to console
    processingLogs.forEach(log => {
      console.log(`%c[${log.step}]`, "color: #22c55e", `${log.input} → ${log.output}`);
    });

    setTokens(processedTokens);
    setLogs(processingLogs);

    // Find best match
    console.log("\n%c========== QUESTION MATCHING ==========", "color: #818cf8; font-weight: bold");
    const { match, score, allScores } = findBestMatch(processedTokens, qaPairs);
    
    // Log all scores
    console.log("%cSimilarity Scores:", "color: #f59e0b");
    allScores.forEach(s => {
      const color = s.score === score && match ? "#22c55e" : "#6b7280";
      console.log(`%c  ${s.question}: ${(s.score * 100).toFixed(1)}%`, `color: ${color}`);
    });

    if (match) {
      console.log("%c[MATCH FOUND]", "color: #22c55e", `"${match.question}" (${(score * 100).toFixed(1)}%)`);
      setAnswer(match.answer);
      setMatchedQuestion(match.question);
      setMatchScore(score);
    } else {
      console.log("%c[NO MATCH]", "color: #ef4444", `Best score: ${(score * 100).toFixed(1)}% (threshold: 30%)`);
      setAnswer(null);
      setMatchedQuestion(null);
      setMatchScore(score);
    }

    console.log("%c=========================================\n", "color: #818cf8; font-weight: bold");
    setIsLoading(false);
  };

  const handleClear = () => {
    setQuery("");
    setTokens(null);
    setLogs([]);
    setAnswer(null);
    setMatchedQuestion(null);
    setMatchScore(0);
  };

  const sampleQueries = [
    "sir pls explain big o nottion 😭",
    "mera code kyu run nahi ho raha",
    "cn u tel me diff btw thread & process",
    "DSA ka stack samjha do pls",
    "what is deadlock in os"
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-200 font-sans selection:bg-indigo-500/30">
      {/* Background Effect */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-4xl mx-auto px-6 pt-20 pb-32">
        {/* Header */}
        <header className="mb-16 space-y-4 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium">
            <GraduationCap className="w-4 h-4" />
            SIT Nagpur Project
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-zinc-500">
            Student Query <br /> Intelligence Engine
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl leading-relaxed">
            Ask any academic question in your natural style. The system will preprocess, 
            normalize, and find the best matching answer.
          </p>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <BookOpen className="w-3 h-3" />
            {qaPairs.length} questions loaded
          </div>
        </header>

        {/* Search Input Area */}
        <section className="mb-12">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-25 group-focus-within:opacity-50 transition duration-1000"></div>
            <div className="relative flex items-center bg-[#0a0a0a] border border-zinc-800 rounded-2xl p-2 shadow-2xl">
              <div className="pl-4 pr-2 text-zinc-500">
                <MessageSquare className="w-6 h-6" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleProcess()}
                placeholder="Ask your question (e.g., 'sir pls explain stack 😭')"
                className="w-full bg-transparent border-none focus:ring-0 py-4 text-lg text-white placeholder-zinc-600 focus:outline-none"
              />
              <button
                onClick={handleProcess}
                disabled={!query.trim() || isLoading}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-500/20"
              >
                {isLoading ? "..." : "Ask"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mr-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Try these:
            </span>
            {sampleQueries.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuery(q);
                }}
                className="text-xs bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800 px-3 py-1.5 rounded-lg text-zinc-400 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </section>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {tokens && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Answer Section */}
              <section className="relative">
                <div className={`absolute -inset-1 rounded-2xl blur opacity-30 ${answer ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                <div className="relative bg-[#0a0a0a] border border-zinc-800 rounded-2xl p-6">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${answer ? 'bg-green-500/10' : 'bg-orange-500/10'}`}>
                      {answer ? (
                        <CheckCircle2 className="w-6 h-6 text-green-400" />
                      ) : (
                        <XCircle className="w-6 h-6 text-orange-400" />
                      )}
                    </div>
                    <div className="flex-1 space-y-3">
                      {answer ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-green-400 uppercase tracking-wider">Answer Found</span>
                            <span className="text-xs text-zinc-500">({(matchScore * 100).toFixed(0)}% match)</span>
                          </div>
                          <p className="text-lg text-white leading-relaxed">{answer}</p>
                          {matchedQuestion && (
                            <p className="text-sm text-zinc-500">
                              Matched: &quot;{matchedQuestion}&quot;
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-medium text-orange-400 uppercase tracking-wider">No Match Found</span>
                          <p className="text-lg text-zinc-300">
                            Answer not found. Please rephrase your question.
                          </p>
                          <p className="text-sm text-zinc-500">
                            Best similarity: {(matchScore * 100).toFixed(0)}% (threshold: 30%)
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Preprocessing Details */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    Preprocessing Pipeline
                  </h2>
                  <button 
                    onClick={handleClear}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors flex items-center gap-1 text-sm"
                  >
                    <Trash2 className="w-4 h-4" /> Clear
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Clean Tokens */}
                  <div className="bg-[#0a0a0a] border border-zinc-800 rounded-2xl p-5">
                    <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-3">Final Tokens</h3>
                    <div className="flex flex-wrap gap-2">
                      {tokens.map((token, i) => (
                        <motion.span
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: i * 0.05 }}
                          key={`${token}-${i}`}
                          className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-lg text-sm font-mono"
                        >
                          {token}
                        </motion.span>
                      ))}
                    </div>
                  </div>

                  {/* Normalized String */}
                  <div className="bg-[#0a0a0a] border border-zinc-800 rounded-2xl p-5">
                    <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-3">Normalized Query</h3>
                    <p className="text-xl font-medium text-white tracking-tight">
                      {tokens.join(" ")}
                    </p>
                  </div>
                </div>

                {/* Pipeline Steps */}
                <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Terminal className="w-4 h-4 text-zinc-500" />
                    <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-widest">Pipeline Execution Log</h3>
                    <span className="text-xs text-zinc-600">(see browser console for details)</span>
                  </div>
                  <div className="space-y-2">
                    {logs.map((log, i) => (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        key={i}
                        className="flex items-center gap-3 text-sm"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                        <span className="text-indigo-400 font-mono w-40 shrink-0">{log.step}</span>
                        <span className="text-zinc-600 truncate">{log.output}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Card when no results */}
        {!tokens && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-8 text-center"
          >
            <Info className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-zinc-400 mb-2">How it works</h3>
            <p className="text-sm text-zinc-600 max-w-lg mx-auto">
              Type your question in any style - Hinglish, with typos, emojis, or polite fillers. 
              The engine will clean and normalize your query, then find the best matching answer 
              from the knowledge base.
            </p>
          </motion.div>
        )}

        {/* Academic Context Footer */}
        <footer className="mt-24 pt-12 border-t border-zinc-900 grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-4">
            <h4 className="font-semibold text-white">About the Project</h4>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Developed by a student of Symbiosis Institute of Technology (SIT), Nagpur. 
              This engine bridges the gap between informal student queries and 
              automated academic understanding.
            </p>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold text-white">Preprocessing Features</h4>
            <ul className="text-sm text-zinc-500 space-y-2">
              <li className="flex items-start gap-2">
                <div className="w-1 h-1 rounded-full bg-indigo-500 mt-2 shrink-0" />
                Hinglish to English translation
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1 h-1 rounded-full bg-indigo-500 mt-2 shrink-0" />
                Spelling mistake correction
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1 h-1 rounded-full bg-indigo-500 mt-2 shrink-0" />
                Emoji and noise removal
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1 h-1 rounded-full bg-indigo-500 mt-2 shrink-0" />
                Jaccard similarity matching
              </li>
            </ul>
          </div>
        </footer>
      </main>
    </div>
  );
}
