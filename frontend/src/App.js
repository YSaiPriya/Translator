import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Textarea } from "./components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Badge } from "./components/ui/badge";
import { Separator } from "./components/ui/separator";
import { ScrollArea } from "./components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { 
  Mic, 
  MicOff, 
  Volume2, 
  Copy, 
  RotateCcw, 
  History, 
  Upload,
  Download,
  Trash2,
  Languages,
  ArrowRightLeft,
  Loader2
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [text, setText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("en");
  const [targetLanguage, setTargetLanguage] = useState("es");
  const [languages, setLanguages] = useState([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [translationHistory, setTranslationHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Fetch languages on component mount
  useEffect(() => {
    fetchLanguages();
    fetchTranslationHistory();
  }, []);

  const fetchLanguages = async () => {
    try {
      const response = await axios.get(`${API}/languages`);
      setLanguages(response.data.languages);
    } catch (error) {
      console.error("Failed to fetch languages:", error);
      toast.error("Failed to load languages");
    }
  };

  const fetchTranslationHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const response = await axios.get(`${API}/translation-history`);
      setTranslationHistory(response.data);
    } catch (error) {
      console.error("Failed to fetch translation history:", error);
      toast.error("Failed to load translation history");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const translateText = async () => {
    if (!text.trim()) {
      toast.error("Please enter text to translate");
      return;
    }

    setIsTranslating(true);
    try {
      const response = await axios.post(`${API}/translate`, {
        text: text,
        source_language: sourceLanguage,
        target_language: targetLanguage
      });
      
      setTranslatedText(response.data.translated_text);
      fetchTranslationHistory(); // Refresh history
      toast.success("Translation completed!");
    } catch (error) {
      console.error("Translation failed:", error);
      toast.error("Translation failed. Please try again.");
      setTranslatedText("");
    } finally {
      setIsTranslating(false);
    }
  };

  const swapLanguages = () => {
    const tempLang = sourceLanguage;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(tempLang);
    
    const tempText = text;
    setText(translatedText);
    setTranslatedText(tempText);
  };

  const copyToClipboard = (textToCopy) => {
    navigator.clipboard.writeText(textToCopy);
    toast.success("Copied to clipboard!");
  };

  const clearAll = () => {
    setText("");
    setTranslatedText("");
    setAudioUrl(null);
    toast.success("Cleared all text");
  };

  const clearHistory = async () => {
    try {
      await axios.delete(`${API}/translation-history`);
      setTranslationHistory([]);
      toast.success("Translation history cleared");
    } catch (error) {
      console.error("Failed to clear history:", error);
      toast.error("Failed to clear history");
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        
        // Here you would typically send the audio to a speech-to-text service
        // For now, we'll show a placeholder message
        toast.info("Audio recorded! Speech-to-text functionality will be implemented with additional APIs.");
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      toast.success("Recording started");
    } catch (error) {
      console.error("Failed to start recording:", error);
      toast.error("Failed to start recording. Please check microphone permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      toast.success("Recording stopped");
    }
  };

  const speakText = (textToSpeak) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // Try to set the language for better pronunciation
      const targetLang = targetLanguage === 'zh' ? 'zh-CN' : targetLanguage;
      utterance.lang = targetLang;
      
      speechSynthesis.speak(utterance);
      toast.success("Playing audio");
    } else {
      toast.error("Text-to-speech not supported in your browser");
    }
  };

  const loadHistoryItem = (item) => {
    setText(item.original_text);
    setTranslatedText(item.translated_text);
    setSourceLanguage(item.source_language);
    setTargetLanguage(item.target_language);
    toast.success("History item loaded");
  };

  const getLanguageName = (code) => {
    const lang = languages.find(l => l.code === code);
    return lang ? lang.name : code;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-xl">
                <Languages className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                  Universal Translator
                </h1>
                <p className="text-sm text-gray-500">Translate text and audio between any languages</p>
              </div>
            </div>
            <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
              AI Powered
            </Badge>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <Tabs defaultValue="translate" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="translate" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Translate
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="translate" className="space-y-6">
            {/* Language Selection */}
            <Card className="shadow-lg border-0 bg-white/60 backdrop-blur-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Languages className="h-5 w-5 text-blue-600" />
                  Language Selection
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-1 w-full">
                    <label className="text-sm font-medium text-gray-700 mb-2 block">From</label>
                    <Select value={sourceLanguage} onValueChange={setSourceLanguage}>
                      <SelectTrigger className="bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={swapLanguages}
                    className="mt-6 shrink-0 hover:bg-blue-50 hover:border-blue-200"
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                  </Button>
                  
                  <div className="flex-1 w-full">
                    <label className="text-sm font-medium text-gray-700 mb-2 block">To</label>
                    <Select value={targetLanguage} onValueChange={setTargetLanguage}>
                      <SelectTrigger className="bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Translation Interface */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Input Section */}
              <Card className="shadow-lg border-0 bg-white/60 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Input Text</CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    From: <Badge variant="outline">{getLanguageName(sourceLanguage)}</Badge>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Enter text to translate..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="min-h-[200px] resize-none bg-white"
                  />
                  
                  {/* Audio Controls */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={isRecording ? "destructive" : "outline"}
                      size="sm"
                      onClick={isRecording ? stopRecording : startRecording}
                      className="flex items-center gap-2"
                    >
                      {isRecording ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          Stop Recording
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          Record Audio
                        </>
                      )}
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearAll}
                      className="flex items-center gap-2"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Clear
                    </Button>
                  </div>

                  {audioUrl && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-700 mb-2">Recorded Audio:</p>
                      <audio controls src={audioUrl} className="w-full" />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Output Section */}
              <Card className="shadow-lg border-0 bg-white/60 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Translation</CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    To: <Badge variant="outline">{getLanguageName(targetLanguage)}</Badge>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Translation will appear here..."
                    value={translatedText}
                    readOnly
                    className="min-h-[200px] resize-none bg-gray-50"
                  />
                  
                  {/* Translation Controls */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={translateText}
                      disabled={isTranslating || !text.trim()}
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    >
                      {isTranslating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Translating...
                        </>
                      ) : (
                        "Translate"
                      )}
                    </Button>
                    
                    {translatedText && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(translatedText)}
                          className="flex items-center gap-2"
                        >
                          <Copy className="h-4 w-4" />
                          Copy
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => speakText(translatedText)}
                          className="flex items-center gap-2"
                        >
                          <Volume2 className="h-4 w-4" />
                          Speak
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <Card className="shadow-lg border-0 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <History className="h-5 w-5 text-blue-600" />
                      Translation History
                    </CardTitle>
                    <CardDescription>
                      Your recent translations ({translationHistory.length} items)
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearHistory}
                    className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Clear History
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingHistory ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  </div>
                ) : translationHistory.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No translation history yet</p>
                    <p className="text-sm">Start translating to see your history here</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[500px] w-full">
                    <div className="space-y-4">
                      {translationHistory.map((item, index) => (
                        <div
                          key={item.id || index}
                          className="p-4 bg-white rounded-lg border hover:shadow-md transition-shadow cursor-pointer"
                          onClick={() => loadHistoryItem(item)}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              {getLanguageName(item.source_language)}
                            </Badge>
                            <ArrowRightLeft className="h-3 w-3 text-gray-400" />
                            <Badge variant="outline" className="text-xs">
                              {getLanguageName(item.target_language)}
                            </Badge>
                            <span className="text-xs text-gray-500 ml-auto">
                              {new Date(item.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm text-gray-700 line-clamp-2">
                              <strong>Original:</strong> {item.original_text}
                            </p>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              <strong>Translation:</strong> {item.translated_text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default App;