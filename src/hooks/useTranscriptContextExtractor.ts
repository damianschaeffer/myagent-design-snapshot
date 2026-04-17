import { useCallback, useRef } from 'react';

// Word-to-digit mapping for spoken numbers
const WORD_TO_DIGIT: Record<string, string> = {
  'zero': '0', 'oh': '0', 'o': '0',
  'one': '1', 'won': '1',
  'two': '2', 'to': '2', 'too': '2',
  'three': '3',
  'four': '4', 'for': '4',
  'five': '5',
  'six': '6',
  'seven': '7',
  'eight': '8', 'ate': '8',
  'nine': '9',
};

// Convert spoken digits to numeric: "five five five one two three" -> "555123"
const normalizeSpokenDigits = (text: string): string => {
  let result = text.toLowerCase();
  // Replace word digits with numbers
  Object.entries(WORD_TO_DIGIT).forEach(([word, digit]) => {
    result = result.replace(new RegExp(`\\b${word}\\b`, 'g'), digit);
  });
  return result;
};

// More precise patterns to avoid false positives
const PATTERNS = {
  // Phone: Must be a clear 10-digit sequence, not partial
  // Matches: "555 123 4567", "555-123-4567", "5551234567", "(555) 123-4567"
  phone: /\b(?:\(?\d{3}\)?[-.\s,]*\d{3}[-.\s,]*\d{4})\b/g,
  
  // Email: standard email OR spoken format "steve at test dot com"
  // Also handles transcription quirks like "Steve attest.com" → steve@test.com
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
  
  // Spoken email: "steve at test dot com" or "steve attest.com" (transcription artifact)
  spokenEmail: /([a-zA-Z0-9._%+-]+)\s*(?:at|@)\s*([a-zA-Z0-9.-]+)\s*(?:dot|\.)\s*(com|net|org|edu|io|co)/gi,
  
  // Name after "my name is", "I'm", "this is", "call me" - capture FULL name (2-4 words)
  // Case-insensitive matching, but NOT if followed by @ or .com
  // CRITICAL: This pattern extracts the NAME AFTER the intro phrase, not the "my" word itself
  // BUG FIX #4: Updated to explicitly NOT match "I'm in the X business" patterns
  nameIntro: /(?:my name is|name's|call me)\s+([a-z]+(?:\s+[a-z]+){0,3})\b(?![@.])/i,
  
  // Separate pattern for "I'm X" that's more restrictive
  // Only matches if followed by punctuation or end, NOT by "in the" or business terms
  // BUG FIX #3: Exclude "I'm sorry" patterns - these are apologies, not names
  nameImPattern: /(?:i'm|i am|this is)\s+([a-z]+(?:\s+[a-z]+)?)\b(?!\s+(?:in\s+(?:the\s+)?|a\s+|an\s+|from\s+|at\s+|with\s+|looking\s+|calling\s+|interested\s+|sorry))(?![@.])/i,
  
  // Appointment: MUST have am/pm or explicit time indicator, not just bare numbers
  appointment: /(?:(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today)\s+)?(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.))/gi,
};

// BUG FIX #3 & #4: Words that should NOT be interpreted as names
// Includes apology phrases, business terms, and conversational fillers
const BUSINESS_TERMS_FILTER = [
  // Apology/conversational phrases (BUG FIX #3)
  'sorry', 'sorry i', 'i\'m sorry', 'excuse', 'excuse me', 'pardon', 'pardon me',
  'apologies', 'apologize', 'oops', 'whoops', 'wait', 'hold on', 'never mind',
  // Business-related terms (BUG FIX #4)
  'business', 'plumbing', 'plumber', 'real estate', 'realtor', 'company', 'industry',
  'contractor', 'construction', 'consulting', 'dental', 'dentist', 'medical', 'doctor',
  'lawyer', 'attorney', 'law', 'accounting', 'accountant', 'insurance', 'agent',
  'restaurant', 'cafe', 'salon', 'spa', 'gym', 'fitness', 'cleaning', 'landscaping',
  'hvac', 'heating', 'cooling', 'electrical', 'electrician', 'roofing', 'roofer',
  'pest', 'control', 'moving', 'storage', 'trucking', 'transport', 'auto', 'automotive',
  'mechanic', 'shop', 'store', 'retail', 'wholesale', 'e-commerce', 'online', 'digital',
  'marketing', 'advertising', 'agency', 'firm', 'practice', 'service', 'services'
];

/**
 * BUG FIX #4: Check if extracted name is actually a business-related term
 */
const isBusinessTerm = (name: string): boolean => {
  const lower = name.toLowerCase();
  return BUSINESS_TERMS_FILTER.some(term => lower.includes(term));
};

interface ExtractedContext {
  customer_name_demo?: string;
  customer_phone_demo?: string;
  customer_email_demo?: string;
  appointment_datetime_demo?: string;
  engagement_sentiment?: string;
  // Phase 2 specific fields
  client_business_type?: string;
  client_notes?: string;
}

// ============================================
// SEMANTIC SENTIMENT ANALYSIS
// ============================================

// NEUTRAL CONFIRMATIONS - Don't count these as positive sentiment
// They're just conversational acknowledgments, not emotional expressions
const NEUTRAL_CONFIRMATIONS = [
  'yes', 'yeah', 'yep', 'yup', 'sure', 'okay', 'ok', 'right', 'correct',
  'uh huh', 'mm hmm', 'alright', 'got it', 'understood', 'i see'
];

// TRUE POSITIVE - These indicate ACTUAL positive emotion
const TRUE_POSITIVE_KEYWORDS = [
  'love', 'amazing', 'fantastic', 'excited', 'wonderful', 'impressed',
  'delighted', 'thrilled', 'awesome', 'excellent', 'incredible', 'perfect',
  'happy', 'glad', 'pleased', 'grateful', 'thankful', 'appreciate',
  'great', 'thank you', 'thanks', 'thank', 'good', 'nice', 'helpful'
];

// TRUE NEGATIVE - These indicate ACTUAL negative emotion
const TRUE_NEGATIVE_KEYWORDS = [
  'frustrated', 'angry', 'disappointed', 'terrible', 'hate', 'awful',
  'annoyed', 'upset', 'worried', 'concerned', 'unhappy', 'miserable',
  'furious', 'irritated', 'disgusted', 'horrible'
];

// FACTUAL TERMS - These describe situations, not emotions
// "I have an issue" ≠ "I'm frustrated with this issue"
const FACTUAL_DESCRIPTORS = [
  'issue', 'problem', 'question', 'inquiry', 'need', 'want', 'looking for',
  'help', 'assistance', 'service', 'broken', 'not working', 'wrong'
];

/**
 * Detect sentiment from user message using semantic analysis
 * Only returns sentiment when there's clear EMOTIONAL signal
 * Filters out neutral confirmations and factual descriptions
 */
const detectSentiment = (text: string): string | null => {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);
  
  // Track matches for logging
  const positiveMatches: string[] = [];
  const negativeMatches: string[] = [];
  const neutralsFiltered: string[] = [];
  const factualsIgnored: string[] = [];
  
  // Check for neutral confirmations first - don't count these
  NEUTRAL_CONFIRMATIONS.forEach(phrase => {
    if (lower.includes(phrase)) {
      neutralsFiltered.push(phrase);
    }
  });
  
  // Check for factual descriptors - don't count as negative
  FACTUAL_DESCRIPTORS.forEach(term => {
    if (lower.includes(term)) {
      factualsIgnored.push(term);
    }
  });
  
  // Score TRUE positive keywords
  TRUE_POSITIVE_KEYWORDS.forEach(keyword => {
    if (lower.includes(keyword)) {
      positiveMatches.push(keyword);
    }
  });
  
  // Score TRUE negative keywords
  TRUE_NEGATIVE_KEYWORDS.forEach(keyword => {
    if (lower.includes(keyword)) {
      negativeMatches.push(keyword);
    }
  });
  
  // Log sentiment analysis for debugging
  console.log('[ContextExtractor] 🎯 SENTIMENT ANALYSIS:', {
    textAnalyzed: text,
    source: 'user_speech_only',
    positiveKeywordsFound: positiveMatches,
    negativeKeywordsFound: negativeMatches,
    neutralConfirmationsFiltered: neutralsFiltered,
    factualDescriptorsIgnored: factualsIgnored,
  });
  
  // Require ACTUAL emotional keywords, not just confirmations
  const positiveScore = positiveMatches.length;
  const negativeScore = negativeMatches.length;
  
  // Only return sentiment if there's clear emotional signal
  // (at least 1 true emotional keyword)
  if (positiveScore > negativeScore && positiveScore >= 1) {
    const result = 'Positive 😊';
    console.log('[ContextExtractor] 📊 SENTIMENT RESULT:', result);
    return result;
  } else if (negativeScore > positiveScore && negativeScore >= 1) {
    const result = 'Negative 😟';
    console.log('[ContextExtractor] 📊 SENTIMENT RESULT:', result);
    return result;
  }
  
  // Default to neutral if no clear emotional signal
  console.log('[ContextExtractor] 📊 SENTIMENT RESULT: Neutral (no clear emotional keywords)');
  return null;
};

// Check if a string looks like it contains email-related content
const looksLikeEmailContext = (text: string): boolean => {
  const lower = text.toLowerCase();
  return lower.includes('@') || 
         lower.includes(' at ') || 
         lower.includes('.com') || 
         lower.includes('.net') || 
         lower.includes('.org') ||
         lower.includes('dot com') ||
         lower.includes('email');
};

// Check if extracted name is actually part of an email
const isNameActuallyEmail = (name: string, fullText: string): boolean => {
  const lower = fullText.toLowerCase();
  const nameLower = name.toLowerCase();
  
  // If the text contains email indicators near the "name", it's probably an email
  const nameIndex = lower.indexOf(nameLower);
  if (nameIndex === -1) return false;
  
  // Check if there's @ or .com/.net/.org within 20 chars of the "name"
  const surroundingText = lower.substring(Math.max(0, nameIndex - 10), nameIndex + nameLower.length + 20);
  return surroundingText.includes('@') || 
         surroundingText.includes('.com') || 
         surroundingText.includes('.net') || 
         surroundingText.includes('.org') ||
         surroundingText.includes('at ') ||
         surroundingText.includes(' at');
};

// ============================================
// FIELD NORMALIZATION RULES (Best Practices)
// ============================================

/**
 * Normalize phone number to standard format
 * Handles 7-10+ digits, spoken digits, various separators
 * 7 digits: XXX-XXXX (local)
 * 10 digits: XXX-XXX-XXXX (US standard)
 * Other lengths: just format with dashes
 */
const normalizePhone = (raw: string): string | null => {
  // First normalize spoken digits
  let normalized = normalizeSpokenDigits(raw);
  // Extract only digits
  const digits = normalized.replace(/\D/g, '');
  
  // Accept 7+ digits as a valid phone number
  if (digits.length < 7) return null;
  
  // Format based on length
  if (digits.length === 10) {
    // US standard: XXX-XXX-XXXX
    return `${digits.slice(0,3)}-${digits.slice(3,6)}-${digits.slice(6)}`;
  } else if (digits.length === 7) {
    // Local format: XXX-XXXX
    return `${digits.slice(0,3)}-${digits.slice(3)}`;
  } else if (digits.length > 10) {
    // International or with country code: format as XXX-XXX-XXXX + extra
    return `${digits.slice(0,3)}-${digits.slice(3,6)}-${digits.slice(6)}`;
  } else {
    // 8-9 digits: format as best we can
    return digits.slice(0, digits.length - 4) + '-' + digits.slice(-4);
  }
};

/**
 * Clean up common artifacts from speech-to-text that appear at the start of email names
 * e.g., "it's david" -> "david", "s david" (from "it's") -> "david"
 */
const cleanEmailNameArtifacts = (namePart: string): string => {
  let cleaned = namePart.trim();
  
  // Remove leading "it's", "its", or orphaned "s" from "it's" transcription issues
  cleaned = cleaned.replace(/^(it'?s|its|s)\s+/i, '');
  
  // Remove any leading single character that looks like an artifact (s, a, i alone at start)
  cleaned = cleaned.replace(/^[sai]\s+(?=[a-z]{2,})/i, '');
  
  return cleaned.trim();
};

/**
 * Normalize email to standard format: lowercase, no spaces
 * Handles spoken formats like "john at gmail dot com" or "Mike Jones at test.com"
 */
const normalizeEmail = (raw: string): string | null => {
  let text = raw.toLowerCase().trim();
  
  // Pattern 0: Handle merged domain+TLD like "testcom" → "test.com"
  // "Mike Jones at testcom" → "mikejones@test.com"
  const mergedTldMatch = text.match(/([a-z]+(?:\s+[a-z]+)*)\s+(?:at|@)\s*([a-zA-Z]+)(com|net|org|edu|io|co)\b/i);
  if (mergedTldMatch) {
    const rawNamePart = mergedTldMatch[1];
    const cleanedName = cleanEmailNameArtifacts(rawNamePart);
    const namePart = cleanedName.replace(/\s+/g, '');
    const domain = mergedTldMatch[2];
    const tld = mergedTldMatch[3];
    const email = `${namePart}@${domain}.${tld}`;
    return email.replace(/\s+/g, '').toLowerCase();
  }
  
  // Pattern 1: Multi-word name + "at" + domain (e.g., "Mike Jones at test.com")
  // This creates email like "mikejones@test.com"
  const multiWordMatch = text.match(/([a-z]+(?:\s+[a-z]+)*)\s+(?:at|@)\s*([a-zA-Z0-9.-]+)\.(com|net|org|edu|io|co)/i);
  if (multiWordMatch) {
    const rawNamePart = multiWordMatch[1];
    const cleanedName = cleanEmailNameArtifacts(rawNamePart);
    const namePart = cleanedName.replace(/\s+/g, ''); // Remove spaces from name
    const email = `${namePart}@${multiWordMatch[2]}.${multiWordMatch[3]}`;
    return email.replace(/\s+/g, '').toLowerCase();
  }
  
  // Pattern 2: Standard spoken format: "john at gmail dot com"
  const spokenParts = text.match(/([a-zA-Z0-9._%+-]+)\s*(?:at|@)\s*([a-zA-Z0-9.-]+)\s*(?:dot|\.)\s*(com|net|org|edu|io|co)/i);
  if (spokenParts) {
    const cleanedName = cleanEmailNameArtifacts(spokenParts[1]);
    const email = `${cleanedName}@${spokenParts[2]}.${spokenParts[3]}`;
    return email.replace(/\s+/g, '').toLowerCase();
  }
  
  // Pattern 3: Handle transcription artifact: "Steve attest.com" → steve@test.com
  const artifactMatch = text.match(/([a-zA-Z0-9]+)\s+at([a-zA-Z0-9]+)\.(com|net|org|edu|io|co)/i);
  if (artifactMatch) {
    const cleanedName = cleanEmailNameArtifacts(artifactMatch[1]);
    const email = `${cleanedName}@${artifactMatch[2]}.${artifactMatch[3]}`;
    return email.replace(/\s+/g, '').toLowerCase();
  }
  
  // Pattern 4: Standard email - just clean and lowercase
  const standardMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (standardMatch) {
    let email = standardMatch[0].replace(/\s+/g, '').toLowerCase();
    // Clean up leading single-char artifacts like "sdavidsmith@" → "davidsmith@"
    email = email.replace(/^[sai](?=[a-z]{2,}@)/i, '');
    return email;
  }
  
  return null;
};

/**
 * Normalize name to proper case: "john doe" → "John Doe"
 */
const normalizeName = (raw: string): string => {
  return raw.trim()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

/**
 * Normalize date to standard format: MM/DD/YYYY
 * Handles spoken formats like "January 15th 2024"
 */
const normalizeDate = (raw: string): string => {
  const months: Record<string, string> = {
    january: '01', february: '02', march: '03', april: '04',
    may: '05', june: '06', july: '07', august: '08',
    september: '09', october: '10', november: '11', december: '12',
    jan: '01', feb: '02', mar: '03', apr: '04', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };
  
  let text = raw.toLowerCase().trim();
  
  // Try to parse "Month Day Year" format
  const monthDayYear = text.match(/([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\s*,?\s*(\d{4})/i);
  if (monthDayYear) {
    const month = months[monthDayYear[1].toLowerCase()] || '01';
    const day = monthDayYear[2].padStart(2, '0');
    return `${month}/${day}/${monthDayYear[3]}`;
  }
  
  // Return cleaned up original if no pattern matches
  return raw.trim();
};

/**
 * Normalize time to standard format: H:MM AM/PM
 */
const normalizeTime = (raw: string): string => {
  let text = raw.toLowerCase().trim();
  
  // Extract time components
  const timeMatch = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)/i);
  if (timeMatch) {
    const hour = timeMatch[1];
    const minutes = timeMatch[2] || '00';
    const period = timeMatch[3].replace(/\./g, '').toUpperCase();
    return `${hour}:${minutes} ${period}`;
  }
  
  return raw.trim();
};

/**
 * Normalize appointment (date + time combo)
 */
const normalizeAppointment = (raw: string): string => {
  // Try to extract and format time portion
  const timeMatch = raw.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.))/i);
  if (timeMatch) {
    return normalizeTime(timeMatch[0]);
  }
  return raw.trim();
};

// Export normalizers for use elsewhere
export const fieldNormalizers = {
  phone: normalizePhone,
  email: normalizeEmail,
  name: normalizeName,
  date: normalizeDate,
  time: normalizeTime,
  appointment: normalizeAppointment,
};

// Normalize spoken email to standard format (legacy, uses new normalizer)
const normalizeSpokenEmail = (text: string): string | null => {
  return normalizeEmail(text);
};

// Patterns that indicate user wants to proceed with the service
const TRANSITION_AFFIRMATIVE_PATTERNS = [
  /\b(?:yes|yeah|yep|yup|sure|definitely|absolutely|of course|sounds good|let's do it|i would|i'd love|sign me up)\b/i,
  /\b(?:i'm interested|i want|count me in|go ahead|please do)\b/i,
];

export const useTranscriptContextExtractor = (
  updateContextField: (key: string, value: string) => void,
  currentPhase: 'demo' | 'client',
  onTransitionToClient?: () => void
) => {
  // Track what we've already extracted to avoid duplicates
  const extractedRef = useRef<Map<string, string>>(new Map());
  // Track if we've seen the closing question from agent
  const seenClosingQuestionRef = useRef(false);
  // Track if we've already triggered transition
  const transitionTriggeredRef = useRef(false);
  
  const extractAndUpdate = useCallback((userMessage: string, agentMessage?: string) => {
    if (!userMessage || userMessage.length < 3) return;
    
    console.log('[ContextExtractor] 📝 Analyzing user message:', userMessage);
    
    const extracted: ExtractedContext = {};
    
    // 1. Extract phone number - try both numeric and spoken formats
    // First, normalize spoken digits to numeric
    const normalizedMessage = normalizeSpokenDigits(userMessage);
    console.log('[ContextExtractor] 📞 Normalized for phone:', normalizedMessage);
    
    // Try to find phone pattern in normalized message
    const phoneMatch = normalizedMessage.match(PATTERNS.phone);
    if (phoneMatch) {
      const digits = phoneMatch[0].replace(/\D/g, '');
      const phone = normalizePhone(phoneMatch[0]);
      if (phone) {
        extracted.customer_phone_demo = phone;
        console.log('[ContextExtractor] 📞 Found valid phone:', phone);
      }
    } else {
      // Fallback: look for any sequence of 7+ digits (possibly separated)
      const allDigits = normalizedMessage.replace(/[^0-9]/g, '');
      if (allDigits.length >= 7) {
        const phone = normalizePhone(allDigits);
        if (phone) {
          extracted.customer_phone_demo = phone;
          console.log('[ContextExtractor] 📞 Found phone from digits:', phone);
        }
      }
    }
    
    // 2. Extract email - try multiple formats
    const emailContext = looksLikeEmailContext(userMessage);
    if (emailContext) {
      const email = normalizeSpokenEmail(userMessage);
      if (email && email.includes('@') && email.includes('.')) {
        extracted.customer_email_demo = email;
        console.log('[ContextExtractor] 📧 Found email:', email);
      }
    }
    
    // 3. Extract name - but NOT if this looks like an email response
    if (!emailContext) {
      // BUG FIX #4: Try multiple patterns with validation
      let potentialName: string | null = null;
      
      // First try the explicit "my name is" pattern (most reliable)
      const nameMatch = userMessage.match(PATTERNS.nameIntro);
      if (nameMatch && nameMatch[1]) {
        potentialName = nameMatch[1].trim();
        console.log('[ContextExtractor] 🔍 Name extraction (nameIntro) - match:', potentialName);
      }
      
      // If that didn't work, try the "I'm X" pattern (more restrictive)
      if (!potentialName) {
        const imMatch = userMessage.match(PATTERNS.nameImPattern);
        if (imMatch && imMatch[1]) {
          potentialName = imMatch[1].trim();
          console.log('[ContextExtractor] 🔍 Name extraction (nameImPattern) - match:', potentialName);
        }
      }
      
      if (potentialName) {
        console.log('[ContextExtractor] 🔍 Potential name extracted:', potentialName);
        
        // BUG FIX #4: Skip if it's a business term (prevents "I'm in the plumbing business" -> "In The Plumbing Business")
        if (isBusinessTerm(potentialName)) {
          console.log('[ContextExtractor] ⏭️ Skipping name (business term detected):', potentialName);
        }
        // Verify this isn't actually part of an email
        else if (isNameActuallyEmail(potentialName, userMessage)) {
          console.log('[ContextExtractor] ⏭️ Skipping name (looks like email):', potentialName);
        }
        // BUG FIX #4: Skip if name starts with "in" or "in the" (common false positive)
        else if (/^in\s+(?:the\s+)?/i.test(potentialName)) {
          console.log('[ContextExtractor] ⏭️ Skipping name (starts with "in the"):', potentialName);
        }
        else {
          // Apply proper case normalization
          extracted.customer_name_demo = normalizeName(potentialName);
          console.log('[ContextExtractor] 👤 Found name:', extracted.customer_name_demo);
        }
      }
    }
    
    // 4. Extract appointment time - MUST have am/pm indicator
    const timeMatches = userMessage.match(PATTERNS.appointment);
    if (timeMatches) {
      const timeStr = timeMatches[0];
      // Verify it has am/pm (not just bare numbers from phone)
      if (/(?:am|pm|a\.m\.|p\.m\.)/i.test(timeStr)) {
        // Apply time normalization for consistent format
        extracted.appointment_datetime_demo = normalizeAppointment(timeStr);
        console.log('[ContextExtractor] 📅 Found appointment:', extracted.appointment_datetime_demo);
      }
    }
    
    // 5. Extract sentiment from user's expressed feelings
    const sentiment = detectSentiment(userMessage);
    if (sentiment) {
      extracted.engagement_sentiment = sentiment;
      console.log('[ContextExtractor] 😊 Found sentiment:', sentiment);
    }
    
    // 6. Detect email correction requests (e.g., "no S at the start", "remove the S")
    const emailCorrectionPattern = /(?:no|remove|without|not|wrong|has|have)\s*(?:an?\s*)?(?:the\s*)?(['"]?s['"]?|extra\s*letter|extra\s*character)\s*(?:at\s*(?:the\s*)?(?:start|beginning|front))?/i;
    if (emailCorrectionPattern.test(userMessage)) {
      const emailKey = currentPhase === 'demo' ? 'customer_email_demo' : 'client_email_real';
      const existingEmail = extractedRef.current.get(emailKey);
      if (existingEmail && /^[sai][a-z]+@/i.test(existingEmail)) {
        // Remove the leading single character
        const correctedEmail = existingEmail.replace(/^[sai](?=[a-z]+@)/i, '');
        console.log('[ContextExtractor] 🔧 Correcting email:', existingEmail, '→', correctedEmail);
        extracted.customer_email_demo = correctedEmail;
      }
    }
    
    // 7. PHASE TRANSITION DETECTION - Trigger when user agrees to service after closing question
    // OR when agent starts asking Phase 2 questions (business type, special notes, etc.)
    if (currentPhase === 'demo' && onTransitionToClient && !transitionTriggeredRef.current) {
      // Check if agent message contains closing question about handling customer calls
      if (agentMessage) {
        const closingQuestionPattern = /(?:handling\s+your\s+(?:customer|business)\s+calls|start\s+answering.*calls|handle.*calls.*for\s+you|would\s+you\s+like\s+me\s+to\s+(?:handle|answer))/i;
        if (closingQuestionPattern.test(agentMessage)) {
          seenClosingQuestionRef.current = true;
          console.log('[ContextExtractor] 🎯 Detected closing question from agent');
        }
        
        // ALSO detect Phase 2 questions - if agent asks about business type, we're in Phase 2
        const phase2QuestionPatterns = [
          /what\s+(?:type|kind)\s+of\s+business/i,
          /what\s+business\s+(?:are\s+you|do\s+you)/i,
          /tell\s+me\s+about\s+your\s+business/i,
          /what\s+(?:industry|field)/i,
          /what\s+do\s+you\s+do/i,
          /note\s+anything\s+(?:specifically|special)/i,
          /anything\s+(?:else|special)\s+(?:i|we)\s+should\s+(?:know|note)/i,
          /getting\s+started/i, // "next step of getting started"
        ];
        
        const isPhase2Question = phase2QuestionPatterns.some(p => p.test(agentMessage));
        if (isPhase2Question) {
          console.log('[ContextExtractor] 🔄 AGENT ASKING PHASE 2 QUESTION - Auto-transitioning!');
          transitionTriggeredRef.current = true;
          onTransitionToClient();
        }
      }
      
      // If we've seen closing question and user gives affirmative response, trigger transition
      if (seenClosingQuestionRef.current) {
        const isAffirmative = TRANSITION_AFFIRMATIVE_PATTERNS.some(p => p.test(userMessage));
        if (isAffirmative) {
          console.log('[ContextExtractor] 🔄 USER AGREED - Triggering phase transition!');
          transitionTriggeredRef.current = true;
          onTransitionToClient();
        }
      }
    }
    
    // Phase 2 specific extractions - business type and notes
    if (currentPhase === 'client') {
      // Extract business type from phrases like "consulting business", "dental practice", "real estate"
      const businessTypePatterns = [
        /(?:(?:i\s+(?:have|own|run|operate)\s+(?:a|an)\s+)|(?:it's\s+(?:a|an)\s+)|(?:we're\s+(?:a|an)\s+)|(?:my\s+))?([a-z]+(?:\s+[a-z]+){0,2})\s+(?:business|company|firm|practice|agency|shop|store|service|services)/i,
        /(?:i'm\s+in\s+(?:the\s+)?|we're\s+in\s+(?:the\s+)?|we\s+do\s+)([a-z]+(?:\s+[a-z]+){0,2})/i,
        /^([a-z]+(?:\s+[a-z]+){0,2})\s*$/i, // Simple answer like "consulting" or "real estate"
      ];
      
      for (const pattern of businessTypePatterns) {
        const bizMatch = userMessage.match(pattern);
        if (bizMatch && bizMatch[1]) {
          const bizType = normalizeName(bizMatch[1].trim());
          if (bizType.length >= 3 && !bizType.match(/^(yes|no|yeah|sure|okay|um|uh)$/i)) {
            extracted.client_business_type = bizType;
            console.log('[ContextExtractor] 🏢 Found business type:', bizType);
            break;
          }
        }
      }
      
      // Extract notes from longer responses that aren't fitting other patterns
      if (!extracted.client_business_type && !extracted.customer_name_demo && 
          !extracted.customer_email_demo && userMessage.length > 20) {
        // This might be notes/special instructions
        extracted.client_notes = userMessage.trim();
        console.log('[ContextExtractor] 📝 Found notes:', extracted.client_notes);
      }
    }
    
    // Update context fields - don't overwrite with worse values
    // ========== FIELD KEY MAPPING ==========
    // Maps extractor's internal keys to database-driven product_context_fields keys
    // This bridges the gap between regex extraction and the database schema
    const fieldMapping: Record<string, string> = {
      // Demo phase extractions → database field keys
      customer_name_demo: 'full_name',
      customer_phone_demo: 'preferred_contact', // Phone goes to contact preference
      customer_email_demo: 'preferred_contact', // Email also goes to contact preference (will be overwritten if both exist)
      appointment_datetime_demo: 'appointment_datetime', // Not in current schema but kept for compatibility
      engagement_sentiment: 'engagement_sentiment', // Sentiment tracking
      // Client phase extractions → database field keys
      client_business_type: 'business_type',
      client_notes: 'current_challenge', // Notes often describe challenges
      // Direct mappings (if extractor uses these directly)
      full_name: 'full_name',
      business_name: 'business_name',
      business_type: 'business_type',
      current_challenge: 'current_challenge',
      call_volume: 'call_volume',
      preferred_contact: 'preferred_contact',
    };
    
    Object.entries(extracted).forEach(([key, value]) => {
      if (!value) return;
      
      const contextKey = fieldMapping[key] || key;
      const existingValue = extractedRef.current.get(contextKey);
      
      // Sentiment should always update to reflect most recent user feeling
      const isSentiment = contextKey === 'engagement_sentiment';
      
      // Only update if:
      // 1. No existing value, OR
      // 2. New value is meaningfully different (not just a partial match), OR
      // 3. It's sentiment (always update with latest)
      const shouldUpdate = !existingValue || 
        isSentiment ||
        (existingValue !== value && !existingValue.includes(value) && !value.includes(existingValue));
      
      if (shouldUpdate) {
        extractedRef.current.set(contextKey, value);
        console.log('[ContextExtractor] ✅ UPDATING context:', contextKey, '=', value);
        updateContextField(contextKey, value);
      } else {
        console.log('[ContextExtractor] ⏭️ Skipping (already have):', contextKey, '=', existingValue);
      }
    });
  }, [updateContextField, currentPhase, onTransitionToClient]);
  
  // Reset extracted values (call when starting new conversation)
  const reset = useCallback(() => {
    extractedRef.current.clear();
    seenClosingQuestionRef.current = false;
    transitionTriggeredRef.current = false;
    console.log('[ContextExtractor] 🔄 Reset extracted context');
  }, []);
  
  return { extractAndUpdate, reset };
};
