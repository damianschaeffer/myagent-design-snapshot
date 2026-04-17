import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoSrc?: string;
  title?: string;
}

export const VideoModal = ({ isOpen, onClose, videoSrc, title = "Demo Video" }: VideoModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl w-full p-0 overflow-hidden bg-background/95 backdrop-blur-xl border-primary/20">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="text-lg">{title}</DialogTitle>
        </DialogHeader>
        <div className="p-4 pt-2">
          <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
            {videoSrc ? (
              <video
                autoPlay
                controls
                className="w-full h-full object-contain"
                src={videoSrc}
              >
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                Video not available
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VideoModal;
