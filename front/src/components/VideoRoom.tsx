import { useEffect, useState, useCallback, useRef } from "react";
import {
  connect,
  createLocalVideoTrack,
  isSupported,
  Room,
  LocalVideoTrack,
  LocalAudioTrack,
  RemoteParticipant,
} from "twilio-video";
import Participant from "./Participant";
import Controls from "./Controls";

// Backend URL — uses the same hostname as the current page so it works on
// both localhost and network IPs. Adjust the port if your backend is different.
const BACKEND_URL = `http://${window.location.hostname}:3000`;

// ConnectOptions matching the video-quickstart-js reference app
const connectOptions: Record<string, unknown> = {
  bandwidthProfile: {
    video: {
      dominantSpeakerPriority: "high",
      mode: "collaboration",
      clientTrackSwitchOffControl: "auto",
      contentPreferencesMode: "auto",
    },
  },
  dominantSpeaker: true,
  maxAudioBitrate: 16000,
  preferredVideoCodecs: [{ codec: "VP8", simulcast: true }],
  video: { height: 720, frameRate: 24, width: 1280 },
  audio: true,
};

// Limit incoming bitrate on mobile
const isMobile = /Mobile/.test(navigator.userAgent);
if (isMobile) {
  (
    connectOptions.bandwidthProfile as Record<string, Record<string, unknown>>
  ).video.maxSubscriptionBitrate = 2500000;
}

interface VideoRoomProps {
  username: string;
  roomName: string;
  onLeave: () => void;
}

export default function VideoRoom({
  username,
  roomName,
  onLeave,
}: VideoRoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<RemoteParticipant[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [dominantSpeakerSid, setDominantSpeakerSid] = useState<string | null>(
    null,
  );
  const [pinnedSid, setPinnedSid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(true);

  const localVideoTrackRef = useRef<LocalVideoTrack | null>(null);
  const roomRef = useRef<Room | null>(null);

  // Keep roomRef in sync so we can access it in event handlers / cleanup
  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  // ── Connect to Twilio Room ─────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function joinRoom() {
      try {
        setIsConnecting(true);
        setError(null);

        // 0. Check browser support & secure context
        if (!isSupported) {
          throw new Error(
            "This browser is not supported by Twilio Video. Please use a recent version of Chrome, Firefox, Safari, or Edge.",
          );
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const isSecure =
            location.protocol === "https:" ||
            location.hostname === "localhost" ||
            location.hostname === "127.0.0.1";
          throw new Error(
            isSecure
              ? "Camera/microphone access is not available in this browser."
              : "Camera/microphone access requires a secure connection. Please access this page via https:// or localhost instead of an IP address.",
          );
        }

        // 1. Fetch access token from backend
        const response = await fetch(
          `${BACKEND_URL}/token?username=${encodeURIComponent(username)}&room=${encodeURIComponent(roomName)}`,
        );
        if (!response.ok) {
          throw new Error(`Failed to fetch token (${response.status})`);
        }
        const token = await response.text();

        if (cancelled) return;

        // 2. Check what devices are available
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some((d) => d.kind === "videoinput");
        const hasMic = devices.some((d) => d.kind === "audioinput");

        // Build connect options — only request media that is available
        const opts = {
          ...connectOptions,
          name: roomName,
          audio: hasMic ? (connectOptions.audio ?? true) : false,
          video: hasCamera ? connectOptions.video : false,
        };

        // 2. Connect to room
        const twilioRoom = await connect(
          token,
          opts as Parameters<typeof connect>[1],
        );

        if (cancelled) {
          twilioRoom.disconnect();
          return;
        }

        // Save local video track ref
        const localVideoPublication = Array.from(
          twilioRoom.localParticipant.videoTracks.values(),
        )[0];
        if (localVideoPublication) {
          localVideoTrackRef.current =
            localVideoPublication.track as LocalVideoTrack;
        }

        setRoom(twilioRoom);
        setParticipants(Array.from(twilioRoom.participants.values()));
        setIsConnecting(false);

        // ── Room event handlers ────────────────────────────────────
        twilioRoom.on(
          "participantConnected",
          (participant: RemoteParticipant) => {
            setParticipants((prev) => [...prev, participant]);
          },
        );

        twilioRoom.on(
          "participantDisconnected",
          (participant: RemoteParticipant) => {
            setParticipants((prev) =>
              prev.filter((p) => p.sid !== participant.sid),
            );
            // Unpin if the disconnected participant was pinned
            setPinnedSid((prevPin) =>
              prevPin === participant.sid ? null : prevPin,
            );
          },
        );

        twilioRoom.on(
          "dominantSpeakerChanged",
          (speaker: RemoteParticipant | null) => {
            setDominantSpeakerSid(speaker ? speaker.sid : null);
          },
        );

        // Handle mobile visibility
        if (isMobile) {
          const handleVisibility = async () => {
            if (document.visibilityState === "hidden") {
              localVideoTrackRef.current?.stop();
              if (localVideoTrackRef.current) {
                twilioRoom.localParticipant.unpublishTrack(
                  localVideoTrackRef.current,
                );
              }
            } else {
              const newTrack = await createLocalVideoTrack(
                connectOptions.video as Record<string, unknown>,
              );
              localVideoTrackRef.current = newTrack;
              await twilioRoom.localParticipant.publishTrack(newTrack);
            }
          };
          document.addEventListener("visibilitychange", handleVisibility);

          // Cleanup saved for later
          twilioRoom.on("disconnected", () => {
            document.removeEventListener("visibilitychange", handleVisibility);
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to join room:", err);
          setError(
            err instanceof Error ? err.message : "Failed to join the room",
          );
          setIsConnecting(false);
        }
      }
    }

    joinRoom();

    return () => {
      cancelled = true;
      if (roomRef.current) {
        roomRef.current.disconnect();
      }
    };
  }, [username, roomName]);

  // ── Toggle mute ────────────────────────────────────────────────────
  const toggleMute = useCallback(() => {
    if (!room) return;
    room.localParticipant.audioTracks.forEach((publication) => {
      const track = publication.track as LocalAudioTrack;
      if (track) {
        if (track.isEnabled) {
          track.disable();
          setIsMuted(true);
        } else {
          track.enable();
          setIsMuted(false);
        }
      }
    });
  }, [room]);

  // ── Toggle video ───────────────────────────────────────────────────
  const toggleVideo = useCallback(() => {
    if (!room) return;
    room.localParticipant.videoTracks.forEach((publication) => {
      const track = publication.track as LocalVideoTrack;
      if (track) {
        if (track.isEnabled) {
          track.disable();
          setIsVideoOff(true);
        } else {
          track.enable();
          setIsVideoOff(false);
        }
      }
    });
  }, [room]);

  // ── Leave room ─────────────────────────────────────────────────────
  const handleLeave = useCallback(() => {
    if (room) {
      room.disconnect();
      localVideoTrackRef.current?.stop();
    }
    onLeave();
  }, [room, onLeave]);

  // ── Pin / unpin participant ────────────────────────────────────────
  const handlePinToggle = useCallback((sid: string) => {
    setPinnedSid((prev) => (prev === sid ? null : sid));
  }, []);

  // ── Determine the "active" (large) participant ─────────────────────
  const activeSid =
    pinnedSid ??
    dominantSpeakerSid ??
    (participants.length > 0 ? participants[0]?.sid : null);

  // ── Loading state ──────────────────────────────────────────────────
  if (isConnecting) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-6">
        <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white/80 text-lg">
          Joining <span className="font-semibold text-white">{roomName}</span>…
        </p>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-6 px-4">
        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center">
          <svg
            className="w-10 h-10 text-red-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white">Connection Failed</h2>
        <p className="text-white/60 text-center max-w-md">{error}</p>
        <button
          onClick={onLeave}
          className="px-8 py-3 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!room) return null;

  // ── Active participant (shown large) ───────────────────────────────
  const activeParticipant =
    activeSid === room.localParticipant.sid
      ? room.localParticipant
      : (participants.find((p) => p.sid === activeSid) ??
        room.localParticipant);

  // ── Sidebar participants (everyone except active) ──────────────────
  const sidebarParticipants = [
    ...(activeSid !== room.localParticipant.sid ? [room.localParticipant] : []),
    ...participants.filter((p) => p.sid !== activeSid),
  ];

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-gray-900/80 backdrop-blur-sm border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-white font-semibold text-lg">{roomName}</h2>
        </div>
        <div className="flex items-center gap-2 text-white/60 text-sm">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
          </svg>
          <span>{participants.length + 1}</span>
        </div>
      </header>

      {/* Main video area */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 overflow-hidden">
        {/* Active speaker (large) */}
        <div className="flex-1 min-h-0">
          <Participant
            key={activeParticipant.sid}
            participant={activeParticipant}
            isLocal={activeParticipant === room.localParticipant}
            isActive
            isPinned={pinnedSid === activeParticipant.sid}
            onClick={() => handlePinToggle(activeParticipant.sid)}
          />
        </div>

        {/* Sidebar thumbnails */}
        {sidebarParticipants.length > 0 && (
          <div className="md:w-64 lg:w-72 flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto md:overflow-x-hidden pb-2 md:pb-0">
            {sidebarParticipants.map((p) => (
              <div key={p.sid} className="shrink-0 w-40 md:w-full">
                <Participant
                  participant={p}
                  isLocal={p === room.localParticipant}
                  isActive={dominantSpeakerSid === p.sid}
                  isPinned={pinnedSid === p.sid}
                  onClick={() => handlePinToggle(p.sid)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gray-900/80 backdrop-blur-sm border-t border-white/5">
        <Controls
          isMuted={isMuted}
          isVideoOff={isVideoOff}
          onToggleMute={toggleMute}
          onToggleVideo={toggleVideo}
          onLeave={handleLeave}
        />
      </div>
    </div>
  );
}
