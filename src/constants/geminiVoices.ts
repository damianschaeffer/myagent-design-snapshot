export interface GeminiVoice {
  id: string;           // Gemini API voice ID
  name: string;         // Display name (now same as API ID)
  gender: "Male" | "Female" | "Neutral";
  style: string;
  description: string;
  tags: string[];
  previewUrl?: string;  // English audio preview URL
  previewUrlEs?: string; // Spanish audio preview URL
  hidden?: boolean;     // Hide from UI but keep in code
}

const BUCKET = "https://mpbiwfisywymkdjlwivg.supabase.co/storage/v1/object/public/voice-previews";

export const GEMINI_VOICES: GeminiVoice[] = [
  { id: "Puck", name: "Puck", gender: "Male", style: "Upbeat",
    description: "Upbeat and lively voice for engaging conversations",
    tags: ["Upbeat", "Lively", "Conversational"], previewUrl: `${BUCKET}/Puck-Voice.wav`, previewUrlEs: `${BUCKET}/Puck-Voice-es.wav` },
  { id: "Charon", name: "Charon", gender: "Male", style: "Informative",
    description: "Calm and professional voice for authoritative delivery",
    tags: ["Informative", "Professional", "Calm"], previewUrl: `${BUCKET}/Charon-Voice.wav`, previewUrlEs: `${BUCKET}/Charon-Voice-es.wav` },
  { id: "Kore", name: "Kore", gender: "Female", style: "Firm",
    description: "Strong and firm voice for clear, professional settings",
    tags: ["Firm", "Professional", "Clear"], previewUrl: `${BUCKET}/Kore-Voice.wav`, previewUrlEs: `${BUCKET}/Kore-Voice-es.wav` },
  { id: "Aoede", name: "Aoede", gender: "Female", style: "Breezy",
    description: "Relaxed and natural voice with expressive intonation",
    tags: ["Breezy", "Relaxed", "Expressive"], previewUrl: `${BUCKET}/Aoede-Voice.wav`, previewUrlEs: `${BUCKET}/Aoede-Voice-es.wav` },
  { id: "Zephyr", name: "Zephyr", gender: "Female", style: "Bright",
    description: "Bright and clear voice with energetic delivery",
    tags: ["Bright", "Clear", "Energetic"], previewUrl: `${BUCKET}/Zephyr-Voice.wav`, previewUrlEs: `${BUCKET}/Zephyr-Voice-es.wav` },
  { id: "Fenrir", name: "Fenrir", gender: "Male", style: "Excitable",
    description: "Passionate and energetic voice that builds excitement",
    tags: ["Excitable", "Passionate", "Energetic"], previewUrl: `${BUCKET}/Fenrir-Voice.wav`, previewUrlEs: `${BUCKET}/Fenrir-Voice-es.wav` },
  { id: "Leda", name: "Leda", gender: "Female", style: "Youthful",
    description: "Youthful and energetic voice with a fresh tone",
    tags: ["Youthful", "Energetic", "Fresh"], previewUrl: `${BUCKET}/Leda-Voice.wav`, previewUrlEs: `${BUCKET}/Leda-Voice-es.wav` },
  { id: "Orus", name: "Orus", gender: "Male", style: "Firm",
    description: "Calm and firm voice for steady, reliable delivery",
    tags: ["Firm", "Calm", "Steady"], previewUrl: `${BUCKET}/Orus-Voice.wav`, previewUrlEs: `${BUCKET}/Orus-Voice-es.wav` },
  { id: "Callirrhoe", name: "Callirrhoe", gender: "Female", style: "Easy-going",
    description: "Friendly and easy-going voice for approachable conversations",
    tags: ["Easy-going", "Friendly", "Warm"], previewUrl: `${BUCKET}/Callirrhoe-Voice.wav`, previewUrlEs: `${BUCKET}/Callirrhoe-Voice-es.wav` },
  { id: "Autonoe", name: "Autonoe", gender: "Female", style: "Bright",
    description: "Bright and cheerful voice with a positive tone",
    tags: ["Bright", "Cheerful", "Positive"], previewUrl: `${BUCKET}/Autonoe-Voice.wav`, previewUrlEs: `${BUCKET}/Autonoe-Voice-es.wav` },
  { id: "Enceladus", name: "Enceladus", gender: "Male", style: "Breathy",
    description: "Breathy and intimate voice for personal conversations",
    tags: ["Breathy", "Intimate", "Gentle"], previewUrl: `${BUCKET}/Enceladus-Voice.wav`, previewUrlEs: `${BUCKET}/Enceladus-Voice-es.wav` },
  { id: "Iapetus", name: "Iapetus", gender: "Male", style: "Clear",
    description: "Clear and clean voice for precise communication",
    tags: ["Clear", "Clean", "Precise"], previewUrl: `${BUCKET}/Iapetus-Voice.wav`, previewUrlEs: `${BUCKET}/Iapetus-Voice-es.wav` },
  { id: "Umbriel", name: "Umbriel", gender: "Male", style: "Easy-going",
    description: "Relaxed and easy-going voice for casual interactions",
    tags: ["Easy-going", "Relaxed", "Casual"], previewUrl: `${BUCKET}/Umbriel-Voice.wav`, previewUrlEs: `${BUCKET}/Umbriel-Voice-es.wav` },
  { id: "Algieba", name: "Algieba", gender: "Male", style: "Smooth",
    description: "Smooth and flowing voice for polished delivery",
    tags: ["Smooth", "Flowing", "Polished"], previewUrl: `${BUCKET}/Algieba-Voice.wav`, previewUrlEs: `${BUCKET}/Algieba-Voice-es.wav` },
  { id: "Despina", name: "Despina", gender: "Female", style: "Smooth",
    description: "Smooth and gentle voice for soothing conversations",
    tags: ["Smooth", "Gentle", "Soothing"], previewUrl: `${BUCKET}/Despina-Voice.wav`, previewUrlEs: `${BUCKET}/Despina-Voice-es.wav` },
  { id: "Erinome", name: "Erinome", gender: "Female", style: "Clear",
    description: "Clear and articulate voice for professional settings",
    tags: ["Clear", "Articulate", "Professional"], previewUrl: `${BUCKET}/Erinome-Voice.wav`, previewUrlEs: `${BUCKET}/Erinome-Voice-es.wav` },
  { id: "Algenib", name: "Algenib", gender: "Male", style: "Gravelly",
    description: "Gravelly and textured voice with character",
    tags: ["Gravelly", "Textured", "Bold"], previewUrl: `${BUCKET}/Algenib-Voice.wav`, previewUrlEs: `${BUCKET}/Algenib-Voice-es.wav` },
  { id: "Rasalgethi", name: "Rasalgethi", gender: "Male", style: "Informative",
    description: "Professional narrator voice for instructional content",
    tags: ["Informative", "Narrator", "Professional"], previewUrl: `${BUCKET}/Rasalgethi-Voice.wav`, previewUrlEs: `${BUCKET}/Rasalgethi-Voice-es.wav` },
  { id: "Laomedeia", name: "Laomedeia", gender: "Female", style: "Upbeat",
    description: "Upbeat and lively voice with positive energy",
    tags: ["Upbeat", "Lively", "Positive"], previewUrl: `${BUCKET}/Laomedeia-Voice.wav`, previewUrlEs: `${BUCKET}/Laomedeia-Voice-es.wav` },
  { id: "Achernar", name: "Achernar", gender: "Female", style: "Soft",
    description: "Soft and gentle voice for warm, calming delivery",
    tags: ["Soft", "Gentle", "Calming"], previewUrl: `${BUCKET}/Achernar-Voice.wav`, previewUrlEs: `${BUCKET}/Achernar-Voice-es.wav` },
  { id: "Alnilam", name: "Alnilam", gender: "Male", style: "Firm",
    description: "Firm and authoritative voice for decisive communication",
    tags: ["Firm", "Authoritative", "Decisive"], previewUrl: `${BUCKET}/Alnilam-Voice.wav`, previewUrlEs: `${BUCKET}/Alnilam-Voice-es.wav` },
  { id: "Schedar", name: "Schedar", gender: "Male", style: "Even",
    description: "Even and steady voice for balanced delivery",
    tags: ["Even", "Steady", "Balanced"], previewUrl: `${BUCKET}/Schedar-Voice.wav`, previewUrlEs: `${BUCKET}/Schedar-Voice-es.wav` },
  { id: "Gacrux", name: "Gacrux", gender: "Female", style: "Mature",
    description: "Mature and steady voice with gravitas",
    tags: ["Mature", "Steady", "Composed"], previewUrl: `${BUCKET}/Gacrux-Voice.wav`, previewUrlEs: `${BUCKET}/Gacrux-Voice-es.wav` },
  { id: "Pulcherrima", name: "Pulcherrima", gender: "Male", style: "Forward",
    description: "Forward and enterprising voice for dynamic content",
    tags: ["Forward", "Dynamic", "Bold"], previewUrl: `${BUCKET}/Pulcherrima-Voice.wav`, previewUrlEs: `${BUCKET}/Pulcherrima-Voice-es.wav` },
  { id: "Achird", name: "Achird", gender: "Male", style: "Friendly",
    description: "Friendly and approachable voice for warm interactions",
    tags: ["Friendly", "Approachable", "Warm"], previewUrl: `${BUCKET}/Achird-Voice.wav`, previewUrlEs: `${BUCKET}/Achird-Voice-es.wav` },
  { id: "Sulafat", name: "Sulafat", gender: "Female", style: "Warm",
    description: "Warm and inviting voice for engaging conversations",
    tags: ["Warm", "Inviting", "Engaging"], previewUrl: `${BUCKET}/Sulafat-Voice.wav`, previewUrlEs: `${BUCKET}/Sulafat-Voice-es.wav` },
  { id: "Vindemiatrix", name: "Vindemiatrix", gender: "Female", style: "Gentle",
    description: "Gentle and delicate voice for soft-spoken delivery",
    tags: ["Gentle", "Delicate", "Soft"], previewUrl: `${BUCKET}/Vindemiatrix-Voice.wav`, previewUrlEs: `${BUCKET}/Vindemiatrix-Voice-es.wav` },
  { id: "Sadachbia", name: "Sadachbia", gender: "Male", style: "Lively",
    description: "Lively and animated voice for enthusiastic delivery",
    tags: ["Lively", "Animated", "Enthusiastic"], previewUrl: `${BUCKET}/Sadachbia-Voice.wav`, previewUrlEs: `${BUCKET}/Sadachbia-Voice-es.wav` },
  { id: "Sadaltager", name: "Sadaltager", gender: "Male", style: "Knowledgeable",
    description: "Knowledgeable and composed voice for expert content",
    tags: ["Knowledgeable", "Composed", "Expert"], previewUrl: `${BUCKET}/Sadaltager-Voice.wav`, previewUrlEs: `${BUCKET}/Sadaltager-Voice-es.wav` },
  { id: "Zubenelgenubi", name: "Zubenelgenubi", gender: "Male", style: "Casual",
    description: "Casual and relaxed voice for informal conversations",
    tags: ["Casual", "Relaxed", "Informal"], previewUrl: `${BUCKET}/Zubenelgenubi-Voice.wav`, previewUrlEs: `${BUCKET}/Zubenelgenubi-Voice-es.wav` },
];

export const getVoiceById = (id: string) => {
  return GEMINI_VOICES.find(voice => voice.id === id);
};

export const getVisibleVoices = () => {
  return GEMINI_VOICES.filter(voice => !voice.hidden);
};

export const getVoicesByGender = (gender: "Male" | "Female" | "Neutral" | "All") => {
  const visibleVoices = getVisibleVoices();
  if (gender === "All") return visibleVoices;
  return visibleVoices.filter(voice => voice.gender === gender);
};

export const searchVoices = (query: string) => {
  const lowerQuery = query.toLowerCase();
  return getVisibleVoices().filter(voice => 
    voice.name.toLowerCase().includes(lowerQuery) ||
    voice.style.toLowerCase().includes(lowerQuery) ||
    voice.description.toLowerCase().includes(lowerQuery) ||
    voice.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
};
