class WorkTimer {
            constructor() {
                this.timerInterval = null;
                this.timeLeft = 0;
                this.isRunning = false;
                this.audioContext = null;
                this.startTime = null;
                this.endTime = null;
                this.bufferWarningShown = false;
                
                this.initElements();
                this.bindEvents();
                this.loadSettings();
            }

            initElements() {
                this.timerDisplay = document.getElementById('timerDisplay');
                this.breakBtn = document.getElementById('breakBtn');
                this.lunchBtn = document.getElementById('lunchBtn');
                this.stopBtn = document.getElementById('stopBtn');
                this.status = document.getElementById('status');
                this.breakTimeInput = document.getElementById('breakTime');
                this.lunchTimeInput = document.getElementById('lunchTime');
                this.bufferTimeInput = document.getElementById('bufferTime');
                this.timeInfo = document.getElementById('timeInfo');
                this.startTimeDisplay = document.getElementById('startTime');
                this.endTimeDisplay = document.getElementById('endTime');
            }

            bindEvents() {
                this.breakBtn.addEventListener('click', () => this.startTimer('break'));
                this.lunchBtn.addEventListener('click', () => this.startTimer('lunch'));
                this.stopBtn.addEventListener('click', () => this.stopTimer());
                
                this.breakTimeInput.addEventListener('change', () => this.saveSettings());
                this.lunchTimeInput.addEventListener('change', () => this.saveSettings());
                this.bufferTimeInput.addEventListener('change', () => this.saveSettings());
            }

            loadSettings() {
                const savedBreakTime = localStorage.getItem('workTimer_breakTime');
                const savedLunchTime = localStorage.getItem('workTimer_lunchTime');
                const savedBufferTime = localStorage.getItem('workTimer_bufferTime');
                
                if (savedBreakTime) this.breakTimeInput.value = savedBreakTime;
                if (savedLunchTime) this.lunchTimeInput.value = savedLunchTime;
                if (savedBufferTime) this.bufferTimeInput.value = savedBufferTime;
            }

            saveSettings() {
                localStorage.setItem('workTimer_breakTime', this.breakTimeInput.value);
                localStorage.setItem('workTimer_lunchTime', this.lunchTimeInput.value);
                localStorage.setItem('workTimer_bufferTime', this.bufferTimeInput.value);
            }

            startTimer(type) {
                const minutes = type === 'break' ? 
                    parseInt(this.breakTimeInput.value) : 
                    parseInt(this.lunchTimeInput.value);
                
                this.timeLeft = minutes * 60; // Convert to seconds
                this.isRunning = true;
                this.bufferWarningShown = false;
                
                // Set start and end times
                this.startTime = new Date();
                this.endTime = new Date(this.startTime.getTime() + minutes * 60 * 1000);
                
                // Update time display
                this.updateTimeDisplay();
                this.timeInfo.classList.remove('hidden');
                
                // Update UI
                this.breakBtn.disabled = true;
                this.lunchBtn.disabled = true;
                this.stopBtn.disabled = false;
                this.breakTimeInput.disabled = true;
                this.lunchTimeInput.disabled = true;
                this.bufferTimeInput.disabled = true;
                
                this.status.textContent = `${type === 'break' ? 'Break' : 'Lunch'} timer running...`;
                this.status.className = 'status active';
                
                // Start countdown
                this.timerInterval = setInterval(() => {
                    this.updateDisplay();
                    this.timeLeft--;
                    
                    if (this.timeLeft < 0) {
                        this.timerComplete();
                    }
                }, 1000);
                
                this.updateDisplay();
            }

            updateDisplay() {
                const minutes = Math.floor(this.timeLeft / 60);
                const seconds = this.timeLeft % 60;
                const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                
                this.timerDisplay.textContent = display;
                
                const bufferTimeSeconds = parseInt(this.bufferTimeInput.value) * 60;
                
                // Remove all warning classes first
                this.timerDisplay.classList.remove('warning', 'buffer-warning');
                
                // Check for final minute warning (highest priority)
                if (this.timeLeft <= 60 && this.timeLeft > 0) {
                    this.timerDisplay.classList.add('warning');
                    this.status.textContent = 'Almost time to return to work!';
                    this.status.className = 'status warning';
                } 
                // Check for buffer time warning
                else if (this.timeLeft <= bufferTimeSeconds && this.timeLeft > 60 && !this.bufferWarningShown) {
                    this.timerDisplay.classList.add('buffer-warning');
                    this.status.textContent = `${Math.floor(this.timeLeft / 60)} minutes remaining - start wrapping up!`;
                    this.status.className = 'status buffer-warning';
                    this.bufferWarningShown = true;
                }
            }

            updateTimeDisplay() {
                if (this.startTime && this.endTime) {
                    const formatTime = (date) => {
                        return date.toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit',
                            hour12: true 
                        });
                    };
                    
                    this.startTimeDisplay.textContent = formatTime(this.startTime);
                    this.endTimeDisplay.textContent = formatTime(this.endTime);
                }
            }

            timerComplete() {
                this.stopTimer();
                this.timerDisplay.textContent = '00:00';
                this.status.textContent = '⏰ Time to return to work!';
                this.status.className = 'status warning';
                
                // Play alarm sound
                this.playAlarm();
                
                // Flash the display
                let flashCount = 0;
                const flashInterval = setInterval(() => {
                    this.timerDisplay.style.background = 
                        flashCount % 2 === 0 ? 'rgba(255, 107, 107, 0.3)' : 'rgba(102, 126, 234, 0.1)';
                    flashCount++;
                    
                    if (flashCount >= 10) {
                        clearInterval(flashInterval);
                        this.timerDisplay.style.background = 'rgba(102, 126, 234, 0.1)';
                    }
                }, 300);
            }

            stopTimer() {
                if (this.timerInterval) {
                    clearInterval(this.timerInterval);
                    this.timerInterval = null;
                }
                
                this.isRunning = false;
                this.timeLeft = 0;
                this.bufferWarningShown = false;
                this.startTime = null;
                this.endTime = null;
                
                // Reset UI
                this.breakBtn.disabled = false;
                this.lunchBtn.disabled = false;
                this.stopBtn.disabled = true;
                this.breakTimeInput.disabled = false;
                this.lunchTimeInput.disabled = false;
                this.bufferTimeInput.disabled = false;
                
                this.timerDisplay.textContent = '--:--';
                this.timerDisplay.classList.remove('warning', 'buffer-warning');
                this.timeInfo.classList.add('hidden');
                this.status.textContent = 'Timer stopped. Ready for next break or lunch.';
                this.status.className = 'status';
            }

            async playAlarm() {
                try {
                    // Create audio context if it doesn't exist
                    if (!this.audioContext) {
                        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    }
                    
                    // Play a series of beeps
                    for (let i = 0; i < 5; i++) {
                        await this.playBeep(800, 200);
                        await this.delay(100);
                        await this.playBeep(600, 200);
                        await this.delay(300);
                    }
                } catch (error) {
                    console.log('Audio not supported or blocked by browser');
                    // Fallback: try to use the Web Audio API differently or show visual alert
                    alert('⏰ Time to return to work!');
                }
            }

            playBeep(frequency, duration) {
                return new Promise((resolve) => {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.frequency.value = frequency;
                    oscillator.type = 'sine';
                    
                    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + duration / 1000);
                    
                    setTimeout(resolve, duration);
                });
            }

            delay(ms) {
                return new Promise(resolve => setTimeout(resolve, ms));
            }
        }

        // Initialize the timer when the page loads
        document.addEventListener('DOMContentLoaded', () => {
            new WorkTimer();
        });

        // Enable audio context on first user interaction (browser requirement)
        document.addEventListener('click', function enableAudio() {
            if (window.AudioContext || window.webkitAudioContext) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                const audioContext = new AudioContext();
                if (audioContext.state === 'suspended') {
                    audioContext.resume();
                }
            }
            document.removeEventListener('click', enableAudio);
        }, { once: true });