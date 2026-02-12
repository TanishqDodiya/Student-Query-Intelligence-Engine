## Project Summary
Student Query Intelligence Engine (SQIE) is an intelligent text preprocessing and Q&A system designed for academic contexts, specifically for students at Symbiosis Institute of Technology (SIT), Nagpur. It cleans and normalizes informal student queries—handling mixed Hinglish, emojis, spelling mistakes, and polite filler words—then matches them against a structured knowledge base to retrieve answers.

## Tech Stack
- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion (Animations)
- Lucide React (Icons)

## Architecture
- `src/lib/sqie.ts`: Core preprocessing logic including:
  - Hinglish-to-English normalization
  - Stopword removal
  - Spelling correction
  - Jaccard similarity matching
  - Preprocessing with detailed logging
- `src/app/page.tsx`: Interactive frontend with:
  - Question input and answer display
  - Real-time preprocessing visualization
  - Console logging for debugging/demo
- `public/data/`: Structured Q&A storage
  - `index.json`: Category and file manifest
  - `dsa/`, `os/`, `dbms/`: Subject-specific question files
  - One JSON file per question (e.g., `q1.json`)

## Data Storage Format
Each Q&A pair is stored in a separate JSON file:
```json
{
  "question": "what is stack in dsa",
  "answer": "A stack is a linear data structure..."
}
```

## User Preferences
- Clean, dark-themed UI with indigo accents
- Focus on academic context (SIT Nagpur)
- Modular preprocessing functions
- Detailed console logging for demonstration

## Project Guidelines
- Keep the preprocessing pipeline extensible for new slang or language patterns
- Maintain clear distinction between raw noisy input and cleaned tokens/strings
- Store each Q&A pair in its own file for easy management
- Use Jaccard similarity for question matching (30% threshold)

## Common Patterns
- Regular expressions for emoji and noise removal
- Mapping-based normalization for spelling and Hinglish phrases
- Filtering with sets for performance (stopwords)
- Fetch-based loading of Q&A pairs from public folder
