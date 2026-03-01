/* =========================================================================
   AuraClass: Global Interactions & Forced Engagement Logic
   ========================================================================= */

document.addEventListener('DOMContentLoaded', () => {

    /* --- Landing Page Animations (Simple scroll reveal) --- */
    const heroElements = document.querySelectorAll('.fade-in, .fade-in-up, .reveal-text');
    heroElements.forEach((el, index) => {
        setTimeout(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, 100 * index);
    });

    /* --- Classroom Logic --- */
    const videoElement = document.getElementById('course-video');
    const focusModal = document.getElementById('focus-modal');

    // Auto-focus logic simulation
    let focusTimer;
    let isFocused = true;

    if (videoElement && focusModal) {
        // Setup initial video state
        videoElement.volume = 0.5;

        // Force Engagement Timer (Pops up every 5 minutes)
        const FOCUS_INTERVAL = 300000; // 300,000ms = 5 minutes 

        const startFocusTimer = () => {
            focusTimer = setTimeout(() => {
                triggerFocusCheck();
            }, FOCUS_INTERVAL);
        };

        const triggerFocusCheck = () => {
            videoElement.pause();
            isFocused = false;
            // Show modal
            focusModal.classList.remove('hidden');
        };

        // Resume learning when answered correctly
        const resumeLearning = () => {
            focusModal.classList.add('hidden');
            videoElement.play();
            isFocused = true;
            startFocusTimer();

            // Reset modal feedback
            document.getElementById('feedback-msg').classList.add('hidden');
            document.getElementById('feedback-msg').className = 'feedback-msg hidden';
            document.getElementById('feedback-msg').innerText = '';

            document.querySelectorAll('.answer-btn').forEach(btn => {
                btn.classList.remove('correct', 'wrong');
            });
        };

        // Answer Checking Logic
        const answerBtns = document.querySelectorAll('.answer-btn');
        const feedbackMsg = document.getElementById('feedback-msg');

        answerBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const isCorrect = e.target.getAttribute('data-correct') === 'true';

                // Clear state
                answerBtns.forEach(b => b.classList.remove('correct', 'wrong'));

                if (isCorrect) {
                    e.target.classList.add('correct');
                    feedbackMsg.innerText = "Correct! Focus verified. Resuming lecture...";
                    feedbackMsg.className = 'feedback-msg success';
                    feedbackMsg.classList.remove('hidden');

                    setTimeout(() => {
                        resumeLearning();
                    }, 1500);
                } else {
                    e.target.classList.add('wrong');
                    feedbackMsg.innerText = "Incorrect. Please review your notes and try again.";
                    feedbackMsg.className = 'feedback-msg error';
                    feedbackMsg.classList.remove('hidden');
                }
            });
        });

        // Start the timer when the video starts playing
        videoElement.addEventListener('play', () => {
            if (isFocused) {
                clearTimeout(focusTimer);
                startFocusTimer();
            }
        });

        // Safety catch if video ends
        videoElement.addEventListener('ended', () => {
            clearTimeout(focusTimer);
        });

        // Start initially
        startFocusTimer();
    }

    /* --- AI Chat Simulation Sidebar (Classroom) --- */
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const chatHistory = document.getElementById('chat-history');

    // Helper to get real API response
    async function fetchGeminiResponse(prompt) {
        const apiKey = localStorage.getItem('geminiApiKey');
        if (!apiKey) {
            return "Please configure your Gemini API key in the extension settings to enable real AI capabilities. (Simulated Response: That's a great question!)";
        }

        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            if (!response.ok) throw new Error('API Request Failed');

            const data = await response.json();
            if (data.candidates && data.candidates.length > 0) {
                return data.candidates[0].content.parts[0].text;
            } else {
                return "I couldn't generate a response. Please try again.";
            }
        } catch (error) {
            console.error("Gemini API Error:", error);
            return "There was an error connecting to the AI. Please verify your API key.";
        }
    }

    if (chatInput && sendBtn && chatHistory) {
        const addMessage = (message, isUser = false) => {
            const msgDiv = document.createElement('div');
            msgDiv.className = `chat-msg ${isUser ? 'user-msg' : 'ai-msg'}`;

            const iconHTML = isUser ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';

            // Sanitize and format basic markdown (bold)
            const formattedMsg = message.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            msgDiv.innerHTML = `
                <div class="msg-avatar">${iconHTML}</div>
                <div class="msg-content">${formattedMsg}</div>
            `;

            chatHistory.appendChild(msgDiv);
            chatHistory.scrollTop = chatHistory.scrollHeight; // Auto-scroll
        };

        const handleSend = async () => {
            const text = chatInput.value.trim();
            if (text === '') return;

            // Add User msg
            addMessage(text, true);
            chatInput.value = '';

            // Loading indicator
            const loadingID = 'loading-' + Date.now();
            const loadingDiv = document.createElement('div');
            loadingDiv.className = 'chat-msg ai-msg';
            loadingDiv.id = loadingID;
            loadingDiv.innerHTML = `<div class="msg-avatar"><i class="fa-solid fa-robot"></i></div><div class="msg-content"><i class="fa-solid fa-ellipsis fa-fade"></i> Analyzing course material...</div>`;
            chatHistory.appendChild(loadingDiv);
            chatHistory.scrollTop = chatHistory.scrollHeight;

            // Fetch Real Response
            let aiContext = "You are Aura AI, a helpful physics tutor in the 'EduSphere' platform. The student is currently watching a module on the Quantum Realm. Keep your answer under 3 sentences.";
            const fullPrompt = `${aiContext}\n\nStudent asks: ${text}`;

            const aiResponse = await fetchGeminiResponse(fullPrompt);

            document.getElementById(loadingID).remove();
            addMessage(aiResponse, false);
        };

        sendBtn.addEventListener('click', handleSend);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSend();
        });

        // Generate Quiz Functionality
        const quizBtn = document.getElementById('generate-quiz-btn');
        if (quizBtn) {
            quizBtn.addEventListener('click', async () => {
                quizBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Generating...`;
                quizBtn.disabled = true;

                const prompt = `You are Aura AI, a helpful physics tutor. Generate a 3-question multiple-choice quiz based on the Quantum Realm module. Format the output ENTIRELY in beautiful HTML that can be injected into a chat div. Use classes like 'quiz-container', 'question-text', and 'option-btn'. Do not use markdown backticks, just raw HTML. Add styling to the buttons so they look clickable.`;

                try {
                    const aiResponse = await fetchGeminiResponse(prompt);

                    // Show in chat
                    const msgDiv = document.createElement('div');
                    msgDiv.className = `chat-msg ai-msg`;
                    msgDiv.innerHTML = `
                        <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
                        <div class="msg-content" style="width: 100%;">
                            <h4><i class="fa-solid fa-wand-magic-sparkles"></i> AI Generated Quiz</h4>
                            ${aiResponse}
                        </div>
                    `;
                    chatHistory.appendChild(msgDiv);
                    chatHistory.scrollTop = chatHistory.scrollHeight;

                    // Add simple click handlers for the generated buttons
                    setTimeout(() => {
                        const optionBtns = msgDiv.querySelectorAll('.option-btn, button');
                        optionBtns.forEach(btn => {
                            btn.addEventListener('click', function () {
                                this.style.backgroundColor = 'var(--accent-purple)';
                                this.style.color = 'white';
                                this.textContent += ' (Selected)';
                            });
                        });
                    }, 500);

                } catch (error) {
                    addMessage("Sorry, I couldn't generate the quiz at this time.", false);
                } finally {
                    quizBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate AI Quiz`;
                    quizBtn.disabled = false;
                }
            });
        }
    }

    /* --- Notebook AI Chat Logic --- */
    const notebookInput = document.getElementById('notebook-input');
    const notebookChat = document.getElementById('notebook-chat');
    window.extractedPdfText = ""; // Store extracted text

    // Check if on notebook page
    if (notebookInput && notebookChat) {

        const addNotebookMsg = (message, isUser = false) => {
            const msgDiv = document.createElement('div');
            msgDiv.className = `chat-msg ${isUser ? 'user-msg' : 'ai-msg'}`;
            const iconHTML = isUser ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';

            const formattedMsg = message.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            msgDiv.innerHTML = `
                <div class="msg-avatar">${iconHTML}</div>
                <div class="msg-content">${formattedMsg}</div>
            `;
            notebookChat.appendChild(msgDiv);
            notebookChat.scrollTop = notebookChat.scrollHeight;
        };

        const handleNotebookSend = async () => {
            const text = notebookInput.value.trim();
            if (text === '') return;
            addNotebookMsg(text, true);
            notebookInput.value = '';

            // Loading indicator
            const loadingID = 'loading-' + Date.now();
            const loadingDiv = document.createElement('div');
            loadingDiv.className = 'chat-msg ai-msg';
            loadingDiv.id = loadingID;
            loadingDiv.innerHTML = `<div class="msg-avatar"><i class="fa-solid fa-robot"></i></div><div class="msg-content"><i class="fa-solid fa-ellipsis fa-fade"></i> Searching Knowledge Base...</div>`;
            notebookChat.appendChild(loadingDiv);
            notebookChat.scrollTop = notebookChat.scrollHeight;

            let aiContext = "You are a helpful study AI in the EduSphere Notebook. Answer the user's question clearly and concisely.";
            if (window.extractedPdfText) {
                aiContext += ` Here is context from the student's uploaded document: "${window.extractedPdfText.substring(0, 5000)}..." Use this context to inform your answer if relevant.`;
            }

            const fullPrompt = `${aiContext}\n\nStudent asks: ${text}`;
            const aiResponse = await fetchGeminiResponse(fullPrompt);

            document.getElementById(loadingID).remove();
            addNotebookMsg(aiResponse, false);
        };

        // Attach notebook chat handlers
        const nbSendBtn = notebookInput.nextElementSibling;
        if (nbSendBtn) nbSendBtn.addEventListener('click', handleNotebookSend);
        notebookInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleNotebookSend();
        });

        // Generation Buttons Mocks
        const genBtns = document.querySelectorAll('.generation-options .btn');
        genBtns.forEach(btn => {
            btn.addEventListener('click', function () {
                const originalText = this.innerHTML;
                this.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing AI...`;
                this.classList.add('disabled');
                this.style.pointerEvents = 'none';

                setTimeout(() => {
                    this.innerHTML = `<i class="fa-solid fa-check"></i> Generation Complete`;
                    this.classList.replace('btn-primary', 'btn-outline'); // Visual change
                    this.classList.add('btn-glow');
                    this.style.borderColor = '#00ff64';
                    this.style.color = '#00ff64';

                    setTimeout(() => {
                        this.innerHTML = originalText;
                        this.style = '';
                        this.classList.remove('disabled');
                        this.style.pointerEvents = 'auto';
                        this.className = "btn btn-primary btn-sm"; // reset
                    }, 3000);
                }, 2500);
            });
        });
    }

    /* --- Global Settings & Notebook Upload Logic --- */

    // Toggle Settings
    window.toggleSettings = () => {
        const overlay = document.getElementById('global-settings');
        if (overlay) {
            overlay.classList.toggle('hidden');
        }
    };

    // Attach Settings to Sidebar buttons
    const settingsBtns = document.querySelectorAll('.fa-gear');
    settingsBtns.forEach(icon => {
        const link = icon.closest('a');
        if (link) {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                toggleSettings();
            });
        }
    });

    // Dark Theme Toggle
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                document.body.classList.add('dark-theme');
            } else {
                document.body.classList.remove('dark-theme');
            }
        });
    }

    // Language Mock
    const langSelect = document.getElementById('lang-select');
    if (langSelect) {
        langSelect.addEventListener('change', (e) => {
            if (e.target.value === 'ur') {
                // Mock visual translation change
                document.querySelectorAll('h2, h3').forEach(h => {
                    if (h.classList.contains('section-title')) h.innerText = "یہ کیسا ہے؟";
                });
            } else {
                // Mock reset (requires reload in static html for accuracy)
                window.location.reload();
            }
        });
    }

    // Interactive Notebook Upload with Real PDF Viewer
    const uploadArea = document.getElementById('upload-dropzone');
    const fileInput = document.getElementById('pdf-upload');
    const pdfViewerContainer = document.getElementById('pdf-viewer-container');
    const pdfViewer = document.getElementById('pdf-viewer');

    const handleFileUpload = (file) => {
        if (!file) return;

        if (uploadArea) {
            uploadArea.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; color: var(--accent-cyan); margin-bottom: 10px;"></i><p>Uploading and analyzing document...</p>`;
        }

        // Show PDF in iframe
        const objectUrl = URL.createObjectURL(file);
        pdfViewer.src = objectUrl;

        // Add to Knowledge base (mock extraction for context)
        window.extractedPdfText = `Uploaded document: ${file.name}. This document has been added to the Notebook AI knowledge base.`;

        setTimeout(() => {
            if (uploadArea) {
                uploadArea.style.display = 'none'; // Hide upload area
            }
            pdfViewerContainer.style.display = 'block'; // Show PDF

            // Add new item to source list
            const subjectList = document.getElementById('subject-list');
            const placeholder = subjectList.querySelector('.text-muted');
            if (placeholder) placeholder.remove();

            const div = document.createElement('div');
            div.className = 'source-item glass hover-lift';
            div.innerHTML = `<i class="fa-solid fa-file-pdf"></i> <span>${file.name}</span>`;
            subjectList.appendChild(div);

            // Notify in Chat
            const notebookChat = document.getElementById('notebook-chat');
            if (notebookChat) {
                const msgDiv = document.createElement('div');
                msgDiv.className = `chat-msg ai-msg`;
                msgDiv.innerHTML = `
                    <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
                    <div class="msg-content">I've successfully indexed <strong>${file.name}</strong>. I can now answer questions interactively based on this document!</div>
                `;
                notebookChat.appendChild(msgDiv);
                notebookChat.scrollTop = notebookChat.scrollHeight;
            }

        }, 1500);
    };

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            handleFileUpload(e.target.files[0]);
        });
    }

    if (uploadArea) {
        uploadArea.addEventListener('click', () => {
            if (fileInput) fileInput.click();
        });

        // Drag and Drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = "var(--accent-cyan)";
            uploadArea.style.background = "rgba(0, 240, 255, 0.1)";
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.style.borderColor = "rgba(255, 255, 255, 0.2)";
            uploadArea.style.background = "transparent";
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = "rgba(255, 255, 255, 0.2)";
            uploadArea.style.background = "transparent";

            if (e.dataTransfer.files.length) {
                handleFileUpload(e.dataTransfer.files[0]);
            }
        });
    }

    /* --- Global Floating Study Hub (Pomodoro & Ambient Audio) --- */
    const isDashboardOrClassroom = document.querySelector('.dash-layout') || document.querySelector('.classroom-page');

    if (isDashboardOrClassroom) {
        // Inject HTML
        const studyHubHTML = `
            <button class="study-hub-btn" id="study-hub-toggle" aria-label="Open Study Tools">
                <i class="fa-solid fa-clock"></i>
            </button>
            <div class="study-hub-panel" id="study-hub-panel">
                <div class="sh-header">
                    <h4><i class="fa-solid fa-brain" style="color: var(--accent-pink);"></i> Study Hub</h4>
                    <button class="close-btn" id="study-hub-close" style="font-size: 1rem;"><i class="fa-solid fa-xmark"></i></button>
                </div>
                
                <div class="pomodoro-display" id="pomo-time">25:00</div>
                <div class="pomodoro-controls">
                    <button id="pomo-start" title="Start/Pause"><i class="fa-solid fa-play"></i></button>
                    <button id="pomo-reset" title="Reset"><i class="fa-solid fa-rotate-right"></i></button>
                    <button id="pomo-mode" title="Switch Mode (Work/Break)"><i class="fa-solid fa-mug-hot"></i></button>
                </div>
                
                <div class="sh-ambient">
                    <h5>Ambient Focus Sounds</h5>
                    <div class="ambient-options">
                        <button class="ambient-btn" data-sound="rain">
                            <i class="fa-solid fa-cloud-rain"></i>
                            Rain
                        </button>
                        <button class="ambient-btn" data-sound="lofi">
                            <i class="fa-solid fa-headphones"></i>
                            Lo-Fi
                        </button>
                        <button class="ambient-btn" data-sound="cafe">
                            <i class="fa-solid fa-mug-saucer"></i>
                            Cafe
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Hidden Audio Elements -->
            <audio id="audio-rain" loop src="https://cdn.freesound.org/previews/531/531947_10522778-lq.mp3"></audio>
            <audio id="audio-lofi" loop src="https://cdn.freesound.org/previews/468/468407_9801267-lq.mp3"></audio>
            <audio id="audio-cafe" loop src="https://cdn.freesound.org/previews/614/614216_12267600-lq.mp3"></audio>
            <audio id="audio-chime" src="https://cdn.freesound.org/previews/411/411089_5121236-lq.mp3"></audio>
        `;
        document.body.insertAdjacentHTML('beforeend', studyHubHTML);

        // UI Toggles
        const hubBtn = document.getElementById('study-hub-toggle');
        const hubPanel = document.getElementById('study-hub-panel');
        const hubClose = document.getElementById('study-hub-close');

        hubBtn.addEventListener('click', () => hubPanel.classList.toggle('active'));
        hubClose.addEventListener('click', () => hubPanel.classList.remove('active'));

        // Pomodoro State
        let pomoInterval;
        let pomoTimeLeft = 25 * 60; // 25 minutes
        let isPomoRunning = false;
        let isWorkMode = true;

        const timeDisplay = document.getElementById('pomo-time');
        const startBtn = document.getElementById('pomo-start');
        const resetBtn = document.getElementById('pomo-reset');
        const modeBtn = document.getElementById('pomo-mode');
        const chimeAudio = document.getElementById('audio-chime');

        const updateDisplay = () => {
            const m = Math.floor(pomoTimeLeft / 60).toString().padStart(2, '0');
            const s = (pomoTimeLeft % 60).toString().padStart(2, '0');
            timeDisplay.innerText = `${m}:${s}`;
        };

        const togglePomo = () => {
            if (isPomoRunning) {
                clearInterval(pomoInterval);
                startBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            } else {
                pomoInterval = setInterval(() => {
                    pomoTimeLeft--;
                    updateDisplay();
                    if (pomoTimeLeft <= 0) {
                        clearInterval(pomoInterval);
                        isPomoRunning = false;
                        startBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
                        if (chimeAudio) chimeAudio.play();

                        // Auto switch mode
                        toggleMode();
                    }
                }, 1000);
                startBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            }
            isPomoRunning = !isPomoRunning;
        };

        const toggleMode = () => {
            isWorkMode = !isWorkMode;
            pomoTimeLeft = isWorkMode ? 25 * 60 : 5 * 60;
            modeBtn.style.color = isWorkMode ? 'white' : 'var(--accent-pink)';
            clearInterval(pomoInterval);
            isPomoRunning = false;
            startBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            updateDisplay();
        };

        startBtn.addEventListener('click', togglePomo);
        modeBtn.addEventListener('click', toggleMode);
        resetBtn.addEventListener('click', () => {
            clearInterval(pomoInterval);
            isPomoRunning = false;
            startBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            pomoTimeLeft = isWorkMode ? 25 * 60 : 5 * 60;
            updateDisplay();
        });

        // Ambient Audio Logic
        const ambientBtns = document.querySelectorAll('.ambient-btn');
        let currentAudio = null;

        ambientBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const soundName = btn.getAttribute('data-sound');
                const targetAudio = document.getElementById(`audio-${soundName}`);

                // Pause active
                if (currentAudio) {
                    currentAudio.pause();
                    document.querySelectorAll('.ambient-btn').forEach(b => b.classList.remove('active'));
                }

                if (currentAudio !== targetAudio) {
                    // Play new
                    targetAudio.volume = 0.5;
                    targetAudio.play();
                    currentAudio = targetAudio;
                    btn.classList.add('active');
                } else {
                    // Toggled off
                    currentAudio = null;
                }
            });
        });
    }

});
