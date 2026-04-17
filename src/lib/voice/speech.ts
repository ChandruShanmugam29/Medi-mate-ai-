export function speak(text: string, lang: string = "en-IN", repeatTimes: number = 1): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      return resolve();
    }
    
    let count = 0;
    
    const play = () => {
      count++;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.8;
      utterance.pitch = 1;
      
      utterance.onend = () => {
        if (count < repeatTimes) {
          setTimeout(play, 1000); // 1s pause between repeats
        } else {
          resolve();
        }
      };
      
      utterance.onerror = () => resolve();
      
      window.speechSynthesis.speak(utterance);
    };

    window.speechSynthesis.cancel();
    play();
  });
}

export function stopSpeaking() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

