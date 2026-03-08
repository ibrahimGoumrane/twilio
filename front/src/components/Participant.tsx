import { useEffect, useRef, useState } from "react";
import type {
  Participant as TwilioParticipant,
  VideoTrackPublication,
  AudioTrackPublication,
  VideoTrack,
  AudioTrack,
  TrackPublication,
} from "twilio-video";

// Helper type – Twilio's Participant extends EventEmitter at runtime
// but the published types don't always expose .removeListener / .off.
type EmitterLike = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  removeListener(event: string, fn: (...args: any[]) => void): void;
};

interface ParticipantProps {
  participant: TwilioParticipant;
  isLocal?: boolean;
  isActive?: boolean;
  isPinned?: boolean;
  onClick?: () => void;
}

type TrackType = VideoTrack | AudioTrack;

export default function Participant({
  participant,
  isLocal = false,
  isActive = false,
  isPinned = false,
  onClick,
}: ParticipantProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [hasVideo, setHasVideo] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);

  useEffect(() => {
    const trackSubscribed = (track: TrackType) => {
      if (track.kind === "video") {
        setHasVideo(true);
        if (videoRef.current) {
          track.attach(videoRef.current);
        }
      } else if (track.kind === "audio") {
        setHasAudio(true);
        if (audioRef.current && !isLocal) {
          track.attach(audioRef.current);
        }
      }
    };

    const trackUnsubscribed = (track: TrackType) => {
      if (track.kind === "video") {
        setHasVideo(false);
        // Only detach from this component's own element
        if (videoRef.current) {
          track.detach(videoRef.current);
          videoRef.current.srcObject = null;
        }
      } else if (track.kind === "audio") {
        setHasAudio(false);
        if (audioRef.current) {
          track.detach(audioRef.current);
          audioRef.current.srcObject = null;
        }
      }
    };

    // Attach already published tracks & read their initial enabled state
    participant.tracks.forEach((publication: TrackPublication) => {
      const pub = publication as VideoTrackPublication | AudioTrackPublication;
      if (pub.track) {
        trackSubscribed(pub.track as TrackType);
        // Sync initial enabled state
        if (pub.track.kind === "audio") setIsAudioEnabled(pub.track.isEnabled);
        if (pub.track.kind === "video") setIsVideoEnabled(pub.track.isEnabled);
      }
    });

    // Listen for track enabled/disabled (mute/unmute, camera on/off)
    const trackEnabled = (track: TrackType) => {
      if (track.kind === "audio") setIsAudioEnabled(true);
      if (track.kind === "video") setIsVideoEnabled(true);
    };
    const trackDisabled = (track: TrackType) => {
      if (track.kind === "audio") setIsAudioEnabled(false);
      if (track.kind === "video") setIsVideoEnabled(false);
    };

    // Listen for future track events
    participant.on("trackSubscribed", trackSubscribed);
    participant.on("trackUnsubscribed", trackUnsubscribed);
    participant.on("trackEnabled", trackEnabled);
    participant.on("trackDisabled", trackDisabled);

    // Also handle track published/unpublished for local participant
    const trackPublished = (publication: TrackPublication) => {
      const pub = publication as VideoTrackPublication | AudioTrackPublication;
      if (pub.track) {
        trackSubscribed(pub.track as TrackType);
      }
      pub.on("subscribed", (track: TrackType) => trackSubscribed(track));
    };

    const trackUnpublished = (publication: TrackPublication) => {
      const pub = publication as VideoTrackPublication | AudioTrackPublication;
      if (pub.track) {
        trackUnsubscribed(pub.track as TrackType);
      }
    };

    participant.on("trackPublished", trackPublished);
    participant.on("trackUnpublished", trackUnpublished);

    return () => {
      const emitter = participant as unknown as EmitterLike;
      emitter.removeListener("trackSubscribed", trackSubscribed);
      emitter.removeListener("trackUnsubscribed", trackUnsubscribed);
      emitter.removeListener("trackPublished", trackPublished);
      emitter.removeListener("trackUnpublished", trackUnpublished);
      emitter.removeListener("trackEnabled", trackEnabled);
      emitter.removeListener("trackDisabled", trackDisabled);

      // Only detach from this component's own elements (not globally)
      participant.tracks.forEach((publication: TrackPublication) => {
        const pub = publication as
          | VideoTrackPublication
          | AudioTrackPublication;
        if (pub.track) {
          const track = pub.track as TrackType;
          if (track.kind === "video" && videoRef.current) {
            track.detach(videoRef.current);
            videoRef.current.srcObject = null;
          }
          if (track.kind === "audio" && audioRef.current) {
            track.detach(audioRef.current);
            audioRef.current.srcObject = null;
          }
        }
      });
    };
  }, [participant, isLocal]);

  return (
    <div
      onClick={onClick}
      className={`relative rounded-2xl overflow-hidden bg-gray-900 cursor-pointer transition-all duration-300 aspect-video
        ${isActive ? "ring-4 ring-emerald-400 shadow-lg shadow-emerald-400/30" : "ring-1 ring-white/10 hover:ring-white/30"}
        ${isPinned ? "ring-4 ring-yellow-400 shadow-lg shadow-yellow-400/30" : ""}
      `}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={`w-full h-full object-cover transition-opacity duration-300 ${hasVideo && isVideoEnabled ? "opacity-100" : "opacity-0"}`}
      />

      {/* Audio element (hidden) – muted for local */}
      <audio ref={audioRef} autoPlay muted={isLocal} />

      {/* Placeholder when no video or video disabled */}
      {(!hasVideo || !isVideoEnabled) && (
        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-gray-800 to-gray-900">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-linear-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-2xl md:text-3xl font-bold shadow-lg">
            {participant.identity.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      {/* Identity label */}
      <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/80 to-transparent p-3">
        <div className="flex items-center gap-2">
          <span className="text-white text-sm font-medium truncate">
            {participant.identity}
            {isLocal && (
              <span className="text-xs text-emerald-400 ml-1">(You)</span>
            )}
          </span>
          {/* Audio indicator — show muted icon when no audio track OR track is disabled */}
          {(!hasAudio || !isAudioEnabled) && (
            <svg
              className="w-4 h-4 text-red-400 shrink-0"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M3.63 3.63a.996.996 0 000 1.41L7.29 8.7 7 9H4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h3l3.29 3.29c.63.63 1.71.18 1.71-.71v-4.17l4.18 4.18c-.49.37-1.02.68-1.6.91-.36.15-.58.53-.58.92 0 .72.73 1.18 1.39.91.8-.33 1.55-.77 2.22-1.31l1.34 1.34a.996.996 0 101.41-1.41L5.05 3.63a.996.996 0 00-1.42 0zM19 12c0 .82-.15 1.61-.41 2.34l1.53 1.53c.56-1.17.88-2.48.88-3.87 0-3.83-2.4-7.11-5.78-8.4-.59-.23-1.22.23-1.22.86v.19c0 .38.25.71.61.85C17.18 6.54 19 9.06 19 12zm-8.71-6.29l-.17.17L12 7.76V6.41c0-.89-1.08-1.33-1.71-.7zM16.5 12c0-1.77-1.02-3.29-2.5-4.03v1.79l2.48 2.48c.01-.08.02-.16.02-.24z" />
            </svg>
          )}
          {isPinned && (
            <svg
              className="w-4 h-4 text-yellow-400 shrink-0"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M14 4v5c0 .55.22 1.05.59 1.41L18 14v2H6v-2l3.41-3.59C9.78 10.05 10 9.55 10 9V4h4m3-2H7v2h2v5l-3 3v2h5v6l1 1 1-1v-6h5v-2l-3-3V4h2V2z" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
