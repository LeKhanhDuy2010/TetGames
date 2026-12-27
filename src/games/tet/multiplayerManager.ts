import { NetworkMessage, Player, RoomState, ChatMessage } from './multiplayerTypes';

declare global {
  interface Window {
    Peer?: any;
  }
}

export type MessageCallback = (msg: NetworkMessage) => void;
export type SpeakingCallback = (isSpeaking: boolean) => void;

class MultiplayerManager {
  private peer: any = null;
  private connections: any[] = [];
  private hostConn: any = null;
  private isHost: boolean = false;
  private roomCode: string = '';
  private onMessageCallback: MessageCallback | null = null;
  private broadcastChannel: BroadcastChannel | null = null;

  // Voice Chat (WebRTC P2P Audio Call)
  private localStream: MediaStream | null = null;
  private isMicMuted: boolean = true;
  private calls: any[] = [];
  private audioElements: Map<string, HTMLAudioElement> = new Map();
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private speakingInterval: any = null;
  private onSpeakingChange: SpeakingCallback | null = null;

  // Initialize Host
  initHost(
    roomCode: string,
    onMessage: MessageCallback,
    onReady: () => void,
    onError: (err: any) => void
  ) {
    this.cleanUp();
    this.isHost = true;
    this.roomCode = roomCode;
    this.onMessageCallback = onMessage;

    // Local Broadcast fallback
    try {
      this.broadcastChannel = new BroadcastChannel(`tet_room_${roomCode}`);
      this.broadcastChannel.onmessage = event => {
        if (this.onMessageCallback) {
          this.onMessageCallback(event.data);
        }
      };
    } catch (e) {
      // BroadcastChannel not supported in some older webviews
    }

    if (typeof window !== 'undefined' && window.Peer) {
      try {
        const peerId = `tet-games-${roomCode.toLowerCase()}`;
        this.peer = new window.Peer(peerId, {
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', () => {
          onReady();
        });

        this.peer.on('connection', (conn: any) => {
          this.connections.push(conn);

          conn.on('data', (data: NetworkMessage) => {
            if (this.onMessageCallback) {
              this.onMessageCallback(data);
            }
          });

          conn.on('close', () => {
            this.connections = this.connections.filter(c => c !== conn);
          });
        });

        // Handle incoming Voice Chat calls from clients
        this.peer.on('call', (call: any) => {
          this.calls.push(call);
          if (this.localStream) {
            call.answer(this.localStream);
          } else {
            // Answer with blank/dummy audio track if host hasn't enabled mic yet so host can hear client
            const dummyStream = this.createSilentAudioStream();
            call.answer(dummyStream);
          }

          call.on('stream', (remoteStream: MediaStream) => {
            this.playRemoteStream(call.peer, remoteStream);
          });
        });

        this.peer.on('error', (err: any) => {
          console.warn('PeerJS Host Error:', err);
          onError(err);
        });
      } catch (e) {
        console.error('Error creating Host peer:', e);
        onError(e);
      }
    } else {
      onReady();
    }
  }

  // Initialize Client
  initClient(
    roomCode: string,
    player: Player,
    onMessage: MessageCallback,
    onConnected: () => void,
    onError: (err: any) => void
  ) {
    this.cleanUp();
    this.isHost = false;
    this.roomCode = roomCode;
    this.onMessageCallback = onMessage;

    // BroadcastChannel local fallback
    try {
      this.broadcastChannel = new BroadcastChannel(`tet_room_${roomCode}`);
      this.broadcastChannel.onmessage = event => {
        if (this.onMessageCallback) {
          this.onMessageCallback(event.data);
        }
      };
    } catch (e) { }

    if (typeof window !== 'undefined' && window.Peer) {
      try {
        this.peer = new window.Peer({
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', () => {
          const targetHostId = `tet-games-${roomCode.toLowerCase()}`;
          this.hostConn = this.peer.connect(targetHostId);

          this.hostConn.on('open', () => {
            this.hostConn.send({
              type: 'JOIN',
              player
            });
            onConnected();
          });

          this.hostConn.on('data', (data: NetworkMessage) => {
            if (this.onMessageCallback) {
              this.onMessageCallback(data);
            }
          });

          this.hostConn.on('error', (err: any) => {
            console.warn('Client connection error:', err);
            onError(err);
          });

          this.hostConn.on('close', () => {
            console.warn('Host disconnected');
          });
        });

        // Handle incoming Voice call from host
        this.peer.on('call', (call: any) => {
          this.calls.push(call);
          if (this.localStream) {
            call.answer(this.localStream);
          } else {
            const dummyStream = this.createSilentAudioStream();
            call.answer(dummyStream);
          }

          call.on('stream', (remoteStream: MediaStream) => {
            this.playRemoteStream(call.peer, remoteStream);
          });
        });

        this.peer.on('error', (err: any) => {
          console.warn('PeerJS Client Error:', err);
          onError(err);
        });
      } catch (e) {
        onError(e);
      }
    } else {
      onError(new Error('PeerJS not available'));
    }
  }

  // ===================== WEBRTC VOICE CHAT (BỘ ĐÀM SÒNG BÀI P2P) =====================

  // Enable Microphone & Call Peer
  async enableVoiceChat(onSpeaking?: SpeakingCallback): Promise<boolean> {
    try {
      this.onSpeakingChange = onSpeaking || null;

      // Request browser audio permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      this.localStream = stream;
      this.isMicMuted = false;

      // Setup VAD (Voice Activity Detection) using Web Audio API
      this.setupSpeakingDetector(stream);

      // Connect call to peers
      if (this.isHost) {
        // Host calls all connected clients
        this.connections.forEach(conn => {
          if (conn.peer && this.peer) {
            try {
              const call = this.peer.call(conn.peer, stream);
              this.calls.push(call);
              call.on('stream', (remoteStream: MediaStream) => {
                this.playRemoteStream(conn.peer, remoteStream);
              });
            } catch (e) {
              console.warn('Host call client error:', e);
            }
          }
        });
      } else {
        // Client calls Host
        if (this.peer && this.roomCode) {
          const targetHostId = `tet-games-${this.roomCode.toLowerCase()}`;
          try {
            const call = this.peer.call(targetHostId, stream);
            this.calls.push(call);
            call.on('stream', (remoteStream: MediaStream) => {
              this.playRemoteStream(targetHostId, remoteStream);
            });
          } catch (e) {
            console.warn('Client call host error:', e);
          }
        }
      }

      return true;
    } catch (err) {
      console.warn('Microphone permission denied or not supported:', err);
      return false;
    }
  }

  // Toggle Mic (Mute / Unmute)
  toggleMicrophone(): boolean {
    if (!this.localStream) return false;
    this.isMicMuted = !this.isMicMuted;
    this.localStream.getAudioTracks().forEach(track => {
      track.enabled = !this.isMicMuted;
    });
    return this.isMicMuted;
  }

  getIsMicMuted(): boolean {
    return this.isMicMuted;
  }

  getHasLocalStream(): boolean {
    return this.localStream !== null;
  }

  // Play incoming audio stream in a hidden audio element
  private playRemoteStream(peerId: string, stream: MediaStream) {
    let audio = this.audioElements.get(peerId);
    if (!audio) {
      audio = document.createElement('audio');
      audio.autoplay = true;
      audio.style.display = 'none';
      document.body.appendChild(audio);
      this.audioElements.set(peerId, audio);
    }
    audio.srcObject = stream;
    audio.play().catch(() => {
      console.log('Autoplay audio blocked until user gesture');
    });
  }

  // Fallback silent audio stream so a listening user can answer WebRTC calls
  private createSilentAudioStream(): MediaStream {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const dst = osc.connect(ctx.createMediaStreamDestination());
    osc.start();
    const track = (dst as any).stream.getAudioTracks()[0];
    track.enabled = false;
    return (dst as any).stream;
  }

  // Detect when user speaks into microphone
  private setupSpeakingDetector(stream: MediaStream) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      let lastSpeaking = false;

      this.speakingInterval = setInterval(() => {
        if (!this.analyser || this.isMicMuted) {
          if (lastSpeaking) {
            lastSpeaking = false;
            if (this.onSpeakingChange) this.onSpeakingChange(false);
          }
          return;
        }

        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const isSpeaking = average > 24; // Voice threshold

        if (isSpeaking !== lastSpeaking) {
          lastSpeaking = isSpeaking;
          if (this.onSpeakingChange) {
            this.onSpeakingChange(isSpeaking);
          }
        }
      }, 150);
    } catch (e) {
      console.warn('AudioAnalyser setup failed:', e);
    }
  }

  // ===================== DATA MESSAGING =====================

  // Broadcast from Host to all connected clients
  broadcastToAll(message: NetworkMessage) {
    this.connections.forEach(conn => {
      try {
        if (conn && conn.open) {
          conn.send(message);
        }
      } catch (e) {
        console.warn('Failed sending to connection:', e);
      }
    });

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(message);
      } catch (e) { }
    }
  }

  // Send from Client to Host
  sendToHost(message: NetworkMessage) {
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(message);
    }
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(message);
      } catch (e) { }
    }
  }

  cleanUp() {
    // Stop Voice Tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    if (this.speakingInterval) {
      clearInterval(this.speakingInterval);
      this.speakingInterval = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => { });
      this.audioCtx = null;
    }
    this.audioElements.forEach(audio => {
      audio.pause();
      audio.remove();
    });
    this.audioElements.clear();

    this.calls.forEach(call => {
      try {
        call.close();
      } catch (e) { }
    });
    this.calls = [];

    // Close connections
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch (e) { }
      this.hostConn = null;
    }
    this.connections.forEach(conn => {
      try {
        conn.close();
      } catch (e) { }
    });
    this.connections = [];

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (e) { }
      this.peer = null;
    }

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.close();
      } catch (e) { }
      this.broadcastChannel = null;
    }

    this.isHost = false;
    this.isMicMuted = true;
  }
}

export const multiplayerManager = new MultiplayerManager();
