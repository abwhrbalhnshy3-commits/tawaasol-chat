import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Phone, Video, VideoOff, Volume2, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { clockDuration } from '../lib/time';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import Avatar from '../components/Avatar';

const CallCtx = createContext(null);

const ICE_SERVERS = {
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
};

function newId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function CallProvider({ children }) {
  const { user } = useAuth();
  const { socket } = useData();
  const [call, setCall] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [duration, setDuration] = useState(0);
  const [remoteStream, setRemoteStream] = useState(null);
  const [localStream, setLocalStream] = useState(null);

  const sessionRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const loggedRef = useRef(false);
  const timersRef = useRef({ ring: null, tick: null });
  const callRef = useRef(null);
  const socketRef = useRef(socket);

  useEffect(() => {
    callRef.current = call;
  }, [call]);
  useEffect(() => {
    socketRef.current = socket;
  }, [socket]);

  const clearTimers = () => {
    if (timersRef.current.ring) clearTimeout(timersRef.current.ring);
    if (timersRef.current.tick) clearInterval(timersRef.current.tick);
    timersRef.current = { ring: null, tick: null };
  };

  const stopMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch (err) {
        /* ignore */
      }
      pcRef.current = null;
    }
    setRemoteStream(null);
  };

  const logCall = useCallback(async (status, seconds) => {
    const session = sessionRef.current;
    if (!session || loggedRef.current) return;
    loggedRef.current = true;
    try {
      await api('/calls', {
        method: 'POST',
        body: {
          calleeId: session.peer.id,
          direction: session.role === 'callee' ? 'in' : 'out',
          type: session.type,
          status,
          duration: Math.max(0, Math.round(seconds || 0)),
        },
      });
    } catch (err) {
      /* history logging is best effort */
    }
  }, []);

  const finish = useCallback(
    (status) => {
      const session = sessionRef.current;
      const seconds = session && session.startedAt ? (Date.now() - session.startedAt) / 1000 : 0;
      clearTimers();
      stopMedia();
      if (session) logCall(status, seconds);
      setCall((prev) => (prev ? { ...prev, phase: 'ended', endedStatus: status } : null));
      setTimeout(() => {
        sessionRef.current = null;
        loggedRef.current = false;
        setCall(null);
        setDuration(0);
        setMuted(false);
        setCameraOn(true);
      }, 1400);
    },
    [logCall]
  );

  const emit = useCallback((to, type, payload) => {
    const s = socketRef.current;
    if (s) s.emit('call:signal', { to, type, payload });
  }, []);

  const startTimer = () => {
    setDuration(0);
    if (timersRef.current.tick) clearInterval(timersRef.current.tick);
    timersRef.current.tick = setInterval(() => {
      setDuration((d) => d + 1);
    }, 1000);
  };

  const createPeer = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pc.onicecandidate = (event) => {
      const session = sessionRef.current;
      if (event.candidate && session) emit(session.peer.id, 'ice', { candidate: event.candidate });
    };
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) setRemoteStream(event.streams[0]);
    };
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
    }
    pcRef.current = pc;
    return pc;
  }, [emit]);

  const startCall = useCallback(
    async (peer, type = 'audio') => {
      if (!socketRef.current || !user) throw new Error('غير متصل بالخادم');
      if (sessionRef.current) throw new Error('هناك مكالمة جارية');
      loggedRef.current = false;
      const callId = newId();
      sessionRef.current = { callId, peer, type, role: 'caller', answered: false, startedAt: null };
      setCall({ phase: 'outgoing', peer, type, callId });

      try {
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' });
        setLocalStream(localStreamRef.current);
      } catch (err) {
        setCall((prev) => ({ ...prev, phase: 'error', error: 'تعذّر الوصول إلى الميكروفون أو الكاميرا. تأكد من منح الإذن.' }));
        clearTimers();
        setTimeout(() => {
          sessionRef.current = null;
          setCall(null);
        }, 2600);
        return;
      }

      emit(peer.id, 'invite', { callId, callType: type });
      timersRef.current.ring = setTimeout(() => {
        if (sessionRef.current && !sessionRef.current.answered) {
          emit(peer.id, 'end', { callId });
          finish('missed');
        }
      }, 45000);
    },
    [emit, finish, user]
  );

  const accept = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      localStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: session.type === 'video' });
      setLocalStream(localStreamRef.current);
    } catch (err) {
      setCall((prev) => ({ ...prev, phase: 'error', error: 'تعذّر الوصول إلى الميكروفون أو الكاميرا.' }));
      emit(session.peer.id, 'decline', { callId: session.callId });
      setTimeout(() => {
        sessionRef.current = null;
        setCall(null);
      }, 2200);
      return;
    }
    session.answered = true;
    session.startedAt = Date.now();
    setCall((prev) => ({ ...prev, phase: 'active' }));
    startTimer();
    emit(session.peer.id, 'accept', { callId: session.callId });
  }, [emit]);

  const decline = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    emit(session.peer.id, 'decline', { callId: session.callId });
    finish('declined');
  }, [emit, finish]);

  const endCall = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    emit(session.peer.id, 'end', { callId: session.callId });
    finish(session.answered ? 'answered' : 'missed');
  }, [emit, finish]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const enabled = !muted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !enabled;
    });
    setMuted(enabled);
  }, [muted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !cameraOn;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = next;
    });
    setCameraOn(next);
  }, [cameraOn]);

  useEffect(() => {
    if (!socket) return undefined;
    const onSignal = async ({ from, fromName, type, payload }) => {
      const session = sessionRef.current;
      if (type === 'invite') {
        if (session) {
          emit(from, 'decline', { callId: payload.callId });
          return;
        }
        let peer = { id: from, name: fromName || 'مستخدم', avatar: '' };
        try {
          const data = await api(`/users/${from}`);
          peer = data.user;
        } catch (err) {
          /* fallback to socket name */
        }
        loggedRef.current = false;
        sessionRef.current = {
          callId: payload.callId,
          peer,
          type: payload.callType || 'audio',
          role: 'callee',
          answered: false,
          startedAt: null,
        };
        setCall({ phase: 'incoming', peer, type: payload.callType || 'audio', callId: payload.callId });
        return;
      }
      if (!session) return;

      if (type === 'accept') {
        session.answered = true;
        session.startedAt = Date.now();
        setCall((prev) => (prev ? { ...prev, phase: 'active' } : prev));
        startTimer();
        const pc = createPeer();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        emit(session.peer.id, 'offer', { sdp: offer });
        return;
      }
      if (type === 'offer') {
        const pc = createPeer();
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        emit(session.peer.id, 'answer', { sdp: answer });
        return;
      }
      if (type === 'answer' && pcRef.current) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        } catch (err) {
          /* ignore late answers */
        }
        return;
      }
      if (type === 'ice' && pcRef.current) {
        try {
          await pcRef.current.addIceCandidate(payload.candidate);
        } catch (err) {
          /* ignore */
        }
        return;
      }
      if (type === 'decline') {
        finish('declined');
        return;
      }
      if (type === 'end') {
        finish(session.answered ? 'answered' : 'missed');
      }
    };

    socket.on('call:signal', onSignal);
    return () => {
      socket.off('call:signal', onSignal);
    };
  }, [socket, emit, createPeer, finish]);

  useEffect(
    () => () => {
      clearTimers();
      stopMedia();
    },
    []
  );

  const value = {
    call,
    startCall,
    accept,
    decline,
    endCall,
    muted,
    toggleMute,
    cameraOn,
    toggleCamera,
    duration,
    remoteStream,
    localStream,
  };
  return (
    <CallCtx.Provider value={value}>
      {children}
      {call ? <CallOverlay /> : null}
    </CallCtx.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallCtx);
  if (!ctx) throw new Error('useCall must be used inside CallProvider');
  return ctx;
}

function CallOverlay() {
  const { call, accept, decline, endCall, muted, toggleMute, cameraOn, toggleCamera, duration, remoteStream, localStream } = useCall();
  const remoteRef = useRef(null);
  const localRef = useRef(null);

  useEffect(() => {
    if (remoteRef.current && remoteStream) remoteRef.current.srcObject = remoteStream;
  }, [remoteStream, call.phase]);

  useEffect(() => {
    if (localRef.current && localStream) localRef.current.srcObject = localStream;
  }, [localStream, call.phase]);

  const phase = call.phase;
  const isVideo = call.type === 'video';
  const statusText =
    phase === 'incoming'
      ? isVideo
        ? 'مكالمة فيديو واردة'
        : 'مكالمة صوتية واردة'
      : phase === 'outgoing'
      ? 'جارٍ الاتصال…'
      : phase === 'active'
      ? clockDuration(duration)
      : phase === 'error'
      ? call.error
      : 'انتهت المكالمة';

  return (
    <div className="fixed inset-0 z-[70] fade-in" style={{ background: 'radial-gradient(120% 80% at 50% 0%, #0d4f42 0%, #07181c 55%, #04100f 100%)' }}>
      <div className="mx-auto flex h-full w-full max-w-[480px] flex-col items-center justify-between px-6 py-10 text-white">
        {isVideo && phase === 'active' && remoteStream ? (
          <video ref={remoteRef} autoPlay playsInline className="absolute inset-0 h-full w-full object-cover opacity-90" />
        ) : null}
        <div className="relative z-10 mt-6 flex flex-col items-center gap-3">
          <div className="text-[13px] font-semibold tracking-wide text-white/70">تواصل</div>
          <Avatar user={call.peer} size={112} ring />
          <div className="mt-2 text-2xl font-extrabold">{call.peer.name}</div>
          <div className="flex items-center gap-2 text-sm text-white/75">
            {phase === 'error' ? <AlertCircle size={16} /> : isVideo ? <Video size={16} /> : <Phone size={16} />}
            <span>{statusText}</span>
          </div>
        </div>

        {phase === 'error' ? (
          <div className="relative z-10 mb-10 w-full rounded-2xl bg-white/10 p-4 text-center text-sm text-white/85">{call.error}</div>
        ) : (
          <div className="relative z-10 mb-6 flex w-full items-center justify-center gap-5">
            {phase === 'incoming' ? (
              <>
                <button
                  onClick={decline}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg"
                  aria-label="رفض"
                >
                  <PhoneOff size={26} />
                </button>
                <button
                  onClick={accept}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg"
                  aria-label="قبول"
                >
                  <Phone size={26} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={toggleMute}
                  className={`flex h-14 w-14 items-center justify-center rounded-full ${muted ? 'bg-white text-slate-900' : 'bg-white/15 text-white'}`}
                  aria-label="كتم"
                >
                  {muted ? <MicOff size={22} /> : <Mic size={22} />}
                </button>
                {isVideo ? (
                  <button
                    onClick={toggleCamera}
                    className={`flex h-14 w-14 items-center justify-center rounded-full ${!cameraOn ? 'bg-white text-slate-900' : 'bg-white/15 text-white'}`}
                    aria-label="الكاميرا"
                  >
                    {cameraOn ? <Video size={22} /> : <VideoOff size={22} />}
                  </button>
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white/70">
                    <Volume2 size={22} />
                  </div>
                )}
                <button
                  onClick={endCall}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg"
                  aria-label="إنهاء"
                >
                  <PhoneOff size={26} />
                </button>
              </>
            )}
          </div>
        )}

        {isVideo && phase === 'active' ? (
          <div className="relative z-10 mb-4 h-28 w-20 overflow-hidden rounded-2xl border border-white/25 bg-black/40">
            <video ref={localRef} autoPlay muted playsInline className="h-full w-full object-cover" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
