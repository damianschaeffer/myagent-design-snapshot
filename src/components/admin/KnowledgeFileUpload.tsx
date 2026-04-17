import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Upload, Loader2, Check, AlertCircle, FileText, File } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface KnowledgeFileUploadProps {
  agentId: string;
  onSuccess: () => void;
}

const ALLOWED_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const KnowledgeFileUpload = ({ agentId, onSuccess }: KnowledgeFileUploadProps) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF, TXT, MD, or Word document",
        variant: "destructive",
      });
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 10MB",
        variant: "destructive",
      });
      return;
    }

    setFile(selectedFile);
    if (!title) {
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const extractTextFromFile = async (file: File): Promise<string> => {
    if (file.type === "text/plain" || file.type === "text/markdown") {
      return await file.text();
    }

    // For PDFs and Word docs, we'll upload and let the backend handle extraction
    // For now, return a placeholder - in a full implementation, you'd use a PDF parsing library
    return `[Content from ${file.name} - ${file.type}]`;
  };

  const handleUpload = async () => {
    if (!file) {
      toast({ title: "Error", description: "Please select a file", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      // Upload file to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${agentId}/${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("agent-avatars") // Using existing bucket, ideally create a knowledge-docs bucket
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("agent-avatars")
        .getPublicUrl(fileName);

      // Extract text content
      const content = await extractTextFromFile(file);
      const wordCount = content.split(/\s+/).length;

      // Create knowledge doc
      const { error: insertError } = await supabase.from("knowledge_docs").insert([{
        agent_id: agentId,
        title: title || file.name,
        content,
        file_url: publicUrl,
        file_type: file.type,
        is_active: true,
      }]);

      if (insertError) throw insertError;

      setResult({
        success: true,
        message: `Uploaded "${title || file.name}" (${wordCount} words)`,
      });

      toast({
        title: "File Uploaded",
        description: `Knowledge doc "${title || file.name}" has been created.`,
      });

      // Reset form
      setFile(null);
      setTitle("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      onSuccess();

      setTimeout(() => {
        setIsOpen(false);
        setResult(null);
      }, 2000);

    } catch (error) {
      console.error("Upload error:", error);
      const message = error instanceof Error ? error.message : "Failed to upload file";
      setResult({ success: false, message });
      toast({ title: "Upload Failed", description: message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-6 text-xs px-2 gap-1">
          <Upload className="h-3 w-3" />
          File
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Document
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Select File</label>
            <div className="mt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
                disabled={isLoading}
              />
              <Button
                variant="outline"
                className="w-full h-20 border-dashed"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
              >
                {file ? (
                  <div className="flex items-center gap-2">
                    <FileText className="h-6 w-6" />
                    <div className="text-left">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <File className="h-6 w-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      Click to select file
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PDF, TXT, MD, DOC, DOCX (max 10MB)
                    </span>
                  </div>
                )}
              </Button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="mt-1"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="text-sm font-medium">Category</label>
            <Select value={category} onValueChange={setCategory} disabled={isLoading}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="faq">FAQ</SelectItem>
                <SelectItem value="product">Product</SelectItem>
                <SelectItem value="process">Process</SelectItem>
                <SelectItem value="objection">Objection Handling</SelectItem>
                <SelectItem value="preference">Customer Preference</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {result && (
            <div className={`p-3 rounded-lg flex items-start gap-2 ${result.success ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"}`}>
              {result.success ? <Check className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />}
              <span className="text-sm">{result.message}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={isLoading || !file}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default KnowledgeFileUpload;
