// Elements
const micBtn = document.getElementById('mic-btn');
const statusMsg = document.getElementById('status-msg');
const originalText = document.getElementById('original-text');
const translatedText = document.getElementById('translated-text');
const toggleContainer = document.getElementById('direction-toggle');
const labelEn = document.getElementById('label-en');
const labelFi = document.getElementById('label-fi');

// State
let isListening = false;
let currentSourceLang = 'en-US'; // Default: English to Finnish
let currentTargetLang = 'fi';
let recognition = null;

// Initialize Speech Recognition
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = currentSourceLang;

    recognition.onstart = () => {
        isListening = true;
        micBtn.classList.add('listening');
        statusMsg.innerText = "Listening...";
    };

    recognition.onend = () => {
        isListening = false;
        micBtn.classList.remove('listening');
        if (statusMsg.innerText !== "Error occurred") {
            statusMsg.innerText = "Click the mic to start listening";
        }
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        statusMsg.innerText = "Error occurred: " + event.error;
        stopListening();
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        const currentText = finalTranscript || interimTranscript;
        if (currentText) {
            originalText.innerText = currentText;
            // Debounce or throttle translation for efficiency
            debouncedTranslate(currentText);
        }
    };
} else {
    statusMsg.innerText = "Speech Recognition not supported in this browser.";
    micBtn.disabled = true;
}

// Toggle logic
toggleContainer.addEventListener('click', () => {
    if (currentSourceLang === 'en-US') {
        // Switch to FI -> EN
        currentSourceLang = 'fi-FI';
        currentTargetLang = 'en';
        labelEn.classList.remove('active');
        labelFi.classList.add('active');
    } else {
        // Switch to EN -> FI
        currentSourceLang = 'en-US';
        currentTargetLang = 'fi';
        labelFi.classList.remove('active');
        labelEn.classList.add('active');
    }
    
    if (recognition) {
        recognition.lang = currentSourceLang;
        // If listening, restart to apply new language
        if (isListening) {
            stopListening();
            setTimeout(startListening, 300);
        }
    }
    
    // Clear display
    originalText.innerText = '';
    translatedText.innerText = '';
});

// Translation Logic
let translateTimeout;
function debouncedTranslate(text) {
    clearTimeout(translateTimeout);
    translateTimeout = setTimeout(() => {
        translateText(text);
    }, 500); // Wait for 500ms of silence before translating
}

async function translateText(text) {
    if (!text) return;

    try {
        // Using MyMemory API (Free, no key required for public use with limits)
        const sourcePair = currentSourceLang.split('-')[0];
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourcePair}|${currentTargetLang}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.responseData && data.responseData.translatedText) {
            translatedText.innerText = data.responseData.translatedText;
        } else {
            console.error("Translation API error:", data);
        }
    } catch (error) {
        console.error("Translation fetch error:", error);
    }
}

// Control functions
function startListening() {
    if (recognition) {
        recognition.start();
    }
}

function stopListening() {
    if (recognition) {
        recognition.stop();
    }
}

micBtn.addEventListener('click', () => {
    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
});
