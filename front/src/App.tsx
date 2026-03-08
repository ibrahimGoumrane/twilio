import { useState } from "react";
import VideoRoom from "./components/VideoRoom";

function App() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [username, setUsername] = useState("");
  const [createRoomInput, setCreateRoomInput] = useState("");
  const [joinRoomInput, setJoinRoomInput] = useState("");
  const [createUsernameInput, setCreateUsernameInput] = useState("");
  const [joinUsernameInput, setJoinUsernameInput] = useState("");
  const [inRoom, setInRoom] = useState(false);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (createRoomInput.trim() && createUsernameInput.trim()) {
      setRoomName(createRoomInput.trim());
      setUsername(createUsernameInput.trim());
      setInRoom(true);
      setShowCreateModal(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinRoomInput.trim() && joinUsernameInput.trim()) {
      setRoomName(joinRoomInput.trim());
      setUsername(joinUsernameInput.trim());
      setInRoom(true);
      setShowJoinModal(false);
    }
  };

  const handleLeaveRoom = () => {
    setInRoom(false);
    setRoomName("");
    setUsername("");
    setCreateRoomInput("");
    setJoinRoomInput("");
    setCreateUsernameInput("");
    setJoinUsernameInput("");
  };

  if (inRoom && roomName && username) {
    return (
      <VideoRoom
        username={username}
        roomName={roomName}
        onLeave={handleLeaveRoom}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-5 relative overflow-hidden">
      {/* Animated background circles */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-2000"></div>

      <div className="text-center relative z-10 animate-bounce-in">
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 backdrop-blur-lg rounded-3xl mb-4 shadow-2xl">
            <svg
              className="w-12 h-12 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </div>
        </div>

        <h1 className="text-6xl md:text-7xl font-extrabold text-white mb-4 tracking-tight drop-shadow-2xl">
          Twilio Video
        </h1>
        <p className="text-xl text-white/80 mb-14 font-light max-w-md mx-auto">
          Connect instantly with high-quality video calls
        </p>

        <div className="flex gap-6 justify-center flex-wrap max-w-3xl">
          <button
            onClick={() => setShowCreateModal(true)}
            className="group relative flex flex-col items-center gap-3 px-12 py-8 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white font-bold text-lg rounded-2xl shadow-2xl hover:shadow-emerald-500/50 hover:-translate-y-2 hover:scale-105 transition-all duration-300 min-w-[240px] overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 transform -skew-y-6 group-hover:skew-y-6 transition-transform duration-500"></div>
            <span className="text-4xl relative z-10 group-hover:rotate-90 transition-transform duration-300">
              +
            </span>
            <span className="relative z-10">Create Room</span>
          </button>

          <button
            onClick={() => setShowJoinModal(true)}
            className="group relative flex flex-col items-center gap-3 px-12 py-8 bg-gradient-to-br from-blue-400 to-blue-600 text-white font-bold text-lg rounded-2xl shadow-2xl hover:shadow-blue-500/50 hover:-translate-y-2 hover:scale-105 transition-all duration-300 min-w-[240px] overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 transform -skew-y-6 group-hover:skew-y-6 transition-transform duration-500"></div>
            <span className="text-4xl relative z-10 group-hover:translate-x-1 transition-transform duration-300">
              →
            </span>
            <span className="relative z-10">Join Room</span>
          </button>
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-t-3xl"></div>

              <div className="flex justify-between items-center px-8 pt-10 pb-6">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800 mb-1">
                    Create Room
                  </h2>
                  <p className="text-sm text-gray-500">
                    Start a new video session
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center transition-all hover:rotate-90 duration-300 text-2xl"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="px-8 pb-8">
              <form onSubmit={handleCreateRoom}>
                <div className="mb-4">
                  <label
                    htmlFor="create-username"
                    className="block mb-3 text-gray-700 font-semibold text-sm"
                  >
                    Your Name
                  </label>
                  <input
                    id="create-username"
                    type="text"
                    placeholder="e.g., John Doe"
                    value={createUsernameInput}
                    onChange={(e) => setCreateUsernameInput(e.target.value)}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 transition-all text-gray-800 placeholder-gray-400"
                    required
                    autoFocus
                  />
                </div>

                <div className="mb-6">
                  <label
                    htmlFor="create-room-name"
                    className="block mb-3 text-gray-700 font-semibold text-sm"
                  >
                    Room Name
                  </label>
                  <input
                    id="create-room-name"
                    type="text"
                    placeholder="e.g., Team Meeting"
                    value={createRoomInput}
                    onChange={(e) => setCreateRoomInput(e.target.value)}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 transition-all text-gray-800 placeholder-gray-400"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold rounded-xl hover:from-emerald-600 hover:to-emerald-700 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 text-lg"
                >
                  Create & Join
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Join Room Modal */}
      {showJoinModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={() => setShowJoinModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-blue-400 to-blue-600 rounded-t-3xl"></div>

              <div className="flex justify-between items-center px-8 pt-10 pb-6">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800 mb-1">
                    Join Room
                  </h2>
                  <p className="text-sm text-gray-500">
                    Enter an existing room
                  </p>
                </div>
                <button
                  onClick={() => setShowJoinModal(false)}
                  className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center transition-all hover:rotate-90 duration-300 text-2xl"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="px-8 pb-8">
              <form onSubmit={handleJoinRoom}>
                <div className="mb-4">
                  <label
                    htmlFor="join-username"
                    className="block mb-3 text-gray-700 font-semibold text-sm"
                  >
                    Your Name
                  </label>
                  <input
                    id="join-username"
                    type="text"
                    placeholder="e.g., John Doe"
                    value={joinUsernameInput}
                    onChange={(e) => setJoinUsernameInput(e.target.value)}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all text-gray-800 placeholder-gray-400"
                    required
                    autoFocus
                  />
                </div>

                <div className="mb-6">
                  <label
                    htmlFor="join-room-name"
                    className="block mb-3 text-gray-700 font-semibold text-sm"
                  >
                    Room Name
                  </label>
                  <input
                    id="join-room-name"
                    type="text"
                    placeholder="Enter the room name"
                    value={joinRoomInput}
                    onChange={(e) => setJoinRoomInput(e.target.value)}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all text-gray-800 placeholder-gray-400"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 text-lg"
                >
                  Join Now
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
