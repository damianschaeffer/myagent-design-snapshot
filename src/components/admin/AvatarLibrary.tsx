import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Upload, Loader2, Images } from "lucide-react";
import { cn } from "@/lib/utils";

// Agent-specific avatars (matched to agent names/roles)
const AGENT_AVATAR_DATA: { path: string; gender: 'male' | 'female'; label: string }[] = [
  { path: '/avatars/agent-sophia.png', gender: 'female', label: 'Sophia' },
  { path: '/avatars/agent-ava.png', gender: 'female', label: 'Ava' },
  { path: '/avatars/agent-kim.png', gender: 'female', label: 'Kim' },
  { path: '/avatars/agent-michael.png', gender: 'male', label: 'Michael' },
  { path: '/avatars/agent-marcus.png', gender: 'male', label: 'Marcus' },
  { path: '/avatars/agent-leo.png', gender: 'male', label: 'Leo' },
  { path: '/avatars/agent-aisha.png', gender: 'female', label: 'Aisha' },
  { path: '/avatars/agent-amara.png', gender: 'female', label: 'Amara' },
  { path: '/avatars/agent-ben.png', gender: 'male', label: 'Ben' },
  { path: '/avatars/agent-caleb.png', gender: 'male', label: 'Caleb' },
  { path: '/avatars/agent-chloe.png', gender: 'female', label: 'Chloe' },
  { path: '/avatars/agent-clara.png', gender: 'female', label: 'Clara' },
  { path: '/avatars/agent-daniel.png', gender: 'male', label: 'Daniel' },
  { path: '/avatars/agent-dante.png', gender: 'male', label: 'Dante' },
  { path: '/avatars/agent-derek.png', gender: 'male', label: 'Derek' },
  { path: '/avatars/agent-dr-aris.png', gender: 'male', label: 'Dr. Aris' },
  { path: '/avatars/agent-elara.png', gender: 'female', label: 'Elara' },
  { path: '/avatars/agent-elena.png', gender: 'female', label: 'Elena' },
  { path: '/avatars/agent-elias.png', gender: 'male', label: 'Elias' },
  { path: '/avatars/agent-eva.png', gender: 'female', label: 'Eva' },
  { path: '/avatars/agent-felix.png', gender: 'male', label: 'Felix' },
  { path: '/avatars/agent-freya.png', gender: 'female', label: 'Freya' },
  { path: '/avatars/agent-grace.png', gender: 'female', label: 'Grace' },
  { path: '/avatars/agent-hannah.png', gender: 'female', label: 'Hannah' },
  { path: '/avatars/agent-isla.png', gender: 'female', label: 'Isla' },
  { path: '/avatars/agent-james.png', gender: 'male', label: 'James' },
  { path: '/avatars/agent-jaxon.png', gender: 'male', label: 'Jaxon' },
  { path: '/avatars/agent-julian.png', gender: 'male', label: 'Julian' },
  { path: '/avatars/agent-kai.png', gender: 'male', label: 'Kai' },
  { path: '/avatars/agent-liam.png', gender: 'male', label: 'Liam' },
  { path: '/avatars/agent-lily.png', gender: 'female', label: 'Lily' },
  { path: '/avatars/agent-luca.png', gender: 'male', label: 'Luca' },
  { path: '/avatars/agent-max.png', gender: 'male', label: 'Max' },
  { path: '/avatars/agent-maya.png', gender: 'female', label: 'Maya' },
  { path: '/avatars/agent-mike.png', gender: 'male', label: 'Mike' },
  { path: '/avatars/agent-nia.png', gender: 'female', label: 'Nia' },
  { path: '/avatars/agent-nina.png', gender: 'female', label: 'Nina' },
  { path: '/avatars/agent-noah.png', gender: 'male', label: 'Noah' },
  { path: '/avatars/agent-olivia.png', gender: 'female', label: 'Olivia' },
  { path: '/avatars/agent-owen.png', gender: 'male', label: 'Owen' },
  { path: '/avatars/agent-priya.png', gender: 'female', label: 'Priya' },
  { path: '/avatars/agent-raj.png', gender: 'male', label: 'Raj' },
  { path: '/avatars/agent-robert.png', gender: 'male', label: 'Robert' },
  { path: '/avatars/agent-ruby.png', gender: 'female', label: 'Ruby' },
  { path: '/avatars/agent-sam.png', gender: 'male', label: 'Sam' },
  { path: '/avatars/agent-sarah.png', gender: 'female', label: 'Sarah' },
  { path: '/avatars/agent-silas.png', gender: 'male', label: 'Silas' },
  { path: '/avatars/agent-sofia.png', gender: 'female', label: 'Sofia' },
  { path: '/avatars/agent-sophie.png', gender: 'female', label: 'Sophie' },
  { path: '/avatars/agent-stella.png', gender: 'female', label: 'Stella' },
  { path: '/avatars/agent-victor.png', gender: 'male', label: 'Victor' },
  { path: '/avatars/agent-william.png', gender: 'male', label: 'William' },
  { path: '/avatars/agent-zoe.png', gender: 'female', label: 'Zoe' },
  // 25 NEW additional avatars
  { path: '/avatars/agent-zara.png', gender: 'female', label: 'Zara' },
  { path: '/avatars/agent-ryan.png', gender: 'male', label: 'Ryan' },
  { path: '/avatars/agent-carmen.png', gender: 'female', label: 'Carmen' },
  { path: '/avatars/agent-ethan.png', gender: 'male', label: 'Ethan' },
  { path: '/avatars/agent-anaya.png', gender: 'female', label: 'Anaya' },
  { path: '/avatars/agent-omar.png', gender: 'male', label: 'Omar' },
  { path: '/avatars/agent-mei.png', gender: 'female', label: 'Mei' },
  { path: '/avatars/agent-jordan.png', gender: 'male', label: 'Jordan' },
  { path: '/avatars/agent-fiona.png', gender: 'female', label: 'Fiona' },
  { path: '/avatars/agent-marco.png', gender: 'male', label: 'Marco' },
  { path: '/avatars/agent-jasmine.png', gender: 'female', label: 'Jasmine' },
  { path: '/avatars/agent-lars.png', gender: 'male', label: 'Lars' },
  { path: '/avatars/agent-hana.png', gender: 'female', label: 'Hana' },
  { path: '/avatars/agent-diego.png', gender: 'male', label: 'Diego' },
  { path: '/avatars/agent-tiana.png', gender: 'female', label: 'Tiana' },
  { path: '/avatars/agent-cole.png', gender: 'male', label: 'Cole' },
  { path: '/avatars/agent-yuki.png', gender: 'female', label: 'Yuki' },
  { path: '/avatars/agent-arjun.png', gender: 'male', label: 'Arjun' },
  { path: '/avatars/agent-brooke.png', gender: 'female', label: 'Brooke' },
  { path: '/avatars/agent-miles.png', gender: 'male', label: 'Miles' },
  { path: '/avatars/agent-luna.png', gender: 'female', label: 'Luna' },
  { path: '/avatars/agent-connor.png', gender: 'male', label: 'Connor' },
  { path: '/avatars/agent-ada.png', gender: 'female', label: 'Ada' },
  { path: '/avatars/agent-lucas.png', gender: 'male', label: 'Lucas' },
  { path: '/avatars/agent-natalie.png', gender: 'female', label: 'Natalie' },
];

// Generic numbered avatars
const GENERIC_AVATAR_DATA: { path: string; gender: 'male' | 'female' }[] = [
  { path: '/avatars/avatar-01.png', gender: 'female' },
  { path: '/avatars/avatar-02.png', gender: 'male' },
  { path: '/avatars/avatar-03.png', gender: 'female' },
  { path: '/avatars/avatar-04.png', gender: 'male' },
  { path: '/avatars/avatar-05.png', gender: 'female' },
  { path: '/avatars/avatar-06.png', gender: 'male' },
  { path: '/avatars/avatar-07.png', gender: 'female' },
  { path: '/avatars/avatar-08.png', gender: 'male' },
  { path: '/avatars/avatar-09.png', gender: 'male' },
  { path: '/avatars/avatar-10.png', gender: 'male' },
  { path: '/avatars/avatar-11.png', gender: 'female' },
  { path: '/avatars/avatar-12.png', gender: 'male' },
  { path: '/avatars/avatar-13.png', gender: 'male' },
  { path: '/avatars/avatar-14.png', gender: 'male' },
  { path: '/avatars/avatar-15.png', gender: 'male' },
  { path: '/avatars/avatar-16.png', gender: 'male' },
  { path: '/avatars/avatar-17.png', gender: 'female' },
  { path: '/avatars/avatar-18.png', gender: 'male' },
  { path: '/avatars/avatar-19.png', gender: 'female' },
  { path: '/avatars/avatar-20.png', gender: 'male' },
];

// Combined: agent avatars first, then generic
const AVATAR_DATA: { path: string; gender: 'male' | 'female'; label?: string }[] = [
  ...AGENT_AVATAR_DATA,
  ...GENERIC_AVATAR_DATA.map(a => ({ ...a, label: undefined })),
];

type GenderFilter = 'all' | 'male' | 'female';

interface AvatarLibraryProps {
  selectedAvatar: string | null;
  onSelectAvatar: (avatarUrl: string) => void;
  onUploadFile?: (file: File, gender: 'male' | 'female') => Promise<void>;
  onDirectUpload?: (file: File) => void;
  isUploading?: boolean;
}

export const AvatarLibrary = ({ 
  selectedAvatar, 
  onSelectAvatar, 
  onUploadFile,
  onDirectUpload,
  isUploading = false
}: AvatarLibraryProps) => {
  const [scrollPosition, setScrollPosition] = useState(0);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [showGenderSelect, setShowGenderSelect] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const scrollAmount = 400;

  const filteredAvatars = AVATAR_DATA.filter(avatar => 
    genderFilter === 'all' || avatar.gender === genderFilter
  );

  const handleScrollLeft = () => {
    const container = document.getElementById('avatar-scroll-container');
    if (container) {
      const newPosition = Math.max(0, scrollPosition - scrollAmount);
      container.scrollTo({ left: newPosition, behavior: 'smooth' });
      setScrollPosition(newPosition);
    }
  };

  const handleScrollRight = () => {
    const container = document.getElementById('avatar-scroll-container');
    if (container) {
      const maxScroll = container.scrollWidth - container.clientWidth;
      const newPosition = Math.min(maxScroll, scrollPosition + scrollAmount);
      container.scrollTo({ left: newPosition, behavior: 'smooth' });
      setScrollPosition(newPosition);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (onDirectUpload) {
        // Direct upload mode - just use the file as avatar immediately
        const url = URL.createObjectURL(file);
        onSelectAvatar(url);
      } else if (onUploadFile) {
        setPendingFile(file);
        setShowGenderSelect(true);
      }
    }
    // Reset input so the same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleGenderSelect = async (gender: 'male' | 'female') => {
    if (pendingFile && onUploadFile) {
      setShowGenderSelect(false);
      await onUploadFile(pendingFile, gender);
      setPendingFile(null);
    }
  };

  const handleCancelUpload = () => {
    setShowGenderSelect(false);
    setPendingFile(null);
  };

  // Drag and drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onUploadFile && e.dataTransfer.types.includes('Files')) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set dragging to false if we're leaving the drop zone entirely
    if (dropZoneRef.current && !dropZoneRef.current.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (!onUploadFile) return;
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
      if (validTypes.includes(file.type)) {
        setPendingFile(file);
        setShowGenderSelect(true);
      }
    }
  };

  return (
    <div className="space-y-2">
      {/* Header with Gender Filter and Upload */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div 
            className="p-1 rounded-md"
            style={{ background: 'hsl(var(--foreground) / 0.8)' }}
          >
            <Images className="w-3.5 h-3.5 text-white" />
          </div>
          <h3 className="text-xs font-bold text-foreground">Avatar Library</h3>
          {/* Gender Filter Pills */}
          <div className="flex items-center bg-muted/50 rounded-full p-0.5">
            <button
              onClick={() => { setGenderFilter('all'); setScrollPosition(0); }}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full transition-all",
                genderFilter === 'all' 
                  ? "bg-foreground/80 text-white shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All
            </button>
            <button
              onClick={() => { setGenderFilter('female'); setScrollPosition(0); }}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full transition-all",
                genderFilter === 'female' 
                  ? "bg-foreground/80 text-white shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Female
            </button>
            <button
              onClick={() => { setGenderFilter('male'); setScrollPosition(0); }}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full transition-all",
                genderFilter === 'male' 
                  ? "bg-foreground/80 text-white shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Male
            </button>
          </div>
        </div>
      <>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
          />
          <button
            onClick={handleUploadClick}
            disabled={isUploading}
            className="h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1 transition-all border flex-shrink-0 bg-muted border-border text-muted-foreground hover:border-primary/50"
          >
            {isUploading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Upload className="w-3 h-3" />
            )}
            {isUploading ? "..." : "Upload"}
          </button>
        </>
      </div>

      {/* Gender Selection Modal for Uploads */}
      {showGenderSelect && pendingFile && (
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg border border-border animate-in fade-in slide-in-from-top-1">
          <img 
            src={URL.createObjectURL(pendingFile)} 
            alt="Preview" 
            className="w-10 h-10 rounded-full object-cover ring-2 ring-border"
          />
          <span className="text-xs text-muted-foreground flex-1 truncate">
            Classify avatar:
          </span>
          <button
            onClick={() => handleGenderSelect('female')}
            className="px-3 py-1.5 text-xs font-medium rounded-full bg-foreground/80 text-white hover:bg-foreground/90 transition-colors"
          >
            Female
          </button>
          <button
            onClick={() => handleGenderSelect('male')}
            className="px-3 py-1.5 text-xs font-medium rounded-full bg-foreground/80 text-white hover:bg-foreground/90 transition-colors"
          >
            Male
          </button>
          <button
            onClick={handleCancelUpload}
            className="px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            ✕
          </button>
        </div>
      )}
      
      {/* Carousel Container - Drop Zone */}
      <div 
        ref={dropZoneRef}
        className={cn(
          "relative rounded-xl transition-all duration-300",
          isDragging && "ring-2 ring-primary ring-offset-2 bg-primary/5"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* Drag overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-primary/10 backdrop-blur-sm rounded-xl border-2 border-dashed border-primary animate-pulse">
            <div className="flex flex-col items-center gap-2 text-primary">
              <Upload className="w-8 h-8" />
              <span className="text-sm font-medium">Drop your avatar here</span>
            </div>
          </div>
        )}
        
        {/* Left Arrow */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 bg-background/80 backdrop-blur-sm shadow-md hover:bg-background"
          onClick={handleScrollLeft}
          disabled={scrollPosition === 0}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        {/* Scrollable Avatar Grid */}
        <div
          id="avatar-scroll-container"
          className="flex gap-2 overflow-x-hidden scroll-smooth px-8"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {filteredAvatars.map((avatar) => (
            <div key={avatar.path} className="flex-shrink-0 flex flex-col items-center gap-0.5">
              <button
                onClick={() => onSelectAvatar(avatar.path)}
                className={cn(
                  "rounded-full transition-all hover:scale-105",
                  selectedAvatar === avatar.path
                    ? "ring-3 ring-primary shadow-lg"
                    : "ring-1 ring-border hover:ring-primary/50"
                )}
              >
                <img
                  src={avatar.path}
                  alt={avatar.label || "Avatar option"}
                  className="w-14 h-14 rounded-full object-cover"
                />
              </button>
              {avatar.label && (
                <span className="text-[9px] text-muted-foreground truncate max-w-[56px] text-center leading-tight">{avatar.label}</span>
              )}
            </div>
          ))}
        </div>

        {/* Right Arrow */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 bg-background/80 backdrop-blur-sm shadow-md hover:bg-background"
          onClick={handleScrollRight}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Scroll Progress Bar */}
      <div className="h-0.5 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary transition-all duration-300"
          style={{ 
            width: `${Math.min(100, (scrollPosition / Math.max(1, filteredAvatars.length * 64 - 400)) * 100)}%` 
          }}
        />
      </div>
    </div>
  );
};
